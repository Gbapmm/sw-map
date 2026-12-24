/* Modelo 3D de una nave en formato glTF binario (.glb), dibujado con WebGL en un lienzo propio y copiado
   después al lienzo 2D del mapa. Sin librerías: solo lee lo que exportan los modelos de public/models/.

   const model = await loadShipModel('models/executor-lite.glb');
   model.draw(ctx, x, y, radius, { yaw, pitch, tint: '#c79bf0', tintStrength: 0.25 });
   model.fly(ctx, x, y, radius, timeMs, { yaw, pace, dust, still });

   El sombreado está escrito para este proyecto (difusa, mapa de normales, brillo según rugosidad y
   luces aditivas para motores y ventanas); no usa el código del juego original. */

const VERTEX_SHADER = `
attribute vec3 position;
attribute vec3 normal;
attribute vec4 tangent;
attribute vec2 uv;
uniform mat3 rotation;
uniform vec3 partOffset, partScale;
uniform vec4 uvTransform;   // escala (xy) y desplazamiento (zw) de las coordenadas de textura
varying vec2 vUv;
varying vec3 vNormal, vTangent, vBitangent;
void main() {
  vec3 p = rotation * (position * partScale + partOffset);
  vUv = uv * uvTransform.xy + uvTransform.zw;
  vNormal = rotation * normalize(normal);
  vTangent = rotation * normalize(tangent.xyz);
  vBitangent = cross(vNormal, vTangent) * tangent.w;
  gl_Position = vec4(p.xy * 0.96, -p.z * 0.45, 1.0);
}`;

const FRAGMENT_SHADER = `
precision mediump float;
varying vec2 vUv;
varying vec3 vNormal, vTangent, vBitangent;
uniform sampler2D colorMap, normalMap, roughnessMap;
uniform vec3 light, tint;
uniform float tintStrength, glowLevel, isGlow, exposure;
void main() {
  vec4 color = texture2D(colorMap, vUv);
  // Motores y ventanas: luz que se suma, sin sombrear
  if (isGlow > 0.5) { gl_FragColor = vec4(color.rgb * color.a * glowLevel, 0.0); return; }

  vec3 m = texture2D(normalMap, vUv).xyz * 2.0 - 1.0;
  vec3 n = normalize(vTangent * m.x + vBitangent * m.y + vNormal * m.z);
  float gloss = 1.0 - texture2D(roughnessMap, vUv).g;
  float diffuse = max(0.0, dot(n, light));
  float specular = pow(max(0.0, dot(n, normalize(light + vec3(0.0, 0.0, 1.0)))), 32.0) * gloss * 1.6;
  vec3 ambient = mix(vec3(0.10, 0.12, 0.17), vec3(0.24, 0.27, 0.34), n.y * 0.5 + 0.5);
  vec3 albedo = color.rgb * mix(vec3(1.0), tint * 1.35, tintStrength);
  float rim = pow(1.0 - max(0.0, n.z), 4.0) * 0.12;
  gl_FragColor = vec4(
    albedo * (ambient + diffuse * vec3(1.02, 0.98, 0.92)) * exposure +
    specular * vec3(1.0, 0.97, 0.9) +
    rim * mix(vec3(0.5, 0.65, 0.9), tint, tintStrength),
    1.0);
}`;

/* Luz de arriba a la izquierda, algo hacia el espectador */
const LIGHT = normalize3([-0.58, 0.5, 0.62]);

function normalize3(v) {
  const length = Math.hypot(...v);
  return v.map((k) => k / length);
}

const hexToUnitRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
/* Píxeles del lienzo por unidad de dibujo, también si está girado */
const pixelScale = (ctx) => {
  const { a, b } = ctx.getTransform();
  return Math.hypot(a, b) || 1;
};
const isPowerOfTwo = (n) => (n & (n - 1)) === 0;

/* Número pseudoaleatorio fijo en [0, 1) para la partícula n del polvo estelar */
function dustRandom(n) {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
}

/* Todos los modelos comparten lienzo y contexto: los navegadores limitan cuántos puede haber */
let shared;

function openContext() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) throw new Error('WebGL no disponible');

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.linkProgram(program);
  gl.useProgram(program);

  const uniform = {};
  for (const name of 'rotation partOffset partScale uvTransform colorMap normalMap roughnessMap light tint tintStrength glowLevel isGlow exposure'.split(
    ' ',
  ))
    uniform[name] = gl.getUniformLocation(program, name);
  const context = { canvas, gl, program, uniform, lost: false };
  canvas.addEventListener('webglcontextlost', () => (context.lost = true));
  return context;
}

