import type { DatabaseRow } from '../../tipos/base-de-datos';
import { requireUser } from '../../utilidades/autenticacion';
import { db } from '../../utilidades/conexion';
export default defineEventHandler(async event => {
  await requireUser(event);
  const query = getQuery(event);
  const includeInactive = String(query.incluir_inactivos || '') === '1';
  const [databaseRows] = await db().query<DatabaseRow[]>(`SELECT c.id, c.nombre, c.tipo, c.descripcion, c.cupo_limite,
            COALESCE(c.extemporaneo, FALSE) AS extemporaneo,
            COALESCE(c.activo, TRUE) AS activo,
            (SELECT COUNT(*) FROM alumnos a JOIN periodos p ON p.id = a.periodo_id
              WHERE a.id_club = c.id AND p.estado = 'ACTIVO') AS cupo_ocupado,
            c.id_responsable, c.creado_en
       FROM clubs c ${includeInactive ? '' : 'WHERE COALESCE(c.activo, TRUE) = TRUE'} ORDER BY COALESCE(c.activo, TRUE) DESC, c.extemporaneo ASC, c.id DESC`);
  return {
    data: databaseRows
  };
});
