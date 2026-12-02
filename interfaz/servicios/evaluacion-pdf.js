import api from './cliente-http';
import { completarEvaluacionWord } from './evaluacion-word.js';
export async function completarEvaluacionPdf(original,data,student,xml={DOMParser,XMLSerializer}) {
 const completed=await completarEvaluacionWord(original,data,student,xml);
 try {
  const response=await api.post('/formatos/convertir-pdf',completed,{headers:{'Content-Type':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'},responseType:'arraybuffer',timeout:90000});
  return new Uint8Array(response.data);
 }catch(error){
  if(error.response?.data instanceof ArrayBuffer){try{const body=JSON.parse(new TextDecoder().decode(error.response.data));throw new Error(body.statusMessage||body.message||'No se pudo generar el PDF.');}catch(parsed){if(parsed instanceof SyntaxError)throw error;throw parsed;}}
  throw error;
 }
}
