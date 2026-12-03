const meses = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

// El periodo se muestra por meses, no por fechas exactas.
export function periodoMeses(inicio, fin) {
  const desde = Number(String(inicio ?? '').slice(5, 7));
  const hasta = Number(String(fin ?? '').slice(5, 7));
  if (!Number.isInteger(desde) || !Number.isInteger(hasta) || desde < 1 || desde > 12 || hasta < 1 || hasta > 12) return '';
  if (desde >= 8) return 'AGOSTO - DICIEMBRE';
  if (hasta <= 6) return 'ENERO-JUNIO';
  return `${meses[desde - 1]}-${meses[hasta - 1]}`;
}
