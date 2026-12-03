import { reactive } from 'vue';

export const estadoDescarga = reactive({
  activo: false,
  titulo: 'Preparando descarga',
  detalle: 'Espera un momento, estamos generando tu archivo.',
  progreso: 12
});

let temporizador = null;

export function iniciarDescarga(detalle = 'Estamos generando tu archivo. Esto puede tardar unos segundos.') {
  estadoDescarga.activo = true;
  estadoDescarga.titulo = 'Preparando descarga';
  estadoDescarga.detalle = detalle;
  estadoDescarga.progreso = 12;
  clearInterval(temporizador);
  temporizador = setInterval(() => {
    if (!estadoDescarga.activo) return;
    estadoDescarga.progreso = Math.min(92, estadoDescarga.progreso + (estadoDescarga.progreso < 60 ? 8 : 3));
  }, 450);
}

export function actualizarDescarga(detalle, progreso) {
  if (!estadoDescarga.activo) return;
  if (detalle) estadoDescarga.detalle = detalle;
  if (typeof progreso === 'number') estadoDescarga.progreso = Math.max(estadoDescarga.progreso, Math.min(95, progreso));
}

export function finalizarDescarga(detalle = 'Archivo listo. La descarga comenzará en un momento.') {
  if (!estadoDescarga.activo) return;
  estadoDescarga.titulo = 'Descarga lista';
  estadoDescarga.detalle = detalle;
  estadoDescarga.progreso = 100;
  clearInterval(temporizador);
  setTimeout(() => {
    estadoDescarga.activo = false;
    estadoDescarga.progreso = 12;
  }, 900);
}

export function fallarDescarga(detalle = 'No se pudo completar la descarga. Inténtalo de nuevo.') {
  estadoDescarga.titulo = 'No se pudo descargar';
  estadoDescarga.detalle = detalle;
  clearInterval(temporizador);
  setTimeout(() => {
    estadoDescarga.activo = false;
    estadoDescarga.progreso = 12;
  }, 1600);
}

export async function conDescarga(tarea, detalle) {
  iniciarDescarga(detalle);
  try {
    const resultado = await tarea();
    finalizarDescarga();
    return resultado;
  } catch (error) {
    fallarDescarga(error?.message || 'No se pudo completar la descarga.');
    throw error;
  }
}
