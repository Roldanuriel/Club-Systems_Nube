import { PDFDocument } from 'pdf-lib';
export async function unirEvaluacionesPdf(archivos) {
  if (!archivos.length) throw Error('No hay evaluaciones guardadas para descargar.');
  const resultado = await PDFDocument.create();
  for (const bytes of archivos) {
    const documento = await PDFDocument.load(bytes);
    const paginas = await resultado.copyPages(documento, documento.getPageIndices());
    paginas.forEach(pagina => resultado.addPage(pagina));
  }
  resultado.setTitle('Evaluaciones de desempeño');
  return resultado.save();
}
