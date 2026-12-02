import JSZip from 'jszip';
import api from './cliente-http';
import { completarEvaluacionPdf } from './evaluacion-pdf';
export async function descargarEvaluacionesPdf(clubs, studentId) {
  const {data:formats}=await api.get('/formatos');
  const template=formats.data?.find(f=>f.codigo==='003-04')?.documento;
  if(!template)throw Error('Carga el formato de evaluación en Carga de formatos.');
  if(!/\.docx$/i.test(template.nombre_original))throw Error('Guarda el formato como Word .docx y cárgalo nuevamente para conservar su diseño.');
  const {data:original}=await api.get('/documentos/'+template.id,{responseType:'arraybuffer'});
  const files=[];
  const safe=s=>String(s||'').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_');
  for(const club of clubs)for(const student of club.alumnos.filter(s=>studentId?Number(s.id)===Number(studentId):s.evaluacion_id)){
    const content=await completarEvaluacionPdf(original,club,student);
    files.push({name:safe(club.club.nombre)+'/Evaluacion_'+safe(student.numeroControl||student.id)+'.pdf',content});
  }
  if(!files.length)throw Error('No hay evaluaciones guardadas para descargar.');
  let blob,name;
  if(files.length===1){blob=new Blob([files[0].content],{type:'application/pdf'});name=files[0].name.split('/').pop();}
  else{const zip=new JSZip();files.forEach(f=>zip.file(f.name,f.content));blob=await zip.generateAsync({type:'blob'});name='Evaluaciones.zip';}
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export async function descargarEvaluacionAlumno(clubId,studentId){const {data}=await api.get('/formatos/datos',{params:{club_id:clubId}});await descargarEvaluacionesPdf([data.data],studentId);}
