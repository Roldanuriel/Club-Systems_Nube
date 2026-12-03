import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
import { audit } from '../../utilidades/auditoria';
import { positiveId } from '../../utilidades/validacion';
export default defineEventHandler(async event => {
  const user = await requireUser(event, ['SUPERADMIN']);
  const id = positiveId(getRouterParam(event, 'id'));
  const [refs] = await db().execute<any[]>('SELECT COUNT(*) total FROM alumnos WHERE carrera_id = ?', [id]);
  if (Number(refs[0]?.total || 0) > 0) throw createError({ statusCode: 409, statusMessage: 'No se puede eliminar: hay alumnos registrados con esta carrera.' });
  const [result] = await db().execute<any>('DELETE FROM carreras WHERE id = ?', [id]);
  if (!result.affectedRows) throw createError({ statusCode: 404, statusMessage: 'Carrera no encontrada' });
  await audit(user.id, 'CARRERA_ELIMINADA', `Carrera ${id}`);
  return { status: 'success', ok: true };
});
