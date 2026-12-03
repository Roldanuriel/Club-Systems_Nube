import type { DatabaseRow } from '../../tipos/base-de-datos';
import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
export default defineEventHandler(async event => {
  await requireUser(event);
  const [rows] = await db().query<DatabaseRow[]>('SELECT id, numero FROM semestres ORDER BY numero ASC, id ASC');
  return { status: 'success', data: rows };
});
