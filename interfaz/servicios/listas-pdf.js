import { jsPDF } from 'jspdf';
import { nombreCompleto, claveOrdenNombre } from './nombres.js';
import { agruparFechasPorMes, fechaConMes, nombreMes, tipoLegible } from './calendario-listas.js';

const X = 15;
const FIN = 325;
const ANCHO = FIN - X;
const X_NUMERO = 17;
const X_NOMBRE = 26;
const X_CONTROL = 110;
const X_FECHAS = 145;
const ANCHO_FECHAS = FIN - X_FECHAS;
const ALTO_FILA = 8;

const nuevoDocumento = () => new jsPDF({ unit: 'mm', format: [216, 340], orientation: 'landscape' });

function normalizarFecha(fecha) {
  if (typeof fecha === 'string') return { fecha: fecha.slice(0, 10), tipo: 'Club', nombre: '' };
  return {
    fecha: String(fecha?.fecha || '').slice(0, 10),
    tipo: String(fecha?.tipo || 'Club'),
    nombre: String(fecha?.nombre || '')
  };
}

function esEspecial(fecha) {
  return Boolean(fecha.tipo && fecha.tipo !== 'Club');
}

function monitorDelClub(club) {
  const monitores = Array.isArray(club?.monitores) ? club.monitores : [];
  const usuarios = Array.isArray(club?.usuarios) ? club.usuarios : [];
  const asignado = monitores[0] || usuarios.find(u => String(u?.tipo || u?.rol || '').toUpperCase() === 'MONITOR');
  const fuente = club?.monitor || club?.monitor_nombre || club?.nombre_monitor ||
    club?.usuario_monitor || asignado || club?.responsable;
  if (!fuente) return 'No asignado';
  if (typeof fuente === 'string') return fuente.trim() || 'No asignado';
  if (Array.isArray(fuente)) return fuente.length ? monitorDelClub({ monitores: fuente }) : 'No asignado';
  return nombreCompleto(fuente) || String(fuente.nombre || '').trim() || 'No asignado';
}

