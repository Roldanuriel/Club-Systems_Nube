import api from './cliente-http';
import { completarResultadosWord } from './resultados-word';
export async function generarResultadosPdf(clubId,details,ids){
 const [{data:formats},{data:response}]=await Promise.all([api.get('/formatos'),api.get('/formatos/datos',{params:{club_id:clubId}})]);
 const template=formats.data?.find(f=>f.codigo==='003-03')?.documento;if(!template)throw Error('Carga el documento en Resultados y firmas (003-03).');if(!/\.docx$/i.test(template.nombre_original))throw Error('Carga el formato de Resultados y firmas como Word .docx.');
 const data=response.data;if(ids?.length)data.alumnos=data.alumnos.filter(a=>ids.some(id=>Number(id)===Number(a.id)));
 const {data:original}=await api.get('/documentos/'+template.id,{responseType:'arraybuffer'});const word=await completarResultadosWord(original,data,details);
 try{const result=await api.post('/formatos/convertir-pdf',word,{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'},responseType:'arraybuffer',timeout:90000});return new Blob([result.data],{type:'application/pdf'});}catch(e){if(e.response?.data instanceof ArrayBuffer){let body;try{body=JSON.parse(new TextDecoder().decode(e.response.data));}catch{}if(body)throw Error(body.statusMessage||body.message||'No se pudo convertir el documento.');}throw e;}
}
