const {BrowserWindow,ipcMain,safeStorage}=require('electron');
const {join}=require('node:path');
const db=require('./database-config.cjs');
async function ensureDatabase(app){
 const folder=app.getPath('userData');let current;let reason='';
 try{current=db.read(folder,safeStorage);}catch{reason='Vuelve a escribir la contraseña para configurar este equipo.';}
 current=current||{port:Number(process.env.PG_PORT||5432),user:process.env.PG_USER||'postgres',database:process.env.PG_DATABASE||'club_systems',password:process.env.PG_PASSWORD||''};
 if(!reason)try{await db.check(current);db.apply(current);return true;}catch(e){reason=db.message(e);}
 return new Promise(resolve=>{
 let busy=false,done=false;
 const win=new BrowserWindow({width:650,height:720,minWidth:420,minHeight:500,autoHideMenuBar:true,icon:join(__dirname,'assets','club-systems.ico'),webPreferences:{preload:join(__dirname,'database-preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
 const valid=e=>e.sender===win.webContents&&e.senderFrame===win.webContents.mainFrame;
 ipcMain.handle('database-setup:detect',async e=>{if(!valid(e))throw Error('Solicitud no permitida');return {ports:await db.detect(current.port),user:current.user,database:current.database,port:current.port,reason};});
 ipcMain.handle('database-setup:save',async(e,input)=>{if(!valid(e))throw Error('Solicitud no permitida');if(done)return {ok:true};if(busy)return {ok:false,message:'Espera a que termine la comprobación.'};busy=true;try{const config=db.normalize(input);await db.check(config);if(win.isDestroyed())return {ok:false};db.save(folder,config,safeStorage);db.apply(config);done=true;setTimeout(()=>{if(!win.isDestroyed())win.close();},800);return {ok:true};}catch(error){return {ok:false,message:error.code?db.message(error):error.message};}finally{busy=false;}});
 const cancel=e=>{if(valid(e)&&!busy)win.close();};ipcMain.on('database-setup:cancel',cancel);
 win.on('close',e=>{if(busy)e.preventDefault();});
 win.on('closed',()=>{ipcMain.removeHandler('database-setup:detect');ipcMain.removeHandler('database-setup:save');ipcMain.removeListener('database-setup:cancel',cancel);resolve(done);});
 win.loadFile(join(__dirname,'database-setup.html'));
 });
}
module.exports={ensureDatabase};