function encabezadoBase(doc, categoria, club, monitor, subtitulo) {
  doc.setTextColor(24, 49, 89);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Instituto Tecnológico de Tlaxiaco', X, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(subtitulo, X, 20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  const titulo = doc.splitTextToSize(`${categoria.titulo} / ${club.nombre}`, ANCHO);
  doc.text(titulo, X, 27);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Monitor(a): ${monitor}`, X, 27 + titulo.length * 4 + 2);
  return 27 + titulo.length * 4 + 8;
}

function dibujarFechas(doc, fechas, y) {
  const grupos = agruparFechasPorMes(fechas);
  const col = ANCHO_FECHAS / Math.max(1, fechas.length);
  const anchoBandera = 7;
  let indice = 0;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Fechas de actividades · todas en una sola línea', X, y);
  doc.setFontSize(6.5);
  doc.setFillColor(240, 246, 255);
  doc.rect(X_FECHAS, y + 2, ANCHO_FECHAS, anchoBandera, 'F');
  for (const grupo of grupos) {
    const desde = X_FECHAS + indice * col;
    const anchoGrupo = grupo.fechas.length * col;
    const etiqueta = anchoGrupo < 18 ? nombreMes(grupo.fechas[0].fecha, true) : grupo.mes;
    doc.text(doc.splitTextToSize(etiqueta.toUpperCase(), Math.max(10, anchoGrupo - 1)), desde + anchoGrupo / 2, y + 6.5, { align: 'center' });
    if (indice > 0) doc.line(desde, y + 2, desde, y + 2 + anchoBandera);
    indice += grupo.fechas.length;
  }
  doc.line(FIN, y + 2, FIN, y + 2 + anchoBandera);

  const yCabecera = y + 2 + anchoBandera;
  doc.setFillColor(226, 237, 252);
  doc.rect(X, yCabecera, ANCHO, 8, 'F');
  doc.setFontSize(7);
  doc.text('N.º', X_NUMERO, yCabecera + 5);
  doc.text('Apellidos y nombre', X_NOMBRE, yCabecera + 5);
  doc.text('Control', X_CONTROL, yCabecera + 5);
  const tamanoFecha = fechas.length > 26 ? 5 : fechas.length > 20 ? 6 : 7;
  doc.setFontSize(tamanoFecha);
  fechas.forEach((fecha, i) => {
    const desde = X_FECHAS + i * col;
    doc.line(desde, yCabecera, desde, yCabecera + 8);
    doc.text(`${fecha.fecha.slice(8, 10)}${esEspecial(fecha) ? '*' : ''}`, desde + col / 2, yCabecera + 5.5, { align: 'center' });
  });
  doc.line(FIN, yCabecera, FIN, yCabecera + 8);
  doc.setDrawColor(200, 215, 235);
  doc.line(X, yCabecera + 8, FIN, yCabecera + 8);

  let siguiente = yCabecera + 8;
  const eventos = fechas.filter(esEspecial);

  if (eventos.length) {
    const gruposEventos = agruparFechasPorMes(eventos);
    const colEventos = ANCHO_FECHAS / eventos.length;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('Actos cívicos, festivos y participaciones · todas en una sola línea', X, siguiente + 5);
    doc.setFontSize(6.5);
    doc.setFillColor(255, 246, 214);
    doc.rect(X_FECHAS, siguiente + 2, ANCHO_FECHAS, 7, 'F');
    let indiceEvento = 0;
    for (const grupo of gruposEventos) {
      const desde = X_FECHAS + indiceEvento * colEventos;
      const anchoGrupo = grupo.fechas.length * colEventos;
      const etiqueta = anchoGrupo < 18 ? nombreMes(grupo.fechas[0].fecha, true) : grupo.mes;
      doc.text(doc.splitTextToSize(etiqueta.toUpperCase(), Math.max(10, anchoGrupo - 1)), desde + anchoGrupo / 2, siguiente + 6.5, { align: 'center' });
      if (indiceEvento > 0) doc.line(desde, siguiente + 2, desde, siguiente + 9);
      indiceEvento += grupo.fechas.length;
    }
    doc.line(FIN, siguiente + 2, FIN, siguiente + 9);

    const yDiasEventos = siguiente + 9;
    doc.setFillColor(255, 243, 212);
    doc.rect(X_FECHAS, yDiasEventos, ANCHO_FECHAS, 7, 'F');
    eventos.forEach((evento, i) => {
      const desde = X_FECHAS + i * colEventos;
      doc.line(desde, yDiasEventos, desde, yDiasEventos + 7);
      doc.setFont('helvetica', 'bold');
      doc.text(String(Number(evento.fecha.slice(8, 10))), desde + colEventos / 2, yDiasEventos + 5, { align: 'center' });
    });
    doc.line(FIN, yDiasEventos, FIN, yDiasEventos + 7);
    siguiente = yDiasEventos + 7;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Detalle de actos cívicos, festivos y participaciones', X, siguiente + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  if (!eventos.length) {
    doc.text('Sin fechas especiales registradas en este periodo.', X, siguiente + 10);
    siguiente += 14;
  } else {
    eventos.forEach((evento, i) => {
      const fila = siguiente + 10 + i * 4.5;
      doc.text(fechaConMes(evento.fecha), X, fila);
      doc.text(tipoLegible(evento), 88, fila);
      doc.text(doc.splitTextToSize(evento.nombre, 180)[0] || '', 125, fila);
    });
    siguiente += 12 + eventos.length * 4.5;
  }
  return siguiente + 2;
}

function piePaginas(doc, monitoresPorPagina) {
  const total = doc.getNumberOfPages();
  for (let pagina = 1; pagina <= total; pagina++) {
    doc.setPage(pagina);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(90, 105, 125);
    const monitor = monitoresPorPagina[pagina] || 'No asignado';
    doc.text(`Monitor(a): ${monitor}`, X, 199);
    doc.setDrawColor(160, 180, 205);
    doc.line(X, 201, 125, 201);
    doc.text(`Página ${pagina} de ${total}`, FIN, 207, { align: 'right' });
  }
}

export function crearListasPDF(grupos) {
  const doc = nuevoDocumento();
  const monitoresPorPagina = {};
  let primera = true;
  const nombre = nombreCompleto;

  for (const categoria of grupos) {
    for (const club of categoria.clubes) {
      if (!club.alumnos.length) continue;
      const monitor = monitorDelClub(club);
      const alumnos = [...club.alumnos].sort((a, b) => claveOrdenNombre(a).localeCompare(claveOrdenNombre(b), 'es'));
      const registrosPorPagina = 17;
      for (let offset = 0; offset < alumnos.length; offset += registrosPorPagina) {
        if (!primera) doc.addPage([216, 340], 'landscape');
        primera = false;
        monitoresPorPagina[doc.getNumberOfPages()] = monitor;
        let y = encabezadoBase(doc, categoria, club, monitor, 'Actividades extraescolares · Listas de alumnos');
        doc.setFillColor(227, 237, 252);
        doc.rect(X, y, ANCHO, 10, 'F');
        doc.setFontSize(9);
        doc.text('N.º', X_NUMERO, y + 6);
        doc.text('Apellidos y nombre', X_NOMBRE, y + 6);
        doc.text('N.º de control', X_CONTROL, y + 6);
        doc.text('Periodo', 244, y + 6);
        y += 10;
        alumnos.slice(offset, offset + registrosPorPagina).forEach((alumno, i) => {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          doc.setTextColor(36, 52, 74);
          const lineas = doc.splitTextToSize(nombre(alumno), 110);
          const periodo = doc.splitTextToSize(String(alumno.periodo || ''), 77);
          const alto = Math.max(10, Math.max(lineas.length, periodo.length) * 4.5 + 5);
          if (i % 2 === 0) {
            doc.setFillColor(247, 250, 255);
            doc.rect(X, y, ANCHO, alto, 'F');
          }
          doc.text(String(offset + i + 1), X_NUMERO, y + 6);
          doc.text(lineas, X_NOMBRE, y + 6);
          doc.text(String(alumno.numeroControl || alumno.control || ''), X_CONTROL, y + 6);
          doc.text(periodo, 244, y + 6);
          y += alto;
          doc.setDrawColor(220, 230, 244);
          doc.line(X, y, FIN, y);
        });
      }
    }
  }
  if (primera) throw new Error('No hay alumnos para descargar con estos filtros.');
  piePaginas(doc, monitoresPorPagina);
  return doc;
}

export function crearListasCalendarioPDF(grupos, calendario) {
  const doc = nuevoDocumento();
  const monitoresPorPagina = {};
  const fechas = (calendario?.fechas || []).map(normalizarFecha).filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f.fecha));
  let primera = true;

  for (const categoria of grupos) {
    for (const club of categoria.clubes) {
      if (!club.alumnos.length) continue;
      const monitor = monitorDelClub(club);
      const alumnos = [...club.alumnos].sort((a, b) => claveOrdenNombre(a).localeCompare(claveOrdenNombre(b), 'es'));
      const registro = (() => {
        if (!primera) doc.addPage([216, 340], 'landscape');
        primera = false;
        monitoresPorPagina[doc.getNumberOfPages()] = monitor;
        let y = encabezadoBase(doc, categoria, club, monitor, 'Actividades extraescolares · Lista de asistencia');
        const inicioTabla = dibujarFechas(doc, fechas, y);
        return inicioTabla;
      })();
      const filasPorPagina = Math.max(4, Math.floor((197 - registro) / ALTO_FILA));
      for (let offset = 0; offset < alumnos.length; offset += filasPorPagina) {
        if (offset > 0) {
          doc.addPage([216, 340], 'landscape');
          monitoresPorPagina[doc.getNumberOfPages()] = monitor;
          let y = encabezadoBase(doc, categoria, club, monitor, 'Actividades extraescolares · Lista de asistencia');
          dibujarFechas(doc, fechas, y);
        }
        const col = ANCHO_FECHAS / Math.max(1, fechas.length);
        alumnos.slice(offset, offset + filasPorPagina).forEach((alumno, i) => {
          const top = registro + i * ALTO_FILA;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(36, 52, 74);
          if (i % 2 === 0) {
            doc.setFillColor(247, 250, 255);
            doc.rect(X, top, ANCHO, ALTO_FILA, 'F');
          }
          doc.text(String(offset + i + 1), X_NUMERO, top + 5.5);
          doc.text(doc.splitTextToSize(nombreCompleto(alumno), 78)[0] || '', X_NOMBRE, top + 5.5);
          doc.text(String(alumno.numeroControl || alumno.control || ''), X_CONTROL, top + 5.5);
          doc.setDrawColor(200, 215, 235);
          doc.line(X_CONTROL + 30, top, X_CONTROL + 30, top + ALTO_FILA);
          doc.line(X_FECHAS, top, X_FECHAS, top + ALTO_FILA);
          fechas.forEach((_, j) => doc.line(X_FECHAS + (j + 1) * col, top, X_FECHAS + (j + 1) * col, top + ALTO_FILA));
          doc.line(X, top + ALTO_FILA, FIN, top + ALTO_FILA);
        });
      }
    }
  }
  if (primera) throw new Error('No hay fechas o alumnos para generar la lista.');
  piePaginas(doc, monitoresPorPagina);
  return doc;
}
