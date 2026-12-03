import { z } from 'zod';
import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
import { audit } from '../../utilidades/auditoria';
import { positiveId } from '../../utilidades/validacion';
const schema = z.object({ numero: z.coerce.number().int().min(1).max(9) });
export default defineEventHandler(async event => {
  const user = await requireUser(event, ['SUPERADMIN']);
  const id = positiveId(getRouterParam(event, 'id'));
  const body = schema.safeParse(await readBody(event));
  if (!body.success) throw createError({ statusCode: 422, statusMessage: 'Datos de semestre inválidos' });
  const [dup] = await db().execute<any[]>('SELECT id FROM semestres WHERE numero = ? AND id <> ? LIMIT 1', [body.data.numero, id]);
  if (dup.length) throw createError({ statusCode: 409, statusMessage: 'Ya existe ese semestre' });
  const [result] = await db().execute<any>('UPDATE semestres SET numero = ? WHERE id = ?', [body.data.numero, id]);
  if (!result.affectedRows) throw createError({ statusCode: 404, statusMessage: 'Semestre no encontrado' });
  await audit(user.id, 'SEMESTRE_ACTUALIZADO', `Semestre ${id}`);
  return { status: 'success' };
});
