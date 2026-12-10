import { z } from 'zod';
import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
import { audit } from '../../utilidades/auditoria';
import { positiveId, textPattern, titleCase } from '../../utilidades/validacion';
const requestSchema = z.object({
  nombre: z.string().trim().min(1).max(50).optional(),
  apellidoP: z.string().trim().min(1).max(50).optional(),
  apellidoM: z.string().trim().min(1).max(50).optional(),
  numeroControl: z.coerce.string().regex(/^\d{8}$/).optional(),
  telefono: z.coerce.string().regex(/^\d{7,15}$/).optional(),
  carrera_id: z.coerce.number().int().positive().optional(),
  semestre_id: z.coerce.number().int().positive().optional(),
  id_club: z.coerce.number().int().positive().optional()
}).refine(value => Object.keys(value).length > 0);
export default defineEventHandler(async event => {
  const currentUser = await requireUser(event, ['SUPERADMIN', 'ADMIN', 'MONITOR']);
  const id = positiveId(getRouterParam(event, 'id'));
  const validatedBody = requestSchema.safeParse(await readBody(event));
  if (!validatedBody.success) throw createError({
    statusCode: 422,
    statusMessage: 'Revisa: ' + [...new Set(validatedBody.error.issues.map(issue => ({nombre:'nombre',apellidoP:'apellido paterno',apellidoM:'apellido materno',numeroControl:'número de control (8 dígitos)',telefono:'teléfono (7 a 15 dígitos)',carrera_id:'carrera',semestre_id:'semestre',id_club:'club'}[String(issue.path[0])] || 'datos del alumno')))].join(', ')
  });
  if (currentUser.rol === 'MONITOR' && validatedBody.data.id_club && Number(currentUser.club_asignado) !== validatedBody.data.id_club) throw createError({
    statusCode: 403,
    statusMessage: 'Este club no está asignado al monitor'
  });
  if (validatedBody.data.id_club) {
    const [currentRows] = await db().query<any[]>('SELECT a.id_club, a.periodo_id, p.estado FROM alumnos a JOIN periodos p ON p.id = a.periodo_id WHERE a.id = ? LIMIT 1', [id]);
    const actual = currentRows[0];
    if (actual && Number(actual.id_club) !== Number(validatedBody.data.id_club)) {
      if (String(actual.estado) !== 'ACTIVO') throw createError({ statusCode: 409, statusMessage: 'Solo se puede cambiar de club dentro del periodo activo' });
      const [clubs] = await db().query<any[]>('SELECT id, cupo_limite, COALESCE(activo, TRUE) AS activo, (SELECT COUNT(*) FROM alumnos a WHERE a.id_club = c.id AND a.periodo_id = ?) AS cupo_ocupado FROM clubs c WHERE c.id = ? LIMIT 1', [actual.periodo_id, validatedBody.data.id_club]);
      const club = clubs[0];
      if (!club) throw createError({ statusCode: 404, statusMessage: 'Club no encontrado' });
      if (!club.activo) throw createError({ statusCode: 409, statusMessage: 'El club seleccionado ya no está disponible' });
      if (Number(club.cupo_ocupado || 0) >= Number(club.cupo_limite || 0)) throw createError({ statusCode: 409, statusMessage: 'El club seleccionado ya no tiene cupo disponible' });
    }
  }
  const fields: string[] = [];
  const values: Array<string | number> = [];
  for (const [key, raw] of Object.entries(validatedBody.data)) {
    let value = raw as string | number;
    if (['nombre', 'apellidoP', 'apellidoM'].includes(key)) {
      value = titleCase(String(raw));
      if (!textPattern.test(String(value))) throw createError({
        statusCode: 422,
        statusMessage: `${key} inválido`
      });
    }
    fields.push(`${key} = ?`);
    values.push(value);
  }
  const monitorFilter = currentUser.rol === 'MONITOR' ? ' AND id_club = ?' : '';
  const params = currentUser.rol === 'MONITOR' ? [...values, id, Number(currentUser.club_asignado)] : [...values, id];
  const [result] = await db().execute(`UPDATE alumnos SET ${fields.join(', ')} WHERE id = ?${monitorFilter}`, params);
  if (!(result as {
    affectedRows: number;
  }).affectedRows) throw createError({
    statusCode: 404,
    statusMessage: 'Alumno no encontrado'
  });
  await audit(currentUser.id, 'ALUMNO_ACTUALIZADO', `Alumno ${id}`);
  return {
    status: 'success'
  };
});
