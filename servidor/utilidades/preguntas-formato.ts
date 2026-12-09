import { readFile } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { db } from './conexion';
import { inspectDocument } from './documentos-institucionales';
export async function preguntasFormatoVigente(config: any = null) {
 const [rows]=await db().execute<any[]>(`SELECT d.id,d.nombre_original,d.nombre_archivo,d.mime_type FROM app_config c JOIN documentos d ON CAST(d.id AS TEXT)=c.valor WHERE c.clave='formato_evaluacion_activo' AND d.estado='ACTIVO' AND d.formato_codigo='003-04' LIMIT 1`);
 const active=rows[0];if(!active)return config;
 const path=join(process.cwd(),'.data','uploads','documents',basename(String(active.nombre_archivo)));
 let file;try{file=await readFile(path);}catch{throw createError({statusCode:422,statusMessage:'El formato de evaluación vigente no está disponible. Vuelve a cargarlo.'});}
 const format=await inspectDocument(active.nombre_original,active.mime_type,file);
 if(!format?.evaluation || format.evaluation.preguntas.length!==7)throw createError({statusCode:422,statusMessage:'Carga un formato .docx con una tabla de siete criterios de evaluación.'});
 return {...config,preguntas:format.evaluation.preguntas,niveles:format.evaluation.niveles,pesos:config?.pesos || Array(7).fill(100/7),formato_documento_id:active.id};
}
