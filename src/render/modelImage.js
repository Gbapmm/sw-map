/* Modelos 3D que giran despacio (el anillo de Kuat, los asteroides). De cada uno se guarda su última imagen y solo se
   repinta cuando el borde se ha movido un píxel o cambia el tamaño. */
import { ctx, viewport } from '../view/camera.js';
import { makeCanvas } from '../util.js';

const images = {};

/** Pinta un modelo ya listo, con centro (x, y) y radio r. id: cuál de los que se ven es; yaw: su giro */
export function drawModelImage(id, model, x, y, r, { yaw, ...options }) {
  /* Tamaños a saltos: al acercar el mapa no hace falta una imagen por fotograma */
  const step = Math.ceil(Math.log(r * viewport.pixelRatio) / Math.log(1.2));
  const radius = 1.2 ** step;
  const turn = Math.round(yaw * radius);
  const key = `${step} ${turn}`;
  const image = (images[id] ??= { canvas: makeCanvas(1) });
  const { canvas } = image;
  if (image.key !== key) {
    const side = (canvas.width = canvas.height = Math.ceil(radius * 2.1));
    model.draw(canvas.getContext('2d'), side / 2, side / 2, radius / 0.96, {
      ...options,
      yaw: turn / radius,
      quality: 2,
    });
    image.key = key;
  }
  const side = (canvas.width * r) / radius;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, x - side / 2, y - side / 2, side, side);
}
