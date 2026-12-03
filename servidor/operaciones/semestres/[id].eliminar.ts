import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
import { audit } from '../../utilidades/auditoria';
import { positiveId } from '../../utilidades/validacion';
export default defineEventHandler(async event => {
  const user = await requireUser(event, ['SUPERADMIN']);
  const id = positiveId(getRouterParam(event, 'id'));
  const [refs] = await db().execute<any[]>('SELECT COUNT(*) total FROM alumnos WHERE semestre_id = ?', [id]);
  if (Number(refs[0]?.total || 0) > 0) throw createError({ statusCode: 409, statusMessage: 'No se puede eliminar: hay alumnos registrados con este semestre.' });
  const [result] = await db().execute<any>('DELETE FROM semestres WHERE id = ?', [id]);
  if (!result.affectedRows) throw createError({ statusCode: 404, statusMessage: 'Semestre no encontrado' });
  await audit(user.id, 'SEMESTRE_ELIMINADO', `Semestre ${id}`);
  return { status: 'success', ok: true };
});
