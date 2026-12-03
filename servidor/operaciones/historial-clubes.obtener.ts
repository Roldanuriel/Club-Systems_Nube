import { requireUser } from '../utilidades/autenticacion';
import { obtenerAcreditacion } from '../utilidades/acreditacion';

export default defineEventHandler(async event => {
  await requireUser(event, ['SUPERADMIN', 'ADMIN']);
  const alumnos = await obtenerAcreditacion();
  return { status: 'success', data: alumnos };
});
