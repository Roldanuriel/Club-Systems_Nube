import { z } from 'zod';
import type { DatabaseRow } from '../tipos/base-de-datos';
import { requireUser } from '../utilidades/autenticacion';
import { transaction, db } from '../utilidades/conexion';
import { audit } from '../utilidades/auditoria';

const requestSchema = z.object({
  fechas: z.array(z.union([z.iso.date(), z.string()])).min(1).max(400),
  club_ids: z.array(z.coerce.number().int().positive()).min(1).max(200),
  dias: z.array(z.string().trim().min(1)).min(1).max(7).optional(),
  periodo_id: z.coerce.number().int().positive().optional()
});

async function obtenerPeriodo(id?: number) {
  if (!id) {
    const [periodos] = await db().query<DatabaseRow[]>(
      "SELECT id, DATE_FORMAT(fecha_inicio, '%Y-%m-%d') fecha_inicio, DATE_FORMAT(fecha_fin, '%Y-%m-%d') fecha_fin FROM periodos WHERE estado = 'ACTIVO' LIMIT 1"
    );
    return periodos[0] || null;
  }
  const [periodos] = await db().query<DatabaseRow[]>(
    "SELECT id, DATE_FORMAT(fecha_inicio, '%Y-%m-%d') fecha_inicio, DATE_FORMAT(fecha_fin, '%Y-%m-%d') fecha_fin FROM periodos WHERE id = ? LIMIT 1",
    [id]
  );
  return periodos[0] || null;
}

export default defineEventHandler(async event => {
  const metodo = getMethod(event).toUpperCase();

  if (metodo === 'GET') {
    const currentUser = await requireUser(event);
    const periodo = await obtenerPeriodo();
    if (!periodo) return { status: 'success', message: 'No hay periodo activo.', data: { fechas: [] } };
    const [filas] = await db().query<DatabaseRow[]>(
      "SELECT DATE_FORMAT(fecha, '%Y-%m-%d') fecha FROM fechas_club WHERE periodo_id = ? ORDER BY fecha",
      [periodo.id]
    );
    await audit(currentUser.id, 'CALENDARIO_CLUBES_CONSULTADO', `GET diagnóstico, ${filas.length} fechas`);
    return {
      status: 'success',
      message: 'Este endpoint genera fechas con POST; la consulta GET es solo informativa.',
      data: { periodo_id: periodo.id, fechas: filas.map(f => f.fecha) }
    };
  }

  if (metodo !== 'POST') throw createError({ statusCode: 405, statusMessage: 'Método no permitido' });

  const currentUser = await requireUser(event, ['SUPERADMIN']);
  const validado = requestSchema.safeParse(await readBody(event));
  if (!validado.success) throw createError({ statusCode: 422, statusMessage: 'Datos del calendario inválidos' });

  const periodo = await obtenerPeriodo(validado.data.periodo_id);
  if (!periodo) throw createError({ statusCode: 404, statusMessage: 'No se encontró el periodo escolar' });
  const inicio = String(periodo.fecha_inicio).slice(0, 10);
  const fin = String(periodo.fecha_fin).slice(0, 10);

  const fechas = [...new Set(validado.data.fechas.map(fecha => String(fecha).slice(0, 10)))].sort();
  if (fechas.some(fecha => !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < inicio || fecha > fin)) throw createError({
    statusCode: 422,
    statusMessage: 'Las fechas deben estar dentro del periodo escolar'
  });

  const clubIds = [...new Set(validado.data.club_ids)];
  const marcadoresFechas = fechas.map(() => '?').join(', ');

  let nuevas = 0;
  let quitadas = 0;
  await transaction(async connection => {
    for (const clubId of clubIds) {
      // Quita solo fechas sin asistencia que ya no estén en la lista canónica.
      const [borradas] = await connection.execute(
        `DELETE FROM fechas_club
          WHERE periodo_id = ? AND club_id = ?
            AND fecha NOT IN (${marcadoresFechas})
            AND NOT EXISTS (
              SELECT 1 FROM asistencias asi
              JOIN alumnos a ON a.id = asi.id_alumno
              WHERE asi.fecha = fechas_club.fecha
                AND a.id_club = fechas_club.club_id
                AND a.periodo_id = fechas_club.periodo_id
            )`,
        [periodo.id, clubId, ...fechas]
      );
      quitadas += (borradas as { affectedRows: number }).affectedRows || 0;

      for (const fecha of fechas) {
        const [resultado] = await connection.execute(
          'INSERT INTO fechas_club (periodo_id, club_id, fecha, creado_por) VALUES (?, ?, ?, ?) ON CONFLICT (periodo_id, club_id, fecha) DO NOTHING',
          [periodo.id, clubId, fecha, currentUser.id]
        );
        nuevas += (resultado as { affectedRows: number }).affectedRows || 0;
      }
    }
  });

  await audit(currentUser.id, 'CALENDARIO_CLUBES_GENERADO', `${fechas.length} fechas, ${clubIds.length} clubes, ${nuevas} nuevas, ${quitadas} quitadas`);
  return {
    status: 'success',
    message: `Fechas generadas: ${nuevas} nuevas, ${quitadas} quitadas`,
    data: { fechas: fechas.length, clubes: clubIds.length, nuevas, quitadas }
  };
});
