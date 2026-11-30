export const diasCalendario = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
export const tiposEvento = ['Acto cívico','Desfile','Día festivo','Participación','Conmemoración','Evento especial','Otro'];
export const mesesCalendario = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const mesesCortos = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function fechaTexto(fecha) {
  return String(fecha?.fecha ?? fecha ?? '').slice(0, 10);
}

export function nombreMes(fecha, corto = false) {
  const indice = Number(fechaTexto(fecha).slice(5, 7)) - 1;
  if (!Number.isInteger(indice) || indice < 0 || indice > 11) return '';
  return corto ? mesesCortos[indice] : mesesCalendario[indice];
}

export function fechaConMes(fecha) {
  const texto = fechaTexto(fecha);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return '';
  return `${Number(texto.slice(8, 10))} de ${nombreMes(texto)} de ${texto.slice(0, 4)}`;
}

export function fechaCortaConMes(fecha) {
  const texto = fechaTexto(fecha);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto;
  return `${texto.slice(8, 10)} ${nombreMes(texto, true).toUpperCase()}`;
}

export function agruparFechasPorMes(fechas) {
  const grupos = new Map();
  for (const fecha of fechas || []) {
    const texto = fechaTexto(fecha);
    const clave = texto.slice(0, 7);
    if (!clave) continue;
    if (!grupos.has(clave)) grupos.set(clave, { clave, mes: nombreMes(texto), fechas: [] });
    grupos.get(clave).fechas.push(typeof fecha === 'string' ? { fecha: texto, tipo: 'Club', nombre: '' } : fecha);
  }
  return [...grupos.values()];
}

export function tipoLegible(fecha) {
  return String(fecha?.tipo || 'Club').replace(/^Club\s*\+\s*/, '') || 'Club';
}

export function resumenFechasPorMes(fechas) {
  return agruparFechasPorMes(fechas)
    .map(grupo => `${grupo.mes}: ${grupo.fechas.map(f => `${f.fecha.slice(8, 10)}${f.tipo && f.tipo !== 'Club' ? '*' : ''}`).join(', ')}`)
    .join(' · ');
}

export function fechasListas(config, dias) {
  const parse = s => { if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return null;const d=new Date(s+'T12:00:00Z');return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s?d:null; };
  const inicio=parse(config.inicio),fin=parse(config.fin);
  if(!inicio||!fin||inicio>fin)throw new Error('Indica un inicio y un fin válidos.');
  if((fin-inicio)/86400000>366)throw new Error('El intervalo no debe superar un año.');
  if(!dias.length||new Set(dias).size!==dias.length||dias.some(d=>!diasCalendario.includes(d)))throw new Error('Configura los días semanales en Configuración → Días y horarios.');
  const fechas=new Map();
  for(let d=new Date(inicio);d<=fin;d.setUTCDate(d.getUTCDate()+1)){if(dias.includes(diasCalendario[d.getUTCDay()]))fechas.set(d.toISOString().slice(0,10),{fecha:d.toISOString().slice(0,10),tipo:'Club',nombre:''});}
  for(const e of config.eventos||[]){const d=parse(e.fecha);if(!d||d<inicio||d>fin)throw new Error('Las fechas especiales deben estar dentro del intervalo.');if(!tiposEvento.includes(e.tipo)||!String(e.nombre||'').trim())throw new Error('Completa el tipo y nombre de cada fecha especial.');const anterior=fechas.get(e.fecha);fechas.set(e.fecha,{fecha:e.fecha,tipo:anterior?.tipo==='Club'?'Club + '+e.tipo:e.tipo,nombre:[anterior?.nombre,e.nombre].filter(Boolean).join(' / ')});}
  return [...fechas.values()].sort((a,b)=>a.fecha.localeCompare(b.fecha));
}
