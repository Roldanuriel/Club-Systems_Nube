const {Client}=require('pg');
const fs=require('node:fs');
const path=require('node:path');
function normalize(input){
 const port=Number(input.port),user=String(input.user||'').trim(),database=String(input.database||'').trim();
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Escribe un puerto válido.');
 if(!user||user.length>80||!database||database.length>80)throw Error('Completa el usuario de PostgreSQL y el nombre de la base.');
 if(typeof input.password!=='string'||input.password.length>1000)throw Error('Escribe la contraseña de PostgreSQL.');
 return {host:'127.0.0.1',port,user,database,password:input.password};
}
function message(error){
 if(error.code==='28P01'||error.code==='28000')return 'El usuario o la contraseña de PostgreSQL no son correctos. No uses la contraseña de Super001.';
 if(error.code==='3D000')return 'La base indicada no existe. Restaura primero el respaldo en pgAdmin o revisa el nombre de la base.';
 if(error.code==='ECONNREFUSED'||error.code==='ETIMEDOUT'||/timeout|terminated/i.test(error.message||''))return 'PostgreSQL no responde. Comprueba que esté iniciado y revisa el puerto en Opciones de conexión.';
 if(error.code==='42501')return 'El usuario de PostgreSQL no tiene permiso para consultar la base.';
 if(error.code==='SCHEMA')return 'La base no contiene las tablas de Club Systems. Restaura el respaldo inicial en pgAdmin.';
 return 'No se pudo comprobar la conexión. Revisa el usuario, la contraseña y la base seleccionada.';
}
async function check(config){const client=new Client({...normalize(config),connectionTimeoutMillis:3500,query_timeout:4000});try{await client.connect();const r=await client.query("SELECT to_regclass('public.usuarios') usuarios, to_regclass('public.roles') roles");if(!r.rows[0].usuarios||!r.rows[0].roles)throw Object.assign(Error('Falta esquema'),{code:'SCHEMA'});await client.query('SELECT id FROM public.usuarios LIMIT 1');}finally{await client.end().catch(()=>{});}}
async function detect(preferred){
 const ports=new Set([Number(preferred)||5432,5432,5433,5434,5435]);
 for(const root of [process.env.ProgramFiles,process.env['ProgramFiles(x86)']].filter(Boolean))try{const base=path.join(root,'PostgreSQL');for(const version of fs.readdirSync(base)){try{const conf=fs.readFileSync(path.join(base,version,'data','postgresql.conf'),'utf8'),m=conf.match(/^\s*port\s*=\s*(\d+)/m);if(m)ports.add(Number(m[1]));}catch{}}}catch{}
 const found=await Promise.all([...ports].filter(p=>p>0&&p<=65535).map(async port=>{const c=new Client({host:'127.0.0.1',port,user:'postgres',database:'postgres',password:'',connectionTimeoutMillis:900});try{await c.connect();return port;}catch(e){return ['28P01','28000','3D000'].includes(e.code)?port:null;}finally{await c.end().catch(()=>{});}}));return found.filter(Boolean);
}
function save(folder,config,secure){if(!secure.isEncryptionAvailable())throw Error('Windows no pudo proteger la contraseña. Vuelve a iniciar sesión en Windows e inténtalo de nuevo.');const c=normalize(config);fs.mkdirSync(folder,{recursive:true});const file=path.join(folder,'database.json'),temp=file+'.tmp';fs.writeFileSync(temp,JSON.stringify({host:c.host,port:c.port,user:c.user,database:c.database,passwordEncrypted:secure.encryptString(c.password).toString('base64')},null,2),{mode:0o600});fs.renameSync(temp,file);}
function read(folder,secure){const file=path.join(folder,'database.json');if(!fs.existsSync(file))return null;const c=JSON.parse(fs.readFileSync(file,'utf8'));return normalize({...c,password:secure.decryptString(Buffer.from(c.passwordEncrypted,'base64'))});}
function apply(c){for(const [key,value]of Object.entries({PG_HOST:'127.0.0.1',PG_PORT:c.port,PG_USER:c.user,PG_DATABASE:c.database,PG_PASSWORD:c.password}))process.env[key]=String(value);}
module.exports={normalize,message,check,detect,save,read,apply};
