import JSZip from 'jszip';
import { nombreCompleto } from './nombres';
import { unirEvaluacionesPdf } from './unir-evaluaciones-pdf';
import api from './cliente-http';
import { completarEvaluacionPdf } from './evaluacion-pdf';
import { actualizarDescarga, conDescarga } from './estado-descarga';
export async function descargarEvaluacionesPdf(clubs, studentId, { unir = false } = {}) {
  return conDescarga(async () => {
  const {data:formats}=await api.get('/formatos');
  const template=formats.data?.find(f=>f.codigo==='003-04')?.documento;
  if(!template)throw Error('Carga el formato de evaluación en Carga de formatos.');
  if(!/\.docx$/i.test(template.nombre_original))throw Error('Guarda el formato como Word .docx y cárgalo nuevamente para conservar su diseño.');
  const {data:original}=await api.get('/documentos/'+template.id,{responseType:'arraybuffer'});
  const pendientes = clubs.flatMap(club => [...club.alumnos].sort((a,b)=>nombreCompleto(a).localeCompare(nombreCompleto(b),'es')).filter(s => studentId ? Number(s.id) === Number(studentId) : s.evaluacion_id).map(student => ({ club, student })));
  if (!pendientes.length) throw Error('No hay evaluaciones guardadas para descargar.');
  const files=[];
  const safe=s=>String(s||'').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_');
  for (let i = 0; i < pendientes.length; i++) {
    const { club, student } = pendientes[i];
    actualizarDescarga(`Generando evaluación ${i + 1} de ${pendientes.length}…`, 20 + (i / pendientes.length) * 65);
    const content=await completarEvaluacionPdf(original,club,student);
    files.push({name:safe(club.club.nombre)+'/Evaluacion_'+safe(student.numeroControl||student.id)+'.pdf',content});
  }
  actualizarDescarga(unir ? 'Reuniendo las evaluaciones en un PDF…' : files.length > 1 ? 'Comprimiendo archivo ZIP…' : 'Preparando el PDF…', 92);
  let blob,name;
  if(unir){blob=new Blob([await unirEvaluacionesPdf(files.map(f=>f.content))],{type:'application/pdf'});name='Evaluaciones_'+safe(clubs[0]?.club?.nombre||'club')+'.pdf';}
  else if(files.length===1){blob=new Blob([files[0].content],{type:'application/pdf'});name=files[0].name.split('/').pop();}
  else{const zip=new JSZip();files.forEach(f=>zip.file(f.name,f.content));blob=await zip.generateAsync({type:'blob'});name='Evaluaciones.zip';}
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }, 'Generando la evaluación en PDF. Espera un momento…');
}
export async function descargarEvaluacionAlumno(clubId,studentId){const {data}=await api.get('/formatos/datos',{params:{club_id:clubId}});await descargarEvaluacionesPdf([data.data],studentId);}

export async function descargarEvaluacionesClub(clubId){if(!clubId)throw Error('No hay un club asignado.');const {data}=await api.get('/formatos/datos',{params:{club_id:clubId}});await descargarEvaluacionesPdf([data.data],null,{unir:true});}
