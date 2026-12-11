import { db } from '../utilidades/conexion';

function dbDetail(error: unknown) {
  const err = error as Record<string, unknown> | undefined;
  const code = typeof err?.code === 'string' ? err.code : undefined;
  const message = error instanceof Error ? error.message : String(error);
  if (code === '28P01' || code === '28000') return { code, reason: 'Credenciales de PostgreSQL incorrectas.' };
  if (code === '3D000') return { code, reason: 'La base de datos configurada no existe.' };
  if (code === 'ECONNREFUSED' || code === 'ETIMEDOUT' || /timeout|terminated|ECONNREFUSED/i.test(message))
    return { code, reason: 'PostgreSQL no responde en el host/puerto configurado.' };
  if (/password must be a string|SASL/i.test(message))
    return { code, reason: 'La contraseña de PostgreSQL no llegó como texto válido a la API. Revisa la configuración guardada o el archivo .env.' };
  return { code, reason: 'Error interno al consultar PostgreSQL.' };
}

export default defineEventHandler(async () => {
  try {
    await db().query('SELECT 1');
    return {
      status: 'success',
      service: 'SIRCE Nitro',
      database: 'connected'
    };
  } catch (error) {
    const detail = dbDetail(error);
    console.error('[health] database check failed', detail, error instanceof Error ? error.message : error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Error de conexión con PostgreSQL',
      data: {
        status: 'error',
        service: 'SIRCE Nitro',
        database: 'disconnected',
        ...detail
      }
    });
  }
});
