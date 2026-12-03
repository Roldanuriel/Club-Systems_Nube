import { evaluationInteger } from './reglas-evaluacion.js';
import { periodoMeses } from './periodos.js';
import JSZip from 'jszip';
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const nodes = (node, name) => Array.from(node.getElementsByTagNameNS(W, name));
const text = node => nodes(node, 't').map(n => n.textContent).join('');
function fill(node, value, doc) {
  const texts = nodes(node, 't');
  if (texts.length) { texts[0].textContent = value; texts.slice(1).forEach(n => { n.textContent = ''; }); }
  else { const p = node.localName === 'p' ? node : nodes(node, 'p')[0]; if (!p) throw Error('El formato no contiene un espacio de texto válido.'); const r=doc.createElementNS(W,'w:r'),t=doc.createElementNS(W,'w:t');t.textContent=value;r.appendChild(t);p.appendChild(r); }
}
export async function completarEvaluacionWord(original, data, student, xml = { DOMParser, XMLSerializer }) {
  if (!student?.evaluacion_id) throw Error('El monitor debe guardar la evaluación antes de descargarla.');
  const scores=Array.from({length:7},(_,i)=>student['criterio_'+(i+1)]);
  if(scores.some(v=>v===null||v===undefined||!Number.isInteger(Number(v))||Number(v)<0||Number(v)>4)) throw Error('La evaluación tiene criterios pendientes.');
  const zip=await JSZip.loadAsync(original);const part=zip.file('word/document.xml');if(!part)throw Error('Carga el formato de evaluación en Word .docx.');
  const doc=new xml.DOMParser().parseFromString(await part.async('string'),'application/xml');
  // Limpiar referencias del instructivo antes de insertar datos del alumno.
  // Los números pueden estar repartidos entre varios fragmentos de Word.
  for(const paragraph of nodes(doc,'p')) {
    const runs=nodes(paragraph,'t');const joined=runs.map(n=>n.textContent).join('');
    const ranges=[...joined.matchAll(/\(\s*\d+\s*\)/g)].map(m=>[m.index,m.index+m[0].length]);
    let offset=0;
    for(const run of runs){const value=run.textContent;run.textContent=[...value].filter((_,index)=>!ranges.some(([a,b])=>offset+index>=a&&offset+index<b)).join('');offset+=value.length;}
  }
  const paragraphs=nodes(doc,'p');
  function field(pattern,value) { const p=paragraphs.find(p=>pattern.test(text(p).replace(/\s+/g,' ').trim()));if(!p)throw Error('El Word no corresponde al formato de evaluación de desempeño esperado.'); fill(p,value,doc); }
  field(/^Nombre del estudiante/i,'Nombre del estudiante: '+[student.apellidoP,student.apellidoM,student.nombre].filter(Boolean).join(' '));
  field(/^Actividad Cultural/i,'Actividad Cultural y/o Deportiva: '+data.club.nombre);
  const periodo = periodoMeses(data.periodo?.fecha_inicio, data.periodo?.fecha_fin) || data.periodo?.nombre || '';
  field(/^Periodo de realizaci/i,'Periodo de realización: '+periodo);
  const table=nodes(doc,'tbl').find(t=>text(t).includes('Criterios a evaluar'));if(!table)throw Error('No se encontró la tabla de criterios.');
  for(let i=0;i<7;i++){const row=nodes(table,'tr').find(r=>{const cells=Array.from(r.childNodes).filter(n=>n.localName==='tc');return cells.length===7 && text(cells[0]).trim()===String(i+1)});if(!row)throw Error('La tabla debe contener los siete criterios y cinco niveles.');const cells=Array.from(row.childNodes).filter(n=>n.localName==='tc');if(data.evaluacion_config?.preguntas?.[i])fill(cells[1],data.evaluacion_config.preguntas[i],doc);for(let j=0;j<5;j++)fill(cells[j+2],Number(scores[i])===j?'X':'',doc);}
  field(/^Observaciones\s*:/i,'Observaciones: '+(student.observaciones||''));
  field(/^Valor numérico de/i,'Valor numérico de la actividad Cultural y/o Deportiva: '+evaluationInteger(student.valor_numerico));
  const levels=['Insuficiente','Suficiente','Bueno','Notable','Excelente'];const level=levels[Number(student.nivel_desempeno)];if(!level||!Number.isFinite(Number(student.valor_numerico)))throw Error('El resultado guardado no es válido.');
  field(/^Nivel de desempeño alcanzado/i,'Nivel de desempeño alcanzado de la actividad Cultural y/o Deportiva: '+level);
  // El instructivo pertenece a la plantilla, no a la evaluación emitida.
  const body=nodes(doc,'body')[0];
  const heading=nodes(body,'p').find(p=>/^INSTRUCTIVO DE LLENADO$/i.test(text(p).replace(/\s+/g,' ').trim()));
  if(heading){
    let start=heading;
    while(start.parentNode!==body)start=start.parentNode;
    let previous=start.previousSibling;
    while(previous && (!previous.localName || (previous.localName==='p' && !text(previous).trim() && !nodes(previous,'drawing').length && !nodes(previous,'pict').length))){
      const before=previous.previousSibling;body.removeChild(previous);previous=before;
    }
    for(let node=start;node;){const next=node.nextSibling;if(node.localName!=='sectPr')body.removeChild(node);node=next;}
  }
  zip.file('word/document.xml',new xml.XMLSerializer().serializeToString(doc));return zip.generateAsync({type:'uint8array'});
}
