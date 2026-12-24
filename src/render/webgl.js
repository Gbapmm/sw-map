/* WebGL: globos de los planetas, gas de las nebulosas y campo de estrellas de la galaxia.
   Todo se dibuja en un lienzo aparte (glCanvas) que luego se copia sobre el mapa 2D.
   Si el navegador no tiene WebGL, webglReady queda en false y el mapa usa dibujos planos. */
import planetShader from './planet.frag?raw';
import { camera, viewport } from '../view/camera.js';
import { RINGS } from '../world/places.js';
import { hash3, reducedMotion, TAU } from '../util.js';
import { NEBULA_SHADER, STAR_VERTEX_SHADER, STAR_FRAGMENT_SHADER } from './shaders.js';

export const glCanvas = document.createElement('canvas');
const gl = glCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });

/** WebGL disponible y los shaders de planetas compilados */
export let webglReady = false;
/** Shader de nebulosas compilado */
export let nebulaReady = false;

/* Vértices de un triángulo que cubre toda la pantalla: el shader decide qué píxeles pinta */
const FULLSCREEN_VERTEX = 'attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}';
let quadBuffer;
let planetProgram, planetUniforms;
let nebulaProgram, nebulaUniforms;
let starProgram, starUniforms, starBuffer;
const STAR_COUNT = 26000;

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader));
  return shader;
}

function uniformsOf(program, names) {
  return Object.fromEntries(names.split(' ').map((n) => [n, gl.getUniformLocation(program, n)]));
}