/** Descarga y prepara un modelo .glb. `source` es una URL o un ArrayBuffer ya descargado. */
export async function loadShipModel(source) {
  const buffer = typeof source === 'string' ? await (await fetch(source)).arrayBuffer() : source;

  /* Un .glb es una cabecera de 12 bytes, un bloque JSON (la descripción) y un bloque binario (los datos) */
  const view = new DataView(buffer);
  const jsonLength = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
  const binaryStart = 28 + jsonLength;
  const bufferView = (i) => {
    const v = gltf.bufferViews[i];
    return new Uint8Array(buffer, binaryStart + (v.byteOffset || 0), v.byteLength);
  };

  shared ??= openContext();
  const context = shared;
  const { canvas, gl, program, uniform } = context;

  /* Búferes de la GPU, creados la primera vez que se usa cada bloque de datos */
  const gpuBuffers = {};
  const gpuBuffer = (i, target) => {
    if (!gpuBuffers[i]) {
      gpuBuffers[i] = gl.createBuffer();
      gl.bindBuffer(target, gpuBuffers[i]);
      gl.bufferData(target, bufferView(i), gl.STATIC_DRAW);
    }
    return gpuBuffers[i];
  };

  /* Texturas: las imágenes van dentro del .glb (PNG, JPEG o WebP) */
  const images = await Promise.all(
    (gltf.images || []).map((image) =>
      createImageBitmap(new Blob([bufferView(image.bufferView)], { type: image.mimeType }), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      }),
    ),
  );
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
  const textures = gltf.textures.map((t) => {
    const image = images[t.extensions?.EXT_texture_webp?.source ?? t.source];
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    const mipmaps = isPowerOfTwo(image.width);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    image.close?.();
    return texture;
  });

  /* Piezas del modelo: cada primitiva de cada malla, con su material. Las que brillan se pintan al final */
  const parts = [];
  for (const node of gltf.nodes) {
    if (node.mesh === undefined) continue;
    for (const primitive of gltf.meshes[node.mesh].primitives) {
      const material = gltf.materials[primitive.material];
      const pbr = material.pbrMetallicRoughness;
      const uvTransform = pbr.baseColorTexture.extensions?.KHR_texture_transform;
      parts.push({
        primitive,
        glow: !!material.extensions?.KHR_materials_unlit,
        colorMap: pbr.baseColorTexture.index,
        normalMap: material.normalTexture?.index,
        roughnessMap: pbr.metallicRoughnessTexture?.index,
        offset: node.translation || [0, 0, 0],
        scale: node.scale || [1, 1, 1],
        uvTransform: [...(uvTransform?.scale || [1, 1]), ...(uvTransform?.offset || [0, 0])],
      });
    }
  }
  parts.sort((a, b) => a.glow - b.glow);

  const bindAttribute = (name, accessorIndex) => {
    const location = gl.getAttribLocation(program, name);
    if (location < 0) return;
    if (accessorIndex === undefined) {
      gl.disableVertexAttribArray(location);
      gl.vertexAttrib4f(location, 1, 0, 0, 1);
      return;
    }
    const accessor = gltf.accessors[accessorIndex];
    const view = gltf.bufferViews[accessor.bufferView];
    gl.bindBuffer(gl.ARRAY_BUFFER, gpuBuffer(accessor.bufferView, gl.ARRAY_BUFFER));
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(
      location,
      { VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type],
      accessor.componentType,
      !!accessor.normalized,
      view.byteStride || 0,
      accessor.byteOffset || 0,
    );
  };

  return {
    get ready() {
      return !context.lost;
    },

    /** Pinta la nave centrada en (x, y) del lienzo 2D; mide unos 2·radius de proa a popa.
        yaw: giro alrededor del eje vertical; pitch: inclinación hacia el espectador; tint y
        tintStrength: color que se mezcla con el casco; glowLevel: intensidad de motores y ventanas;
        exposure: luz sobre el casco (más de 1, más claro);
        quality: con 2 se pinta al doble y se reduce, para que una nave pequeña no salga con grano. */
    draw(
      ctx,
      x,
      y,
      radius,
      { yaw = 0, pitch = 0.42, tint = '#ffffff', tintStrength = 0, glowLevel = 1, exposure = 1, quality = 1 } = {},
    ) {
      if (context.lost) return false;
      const size = Math.max(16, Math.min(2048, Math.ceil(radius * 2 * quality * pixelScale(ctx))));
      if (canvas.width < size || canvas.width > size * 4) canvas.width = canvas.height = size;
      const W = canvas.width;

      gl.viewport(0, W - size, size, size);
      gl.enable(gl.SCISSOR_TEST);
      /* Se limpia un borde de más: si no, al copiar se colarían restos de una nave mayor */
      gl.scissor(0, W - size - 2, size + 2, size + 2);
      gl.clearColor(0, 0, 0, 0);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);

      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      gl.uniformMatrix3fv(uniform.rotation, false, [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy]);
      gl.uniform3fv(uniform.light, LIGHT);
      gl.uniform3fv(uniform.tint, hexToUnitRgb(tint));
      gl.uniform1f(uniform.tintStrength, tintStrength);
      gl.uniform1f(uniform.glowLevel, glowLevel);
      gl.uniform1f(uniform.exposure, exposure);
      gl.uniform1i(uniform.colorMap, 0);
      gl.uniform1i(uniform.normalMap, 1);
      gl.uniform1i(uniform.roughnessMap, 2);

      for (const part of parts) {
        if (part.glow) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.depthMask(false);
        } else {
          gl.disable(gl.BLEND);
          gl.depthMask(true);
        }
        gl.uniform1f(uniform.isGlow, part.glow ? 1 : 0);
        gl.uniform3fv(uniform.partOffset, part.offset);
        gl.uniform3fv(uniform.partScale, part.scale);
        gl.uniform4fv(uniform.uvTransform, part.uvTransform);
        /* Sin mapa de normales o de rugosidad, se usa el de color (los motores no los tienen) */
        [part.colorMap, part.normalMap ?? part.colorMap, part.roughnessMap ?? part.colorMap].forEach((t, unit) => {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, textures[t]);
        });
        const attributes = part.primitive.attributes;
        bindAttribute('position', attributes.POSITION);
        bindAttribute('normal', attributes.NORMAL);
        bindAttribute('tangent', attributes.TANGENT);
        bindAttribute('uv', attributes.TEXCOORD_0);
        const indices = gltf.accessors[part.primitive.indices];
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gpuBuffer(indices.bufferView, gl.ELEMENT_ARRAY_BUFFER));
        gl.drawElements(gl.TRIANGLES, indices.count, indices.componentType, indices.byteOffset || 0);
      }

      ctx.drawImage(canvas, 0, 0, size, size, x - radius, y - radius, radius * 2, radius * 2);
      return true;
    },

    /** La nave en vuelo: ángulo casi fijo con un balanceo leve, motores que laten y polvo estelar que
        pasa de proa a popa. time en ms; pace: velocidad del balanceo y del polvo (1 = normal, menos
        es más lento); dust: cantidad de polvo, de 0 a 1; dustReach: hasta dónde llega, en radios;
        still: sin movimiento (para quien prefiere menos animación). */
    fly(
      ctx,
      x,
      y,
      radius,
      time,
      { yaw = 1.05, pitch = 0.42, pace = 1, dust = 1, dustReach = 1.15, still = false, ...options } = {},
    ) {
      if (context.lost) return false;
      const T = still ? 0 : time / 1000;
      const M = T * pace; // tiempo del movimiento: balanceo y polvo
      const swayYaw = yaw + Math.sin(M * 0.43) * 0.035;
      const swayPitch = pitch + Math.sin(M * 0.61) * 0.022;
      const bobY = y + Math.sin(M * 0.8) * radius * 0.008;
      const sy = Math.sin(swayYaw);
      const cy = Math.cos(swayYaw);
      const sp = Math.sin(swayPitch);
      const cp = Math.cos(swayPitch);

      /* Polvo estelar: hasta 130 trazos fijos que avanzan en z. Se pintan en dos pasadas, los de detrás de la
         nave antes que ella y los de delante después */
      const drawDust = (inFront) => {
        if (still || dust <= 0) return;
        ctx.save();
        ctx.lineCap = 'round';
        for (let j = 0; j < Math.round(130 * dust); j++) {
          const field = dustReach * 1.5;
          const speed = 0.35 + dustRandom(j + 400) * 0.5;
          const X = (dustRandom(j) - 0.5) * 2 * field;
          const Y = (dustRandom(j + 200) - 0.5) * 2 * field;
          const Z = field - ((dustRandom(j + 300) * 2 * field + M * speed) % (2 * field));
          const length = 0.03 + speed * 0.13;
          const depth = -cp * sy * X + sp * Y + cp * cy * Z;
          if (depth > 0.12 !== inFront) continue;
          if (inFront && Math.abs(X) < 0.4 && Math.abs(Y) < 0.25) continue; // no tapar el casco
          const px = cy * X + sy * Z;
          const py = -(sp * sy * X + cp * Y - sp * cy * Z);
          const alpha =
            Math.max(0, 1 - (Math.hypot(px, py) / dustReach) ** 3) * (inFront ? 0.75 : 0.45) * Math.min(1, dust * 1.5);
          if (alpha < 0.02) continue;
          const ax = x + px * radius;
          const ay = y + py * radius;
          const bx = ax + sy * length * radius;
          const by = ay + sp * cy * length * radius;
          const gradient = ctx.createLinearGradient(ax, ay, bx, by);
          gradient.addColorStop(0, `rgba(215,228,255,${alpha})`);
          gradient.addColorStop(1, 'rgba(215,228,255,0)');
          ctx.strokeStyle = gradient;
          ctx.lineWidth = Math.max(0.7, radius * (inFront ? 0.0055 : 0.0035));
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
        ctx.restore();
      };

      drawDust(false);
      this.draw(ctx, x, bobY, radius, {
        ...options,
        yaw: swayYaw,
        pitch: swayPitch,
        glowLevel: 1.25 + Math.sin(T * 5) * 0.12 + Math.sin(T * 13.7) * 0.07,
      });
      drawDust(true);
      return true;
    },
  };
}
