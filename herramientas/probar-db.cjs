const { Client } = require('pg');
(async () => {
  const config = {
    host: process.env.PG_HOST || '127.0.0.1',
    port: Number(process.env.PG_PORT || 5432),
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD == null ? undefined : String(process.env.PG_PASSWORD),
    database: process.env.PG_DATABASE || 'SIAE',
    connectionTimeoutMillis: 4000,
  };
  const client = new Client(config);
  try {
    await client.connect();
    const r = await client.query("SELECT to_regclass('public.usuarios') usuarios, to_regclass('public.roles') roles");
    const row = r.rows[0] || {};
    if (!row.usuarios || !row.roles) {
      console.error('La base existe pero no contiene las tablas de SIAE (usuarios/roles). Restaura el respaldo correcto.');
      process.exit(2);
    }
    await client.query('SELECT 1');
    console.log('OK');
    process.exit(0);
  } catch (e) {
    const code = e && e.code ? e.code : '';
    const msg = e && e.message ? e.message : String(e);
    if (code === '28P01' || code === '28000') console.error('Usuario o contraseña de PostgreSQL incorrectos.');
    else if (code === '3D000') console.error('La base de datos no existe. Crea/restaura la base "' + config.database + '".');
    else if (code === 'ECONNREFUSED' || code === 'ETIMEDOUT' || /timeout|ECONNREFUSED/i.test(msg)) console.error('PostgreSQL no responde en ' + config.host + ':' + config.port + '. Verifica que el servicio esté activo.');
    else if (/password must be a string|SASL/i.test(msg)) console.error('La contraseña no llegó como texto válido.');
    else console.error('No se pudo conectar a PostgreSQL: ' + msg);
    process.exit(1);
  } finally {
    try { await client.end(); } catch {}
  }
})();