/* ---------- Planetas ---------- */
if (gl) {
  planetProgram = gl.createProgram();
  gl.attachShader(planetProgram, compile(gl.VERTEX_SHADER, FULLSCREEN_VERTEX));
  gl.attachShader(planetProgram, compile(gl.FRAGMENT_SHADER, planetShader));
  gl.linkProgram(planetProgram);
  webglReady = gl.getProgramParameter(planetProgram, gl.LINK_STATUS);
  if (webglReady) {
    gl.useProgram(planetProgram);
    gl.bindBuffer(gl.ARRAY_BUFFER, (quadBuffer = gl.createBuffer()));
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(planetProgram, 0, 'v');
    gl.vertexAttribPointer(gl.getAttribLocation(planetProgram, 'v'), 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    planetUniforms = uniformsOf(planetProgram, 'c r rot turn sd kind ring oc a0 a1 a2 a3 at');
    setupStarField();
  }
  glCanvas.addEventListener('webglcontextlost', () => (webglReady = false));
}

/* ---------- Nebulosas ---------- */
if (webglReady) {
  nebulaProgram = gl.createProgram();
  gl.attachShader(nebulaProgram, compile(gl.VERTEX_SHADER, FULLSCREEN_VERTEX));
  /* Reutiliza las funciones de ruido del shader de planetas */
  const noise = planetShader.slice(planetShader.indexOf('float h(vec3'), planetShader.indexOf('bool K('));
  gl.attachShader(nebulaProgram, compile(gl.FRAGMENT_SHADER, NEBULA_SHADER.replace('/*NOISE*/', noise)));
  gl.bindAttribLocation(nebulaProgram, 0, 'v');
  gl.linkProgram(nebulaProgram);
  nebulaReady = gl.getProgramParameter(nebulaProgram, gl.LINK_STATUS);
  if (nebulaReady) nebulaUniforms = uniformsOf(nebulaProgram, 'c r sd tm oc a b d');
}

/* El lienzo WebGL sigue al principal, con un mínimo para que quepa un planeta ampliado */
export function resizeWebGL(width, height) {
  if (!gl) return;
  glCanvas.width = Math.max(900, width);
  glCanvas.height = Math.max(900, height);
}

/* Borra todo el lienzo WebGL */
export function clearWebGL() {
  gl.viewport(0, 0, glCanvas.width, glCanvas.height);
  gl.scissor(0, 0, glCanvas.width, glCanvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
}

/* Matriz que lleva de la pantalla a la superficie del planeta: lo que lo ha girado el usuario, la inclinación de su eje y
   su propio giro */
function orientation([roll, pitch], spin, drag) {
  const rotate = (a, b, angle) => [
    a * Math.cos(angle) - b * Math.sin(angle),
    a * Math.sin(angle) + b * Math.cos(angle),
  ];
  const column = (x, y, z) => {
    [x, z] = rotate(x, z, drag);
    [x, y] = rotate(x, y, roll);
    [z, y] = rotate(z, y, pitch);
    [x, z] = rotate(x, z, spin);
    return [x, y, z];
  };
  return [...column(1, 0, 0), ...column(0, 1, 0), ...column(0, 0, 1)];
}

/* Dibuja el globo de un planeta con centro (x, y) y radio r, en píxeles físicos del lienzo WebGL. t: tiempo en ms;
   ring: estilo del anillo, 0 si no lleva o si se pinta aparte (render/ring.js) */
export function drawGlobe(p, x, y, r, t, ring = RINGS[p.id] || 0) {
  const half = Math.ceil(r * (ring ? 1.62 : 1.4));
  y = glCanvas.height - y;
  gl.scissor(Math.floor(x - half), Math.floor(y - half), half * 2, half * 2);
  gl.uniform2f(planetUniforms.c, x, y);
  gl.uniform1f(planetUniforms.r, r);
  const spin = p.phase + (reducedMotion ? 0 : (t / 1000) * p.spin);
  const drag = -(p.spinOffset || 0);
  gl.uniform1f(planetUniforms.rot, spin + drag);
  gl.uniformMatrix3fv(planetUniforms.turn, false, orientation(p.axis, spin, drag));
  gl.uniform1f(planetUniforms.sd, p.index * 1.37 + 2);
  gl.uniform1f(planetUniforms.kind, p.shader);
  gl.uniform1f(planetUniforms.ring, ring);
  /* Más octavas de ruido cuanto más grande se ve */
  gl.uniform1f(planetUniforms.oc, r > 130 ? 8 : r > 40 ? 6 : 5);
  p.colors.forEach((c, i) => gl.uniform3fv(planetUniforms['a' + i], c));
  gl.uniform3fv(planetUniforms.at, p.atmosphere);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

/* Dibuja el gas de una nebulosa en la esquina superior izquierda del lienzo WebGL, con radio r.
   Devuelve el medio lado del cuadrado ocupado, para copiarlo después */
export function drawNebulaGas(p, r, t) {
  const half = Math.ceil(r);
  clearWebGL();
  gl.useProgram(nebulaProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.scissor(0, glCanvas.height - half * 2, half * 2, half * 2);
  gl.uniform2f(nebulaUniforms.c, half, glCanvas.height - half);
  gl.uniform1f(nebulaUniforms.r, r);
  gl.uniform1f(nebulaUniforms.sd, (p.index % 17) * 0.61 + 1);
  gl.uniform1f(nebulaUniforms.tm, reducedMotion ? 0 : t / 1900);
  gl.uniform1f(nebulaUniforms.oc, 6);
  ['a', 'b', 'd'].forEach((k, i) =>
    gl.uniform3fv(
      nebulaUniforms[k],
      p.nebulaColors[i].match(/\w\w/g).map((h) => parseInt(h, 16) / 255),
    ),
  );
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.useProgram(planetProgram);
  return half;
}

/* ---------- Estrellas de la galaxia ----------
   Puntos nítidos a cualquier zoom, con algo de profundidad. Siguen los cuatro brazos de la espiral */
function setupStarField() {
  starProgram = gl.createProgram();
  gl.attachShader(starProgram, compile(gl.VERTEX_SHADER, STAR_VERTEX_SHADER));
  gl.attachShader(starProgram, compile(gl.FRAGMENT_SHADER, STAR_FRAGMENT_SHADER));
  gl.linkProgram(starProgram);
  starUniforms = uniformsOf(starProgram, 'cam v al');
  let seed = 5;
  const random = () => hash3(seed++, 3, 17);
  /* Por estrella: x, y, profundidad, tamaño, zoom al que aparece, color */
  const data = new Float32Array(STAR_COUNT * 6);
  for (let i = 0; i < STAR_COUNT; i++) {
    const t = random();
    const inBulge = i % 6 === 0;
    const dist = inBulge ? Math.sqrt(t) * 640 : 10 + t * 590;
    const angle = inBulge
      ? random() * TAU
      : ((i & 3) * TAU) / 4 + Math.log((dist + 8) / 40) * 1.75 + (random() + random() + random() - 1.5) * 0.62;
    data.set(
      [
        10.95 + ((Math.cos(angle) * dist) / 600) * 11.8,
        11.38 + ((Math.sin(angle) * dist) / 600) * 11.8,
        (random() - 0.5) * 0.16,
        1.8 + random() ** 12 * 5,
        random(),
        Math.min(1, t * 0.8 + random() * 0.5),
      ],
      i * 6,
    );
  }
  starBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, starBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
}

/* Borra el lienzo WebGL y dibuja las estrellas con la opacidad dada. Deja listo el shader de planetas */
export function drawStarField(alpha) {
  clearWebGL();
  gl.useProgram(starProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, starBuffer);
  const position = gl.getAttribLocation(starProgram, 'a');
  const extra = gl.getAttribLocation(starProgram, 'b');
  gl.enableVertexAttribArray(position);
  gl.enableVertexAttribArray(extra);
  gl.vertexAttribPointer(position, 4, gl.FLOAT, false, 24, 0);
  gl.vertexAttribPointer(extra, 2, gl.FLOAT, false, 24, 16);
  const ratio = viewport.pixelRatio;
  gl.uniform4f(starUniforms.cam, camera.x, camera.y, camera.scale * ratio, ratio);
  gl.uniform4f(starUniforms.v, glCanvas.width, glCanvas.height, viewport.centerX * ratio, viewport.centerY * ratio);
  gl.uniform1f(starUniforms.al, alpha);
  gl.drawArrays(gl.POINTS, 0, STAR_COUNT);
  gl.disableVertexAttribArray(extra);
  gl.disableVertexAttribArray(position);
  gl.useProgram(planetProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  const v = gl.getAttribLocation(planetProgram, 'v');
  gl.enableVertexAttribArray(v);
  gl.vertexAttribPointer(v, 2, gl.FLOAT, false, 0, 0);
}
