import { z } from 'zod';
import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
import { audit } from '../../utilidades/auditoria';
import { positiveId, textPattern, titleCase } from '../../utilidades/validacion';
const schema = z.object({ nombre: z.string().trim().min(1).max(100).optional(), abreviatura: z.string().trim().min(1).max(20).optional() }).refine(v => Object.keys(v).length > 0);
export default defineEventHandler(async event => {
  const user = await requireUser(event, ['SUPERADMIN']);
  const id = positiveId(getRouterParam(event, 'id'));
  const body = schema.safeParse(await readBody(event));
  if (!body.success) throw createError({ statusCode: 422, statusMessage: 'Datos de carrera inválidos' });
  const fields: string[] = []; const values: any[] = [];
  if (body.data.nombre !== undefined) {
    const nombre = titleCase(body.data.nombre);
    if (!textPattern.test(nombre)) throw createError({ statusCode: 422, statusMessage: 'El nombre solo debe contener letras' });
    const [dup] = await db().execute<any[]>('SELECT id FROM carreras WHERE LOWER(TRIM(nombre)) = LOWER(TRIM(?)) AND id <> ? LIMIT 1', [nombre, id]);
    if (dup.length) throw createError({ statusCode: 409, statusMessage: 'Ya existe una carrera con ese nombre' });
    fields.push('nombre = ?'); values.push(nombre);
  }
  if (body.data.abreviatura !== undefined) { fields.push('abreviatura = ?'); values.push(body.data.abreviatura.toUpperCase().replace(/[^A-ZÁÉÍÓÚÑ. ]/g, '').trim()); }
  const [result] = await db().execute<any>(`UPDATE carreras SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
  if (!result.affectedRows) throw createError({ statusCode: 404, statusMessage: 'Carrera no encontrada' });
  await audit(user.id, 'CARRERA_ACTUALIZADA', `Carrera ${id}`);
  return { status: 'success' };
});
