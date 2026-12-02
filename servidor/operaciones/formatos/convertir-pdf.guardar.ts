import JSZip from 'jszip';
import { requireUser } from '../../utilidades/autenticacion';
import { convertirWordPdf } from '../../utilidades/convertir-word-pdf';
export default defineEventHandler(async event=>{
 await requireUser(event,['SUPERADMIN','ADMIN','MONITOR']);
 const max=5*1024*1024;
 if(Number(getHeader(event,'content-length')||0)>max)throw createError({statusCode:413,statusMessage:'El formato no debe exceder 5 MB'});
 const raw=await readRawBody(event,false);
 if(!raw||raw.length>max)throw createError({statusCode:413,statusMessage:'Formato vacío o demasiado grande'});
 const bytes=Buffer.from(raw);
 try {
  const zip=await JSZip.loadAsync(bytes);
  if(!zip.file('word/document.xml')||!zip.file('[Content_Types].xml'))throw Error();
  let size=0;
  for(const [name,entry] of Object.entries(zip.files)){
   if(entry.dir)continue;
   if(/vbaProject|embeddings\//i.test(name))throw Error();
   const content=await entry.async('nodebuffer');size+=content.length;if(size>30*1024*1024)throw Error();
   if(/\.rels$/.test(name)&&/TargetMode\s*=\s*["']External/i.test(content.toString()))throw Error();
   if(/\.xml$/.test(name)&&/\b(DDEAUTO|INCLUDETEXT|INCLUDEPICTURE)\b/i.test(content.toString()))throw Error();
  }
 }catch{throw createError({statusCode:422,statusMessage:'Se requiere un Word .docx válido, sin macros, objetos incrustados ni enlaces externos.'});}
 const pdf=await convertirWordPdf(bytes);
 setHeader(event,'Content-Type','application/pdf');setHeader(event,'Content-Disposition','attachment; filename="Evaluacion.pdf"');setHeader(event,'Cache-Control','private, no-store');return pdf;
});
