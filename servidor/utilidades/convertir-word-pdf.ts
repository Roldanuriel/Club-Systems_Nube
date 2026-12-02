import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, readFile, writeFile, rm, access } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
const exec=promisify(execFile);
let queue: Promise<unknown>=Promise.resolve();
export function convertirWordPdf(bytes: Buffer): Promise<Buffer> {
  const work=queue.then(()=>convert(bytes));queue=work.catch(()=>{});return work;
}
async function convert(bytes:Buffer) {
 const folder=await mkdtemp(join(tmpdir(),'club-evaluacion-'));
 const input=join(folder,'evaluacion.docx'),output=join(folder,'evaluacion.pdf');
 try {
  await writeFile(input,bytes);
  const candidates=[process.env.LIBREOFFICE_PATH,process.platform==='win32'?'C:/Program Files/LibreOffice/program/soffice.exe':'/usr/bin/libreoffice','C:/Program Files (x86)/LibreOffice/program/soffice.exe'].filter(Boolean) as string[];
  let libre='';for(const candidate of candidates){try{await access(candidate);libre=candidate;break;}catch{}}
  if(libre)await exec(libre,['-env:UserInstallation='+pathToFileURL(join(folder,'profile')).href,'--headless','--convert-to','pdf','--outdir',folder,input],{timeout:60000,windowsHide:true});
  else if(process.platform==='win32'){
   const script=`$ErrorActionPreference='Stop'
$word=$null;$document=$null
try {
 $word=New-Object -ComObject Word.Application
 $word.Visible=$false
 $word.DisplayAlerts=0
 $word.AutomationSecurity=3
 $word.Options.UpdateLinksAtOpen=$false
 $document=$word.Documents.Open($env:CLUB_PDF_INPUT,$false,$true,$false)
 $document.Fields.Update() | Out-Null
 $document.Repaginate()
 $document.ExportAsFixedFormat($env:CLUB_PDF_OUTPUT,17)
} finally {
 if($null -ne $document){$document.Close(0);[Runtime.InteropServices.Marshal]::ReleaseComObject($document)|Out-Null}
 if($null -ne $word){$word.Quit();[Runtime.InteropServices.Marshal]::ReleaseComObject($word)|Out-Null}
}`;
   await exec('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{env:{...process.env,CLUB_PDF_INPUT:input,CLUB_PDF_OUTPUT:output},timeout:60000,windowsHide:true});
  }else throw Error('No hay conversor');
  const pdf=await readFile(output);if(pdf.subarray(0,5).toString()!=='%PDF-')throw Error('PDF inválido');return pdf;
 } catch {throw createError({statusCode:503,statusMessage:'No se pudo convertir el formato original. El equipo servidor necesita Microsoft Word o LibreOffice instalado y disponible.'});}
 finally{await rm(folder,{recursive:true,force:true}).catch(()=>{});}
}
