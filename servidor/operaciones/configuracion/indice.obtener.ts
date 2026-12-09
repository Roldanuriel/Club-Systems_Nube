import { preguntasFormatoVigente } from '../../utilidades/preguntas-formato';
import type { DatabaseRow } from '../../tipos/base-de-datos';
import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
export default defineEventHandler(async event => {
  await requireUser(event);
  const query = getQuery(event);
  const key = typeof query.clave === 'string' ? query.clave.trim() : '';
  const periodId = Number(query.periodo_id || 0);
  if (periodId > 0) {
    const sql = key ? 'SELECT clave, valor FROM historial_configuracion WHERE periodo_id = ? AND clave = ? LIMIT 1' : 'SELECT clave, valor FROM historial_configuracion WHERE periodo_id = ? ORDER BY clave';
    const params = key ? [periodId, key] : [periodId];
    const [rows] = await db().execute<DatabaseRow[]>(sql, params);
    return {
      status: 'success',
      data: key ? rows[0] || null : rows
    };
  }
  const sql = key ? 'SELECT clave, valor, actualizado_en FROM app_config WHERE clave = ? LIMIT 1' : 'SELECT clave, valor, actualizado_en FROM app_config ORDER BY clave';
  const [databaseRows] = await db().execute<DatabaseRow[]>(sql, key ? [key] : []);
  if (/^evaluacion_config_\d+$/.test(key)) {
    const previous=databaseRows[0]?.valor ? JSON.parse(String(databaseRows[0].valor)) : null;
    const config=await preguntasFormatoVigente(previous);
    return {status:'success',data:config?{clave:key,valor:JSON.stringify(config)}:null};
  }
  return {
    status: 'success',
    data: key ? databaseRows[0] || null : databaseRows
  };
});
