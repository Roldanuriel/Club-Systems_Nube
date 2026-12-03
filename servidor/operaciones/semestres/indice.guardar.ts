import { z } from 'zod';
import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
import { audit } from '../../utilidades/auditoria';
const schema = z.object({ numero: z.coerce.number().int().min(1).max(9) });
export default defineEventHandler(async event => {
  const user = await requireUser(event, ['SUPERADMIN']);
  const body = schema.safeParse(await readBody(event));
  if (!body.success) throw createError({ statusCode: 422, statusMessage: 'Datos de semestre inválidos' });
  const [dup] = await db().execute<any[]>('SELECT id FROM semestres WHERE numero = ? LIMIT 1', [body.data.numero]);
  if (dup.length) throw createError({ statusCode: 409, statusMessage: 'Ya existe ese semestre' });
  const [result] = await db().execute<any>('INSERT INTO semestres (numero) VALUES (?)', [body.data.numero]);
  const id = Number(result.insertId);
  await audit(user.id, 'SEMESTRE_CREADO', `Semestre ${id} (${body.data.numero})`);
  setResponseStatus(event, 201);
  return { status: 'success', data: { id, numero: body.data.numero } };
});
