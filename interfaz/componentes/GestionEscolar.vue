<template>
<section class="school-panel">
 <div class="asistente-page-header">
  <div>
   <h3>{{ titulo }}</h3>
   <p class="text-muted">{{ descripcion }}</p>
  </div>
  <button type="button" class="btn btn-primary" @click="abrir">{{ botonNuevo }}</button>
 </div>

 <p v-if="mensaje" class="alert alert-info" role="status">{{ mensaje }}</p>
 <input v-if="modo==='adeudos'" v-model="busqueda" class="form-control mb-3" placeholder="Buscar alumno o número de control" aria-label="Buscar alumno">

 <template v-if="modo==='adeudos'">
  <table class="table"><thead><tr><th>Alumno / control</th><th>Club</th><th>Motivo</th><th>Acciones</th></tr></thead><tbody>
  <tr v-for="a in reprobados" :key="'r'+a.id"><td>{{ nombre(a) }} · {{ a.numeroControl }}</td><td>{{ a.club }}</td><td>{{ a.motivo || 'Periodo reprobado' }}</td><td><button class="btn btn-outline-primary" :disabled="ocupado" @click="autorizar(a)">Autorizar inscripción</button></td></tr>
  <tr v-for="d in materialesVisibles" :key="'m'+d.id"><td>{{ nombre(alumno(d.alumno_id)) }} · {{ alumno(d.alumno_id).numeroControl }}</td><td>{{ alumno(d.alumno_id).club }}</td><td>{{ d.descripcion }}</td><td><button class="btn btn-outline-success" :disabled="ocupado" @click="accion({accion:'resolver',id:d.id})">Marcar devuelto</button> <button class="btn btn-outline-primary" :disabled="ocupado" @click="autorizar(alumno(d.alumno_id))">Autorizar inscripción</button></td></tr>
  </tbody></table>
 </template>
 <table v-else class="table"><thead><tr><th>Alumno</th><th>Control / club / periodo</th><th>{{ modo==='pagos' ? 'Folio / monto' : 'Solicitud' }}</th><th>Estado</th></tr></thead><tbody>
  <tr v-for="r in registros" :key="r.id"><td>{{ nombre(alumno(r.alumno_id)) }}</td><td>{{ alumno(r.alumno_id).numeroControl }} · {{ alumno(r.alumno_id).club }} · {{ alumno(r.alumno_id).periodo }}</td><td>{{ r.folio || r.motivo }} <span v-if="r.monto != null">· $ {{ r.monto }}</span></td><td><span v-if="modo==='pagos'">Verificado</span><button v-else-if="r.folio" :disabled="ocupado" class="btn btn-primary" @click="emitir(r)">Imprimir reposición</button><span v-else>Pendiente de folio de pago</span></td></tr>
  </tbody></table>

 <div class="modal fade asistente-register-modal" :id="modalId" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered modal-xl">
   <AsistenteRegistro
    class="modal-content"
    :titulo="titulo"
    :subtitulo="subtitulo"
    :pasos="pasos"
    :paso="paso"
    :error="formError"
    :confirmar-texto="confirmarTexto"
    :confirmar-deshabilitado="ocupado"
    @back="retroceder"
    @next="avanzar"
    @confirm="confirmarRegistro"
    @cancel="cancelar"
    @clear-error="formError=''"
   >
    <div v-if="paso===1" class="asistente-centered-content">
     <div class="asistente-section-header centered">
      <h3 class="asistente-section-title">Selecciona al alumno</h3>
      <span class="asistente-section-badge">Paso 1 de 3</span>
     </div>

     <div class="student-picker asistente-picker" @focusout="cerrarSugerencias">
      <label class="asistente-field-label" :for="'buscar-estudiante-'+modo">Alumno y periodo</label>
      <input
       :id="'buscar-estudiante-'+modo"
       v-model="consulta"
       class="asistente-field-input"
       autocomplete="off"
       placeholder="Escribe un nombre o número de control"
       role="combobox"
       aria-autocomplete="list"
       aria-controls="sugerencias-alumnos"
       :aria-expanded="sugerenciasAbiertas"
       :aria-activedescendant="indiceSugerencia>=0 ? 'sugerencia-'+indiceSugerencia : undefined"
       @input="editarBusqueda"
       @focus="sugerenciasAbiertas=true"
       @keydown.down.prevent="moverSugerencia(1)"
       @keydown.up.prevent="moverSugerencia(-1)"
       @keydown.enter.prevent="elegirActiva"
       @keydown.esc="sugerenciasAbiertas=false"
      >
      <ul v-if="sugerenciasAbiertas && consulta.trim()" id="sugerencias-alumnos" class="student-suggestions" role="listbox">
       <li v-for="(a,i) in sugerencias" :id="'sugerencia-'+i" :key="a.id" role="option" :aria-selected="indiceSugerencia===i" @mousedown.prevent="seleccionarAlumno(a)">
        <strong>{{ nombre(a) }}</strong>
        <small>{{ a.numeroControl }} · {{ a.club || 'Sin club' }} · {{ a.periodo }}</small>
       </li>
       <li v-if="!sugerencias.length" role="presentation">No hay coincidencias.</li>
      </ul>
     </div>

     <div v-if="form.alumno_id" class="asistente-info-banner seleccion-confirmada">
      <span aria-hidden="true">✓</span>
      <p><strong>{{ nombre(alumno(form.alumno_id)) }}</strong><br>{{ alumno(form.alumno_id).numeroControl }} · {{ alumno(form.alumno_id).club || 'Sin club' }} · {{ alumno(form.alumno_id).periodo || 'Sin periodo' }}</p>
     </div>
     <p v-else class="asistente-step-hint">Escribe un nombre o número de control y elige una sugerencia para confirmar al estudiante.</p>
    </div>

    <div v-else-if="paso===2" class="asistente-centered-content">
     <div class="asistente-section-header centered">
      <h3 class="asistente-section-title">{{ datosTitulo }}</h3>
      <span class="asistente-section-badge">Paso 2 de 3</span>
     </div>

     <div class="asistente-form-grid">
      <template v-if="modo==='pagos'">
       <div class="asistente-form-field">
        <label class="asistente-field-label" for="pago-folio">Folio del comprobante <span class="asistente-required">*</span></label>
        <input id="pago-folio" v-model.trim="form.folio" class="asistente-field-input" maxlength="100" placeholder="Ej: PAG-2026-001">
        <small class="asistente-field-hint">Escribe el folio exacto que aparece en el comprobante.</small>
       </div>
       <div class="asistente-form-field">
        <label class="asistente-field-label" for="pago-monto">Monto pagado <span class="asistente-required">*</span></label>
        <input id="pago-monto" v-model.number="form.monto" class="asistente-field-input" type="number" min="0" step="0.01" placeholder="Ej: 250.00">
        <small class="asistente-field-hint">Monto en pesos. Usa punto para los decimales.</small>
       </div>
       <div class="asistente-form-field asistente-field-full">
        <label class="asistente-field-label" for="pago-solicitud">Solicitud de reposición</label>
        <select id="pago-solicitud" v-model.number="form.solicitud_id" class="asistente-field-input">
         <option :value="null">Pago sin solicitud de reposición</option>
         <option v-for="s in solicitudesAlumno" :key="s.id" :value="s.id">Solicitud {{ s.id }} · {{ s.motivo }}</option>
        </select>
        <small class="asistente-field-hint">Opcional. Solo aparecen las solicitudes pendientes de este alumno.</small>
       </div>
       <div class="asistente-form-field asistente-field-full">
        <label class="asistente-verificacion">
         <input v-model="form.verificado" type="checkbox">
         <span>Verifiqué el nombre o número de control y el folio del comprobante.</span>
        </label>
       </div>
      </template>

      <div v-else-if="modo==='solicitudes'" class="asistente-form-field asistente-field-full">
       <label class="asistente-field-label" for="solicitud-motivo">Motivo de reposición <span class="asistente-required">*</span></label>
       <input id="solicitud-motivo" v-model.trim="form.motivo" class="asistente-field-input" minlength="3" placeholder="Ej: Constancia extraviada">
       <small class="asistente-field-hint">Describe brevemente por qué se necesita la reposición.</small>
      </div>

      <div v-else class="asistente-form-field asistente-field-full">
       <label class="asistente-field-label" for="adeudo-descripcion">Material que debe devolver <span class="asistente-required">*</span></label>
       <input id="adeudo-descripcion" v-model.trim="form.descripcion" class="asistente-field-input" minlength="3" placeholder="Ej: Libro de texto de matemáticas">
       <small class="asistente-field-hint">Registra el material pendiente de entrega del alumno seleccionado.</small>
      </div>
     </div>
    </div>

    <div v-else class="asistente-summary-center">
     <div class="asistente-summary-icon">
      <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2">
       <rect x="4" y="4" width="48" height="48" rx="12" ry="12"/>
       <path d="M20 28L24 32L36 20" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
     </div>
     <h3 class="asistente-summary-title">Confirmar registro</h3>
     <p class="asistente-summary-subtitle">Revisa los datos antes de continuar</p>

     <div class="asistente-summary-cards">
      <div class="asistente-summary-card">
       <span class="asistente-summary-label">Alumno</span>
       <span class="asistente-summary-value">{{ nombre(alumno(form.alumno_id)) || '—' }}</span>
      </div>
      <div class="asistente-summary-card">
       <span class="asistente-summary-label">Control / periodo</span>
       <span class="asistente-summary-value">{{ alumno(form.alumno_id).numeroControl || '—' }} · {{ alumno(form.alumno_id).periodo || 'Sin periodo' }}</span>
      </div>
      <div v-if="modo==='pagos'" class="asistente-summary-card">
       <span class="asistente-summary-label">Folio y monto</span>
       <span class="asistente-summary-value asistente-code-style">{{ form.folio || '—' }} · ${{ Number(form.monto||0).toFixed(2) }}</span>
      </div>
      <div v-if="modo==='pagos' && form.solicitud_id" class="asistente-summary-card">
       <span class="asistente-summary-label">Solicitud vinculada</span>
       <span class="asistente-summary-value">Solicitud {{ form.solicitud_id }}</span>
      </div>
      <div v-if="modo==='solicitudes'" class="asistente-summary-card">
       <span class="asistente-summary-label">Motivo</span>
       <span class="asistente-summary-value">{{ form.motivo || '—' }}</span>
      </div>
      <div v-if="modo==='adeudos'" class="asistente-summary-card">
       <span class="asistente-summary-label">Material pendiente</span>
       <span class="asistente-summary-value">{{ form.descripcion || '—' }}</span>
      </div>
     </div>

     <div class="asistente-summary-footer">
      <p>Al confirmar, se registrará la información mostrada y aparecerá en el listado.</p>
     </div>
    </div>
   </AsistenteRegistro>
  </div>
 </div>

 <Constancias v-if="modo==='solicitudes'" ref="generador" generator-only />
</section>
</template>
<script>
import api from '../servicios/cliente-http';
import Constancias from './Constancias.vue';
import AsistenteRegistro from './AsistenteRegistro.vue';
import { nombreCompleto } from '../servicios/nombres';
export default {
 components:{Constancias,AsistenteRegistro},
 props:{modo:String},
 data:()=>({
  datos:{alumnos:[],pagos:[],solicitudes:[],materiales:[]},
  busqueda:'',consulta:'',sugerenciasAbiertas:false,indiceSugerencia:-1,
  mensaje:'',ocupado:false,formError:'',paso:1,
  pasos:['Alumno','Datos','Confirmar'],
  form:{alumno_id:0,folio:'',monto:0,solicitud_id:null,verificado:false,motivo:'',descripcion:''}
 }),
 computed:{
  modalId(){return 'modalGestion-'+this.modo;},
  titulo(){return {pagos:'Registro de pagos',adeudos:'Adeudos',solicitudes:'Solicitudes de constancias'}[this.modo];},
  descripcion(){
   return {
    pagos:'Registra pagos verificados y vinculalos a una solicitud cuando corresponda.',
    adeudos:'Consulta los adeudos y registra el material pendiente de devolución.',
    solicitudes:'Solicita la reposición de una constancia y posteriormente imprime el comprobante.'
   }[this.modo];
  },
  subtitulo(){
   return {
    pagos:'Registro de pago verificado',
    adeudos:'Registro de material pendiente',
    solicitudes:'Solicitud de reposición de constancia'
   }[this.modo];
  },
  botonNuevo(){
   return {pagos:'Nuevo pago',adeudos:'Nuevo adeudo',solicitudes:'Nueva solicitud'}[this.modo];
  },
  datosTitulo(){
   return {pagos:'Datos del pago',adeudos:'Material pendiente',solicitudes:'Detalles de la solicitud'}[this.modo];
  },
  confirmarTexto(){
   return {pagos:'Registrar pago',adeudos:'Registrar adeudo',solicitudes:'Solicitar reposición'}[this.modo];
  },
  sugerencias(){const t=this.normalizar(this.consulta);return t ? this.datos.alumnos.filter(a=>this.normalizar(this.nombre(a)+' '+a.numeroControl).includes(t)).slice(0,12) : [];},
  filtrados(){const t=this.busqueda.toLowerCase();return this.datos.alumnos.filter(a=>(this.nombre(a)+' '+a.numeroControl).toLowerCase().includes(t));},
  solicitudesAlumno(){return this.datos.solicitudes.filter(s=>Number(s.alumno_id)===Number(this.form.alumno_id)&&!s.folio);},
  registros(){return this.datos[this.modo==='pagos'?'pagos':'solicitudes'].filter(r=>this.filtrados.some(a=>Number(a.id)===Number(r.alumno_id)));},
  reprobados(){return this.filtrados.filter(a=>a.bloqueado || (a.evaluacion_id && Number(a.nivel_desempeno)<1) || a.estado_periodo==='REPROBADO');},
  materialesVisibles(){return this.datos.materiales.filter(d=>!d.resuelto && this.filtrados.some(a=>Number(a.id)===Number(d.alumno_id)));}
 },
 mounted(){this.cargar();},
 methods:{
  normalizar(t){return String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();},
  editarBusqueda(){this.form.alumno_id=0;this.form.solicitud_id=null;this.form.verificado=false;this.indiceSugerencia=-1;this.sugerenciasAbiertas=true;},
  seleccionarAlumno(a){this.form.alumno_id=Number(a.id);this.consulta=this.nombre(a);this.form.solicitud_id=null;this.form.verificado=false;this.sugerenciasAbiertas=false;this.indiceSugerencia=-1;},
  moverSugerencia(d){this.sugerenciasAbiertas=true;this.indiceSugerencia=Math.max(0,Math.min(this.sugerencias.length-1,this.indiceSugerencia+d));},
  elegirActiva(){const a=this.sugerencias[this.indiceSugerencia];if(a)this.seleccionarAlumno(a);},
  cerrarSugerencias(e){if(!e.currentTarget.contains(e.relatedTarget))this.sugerenciasAbiertas=false;},
  nombre(a){return nombreCompleto(a);},
  alumno(id){return this.datos.alumnos.find(a=>Number(a.id)===Number(id))||{};},
  abrir(){
   this.formError='';this.paso=1;this.consulta='';this.sugerenciasAbiertas=false;this.indiceSugerencia=-1;
   this.form={alumno_id:0,folio:'',monto:0,solicitud_id:null,verificado:false,motivo:'',descripcion:''};
   new bootstrap.Modal(document.getElementById(this.modalId)).show();
  },
  cancelar(){
   this.formError='';
   if(document.activeElement)document.activeElement.blur();
   const instancia=bootstrap.Modal.getInstance(document.getElementById(this.modalId));
   if(instancia)instancia.hide();
  },
  retroceder(){if(this.paso>1){this.formError='';this.paso--;}},
  validarPaso(paso){
   if(paso===1)return this.form.alumno_id ? '' : 'Selecciona un alumno de la lista de sugerencias.';
   if(this.modo==='pagos'){
    if(!String(this.form.folio||'').trim())return 'El folio del comprobante es obligatorio.';
    if(!Number.isFinite(Number(this.form.monto))||Number(this.form.monto)<0)return 'Indica un monto válido.';
    if(!this.form.verificado)return 'Debes verificar el nombre o número de control y el folio.';
   }else if(this.modo==='solicitudes'){
    if(String(this.form.motivo||'').trim().length<3)return 'El motivo debe tener al menos 3 caracteres.';
   }else{
    if(String(this.form.descripcion||'').trim().length<3)return 'Indica el material que debe devolver.';
   }
   return '';
  },
  avanzar(){
   const error=this.validarPaso(this.paso);
   if(error){this.formError=error;return;}
   this.formError='';
   if(this.paso<3)this.paso++;
  },
  payload(){
   if(this.modo==='pagos')return {accion:'pago',alumno_id:this.form.alumno_id,folio:String(this.form.folio).trim(),monto:Number(this.form.monto),solicitud_id:this.form.solicitud_id,verificado:Boolean(this.form.verificado)};
   if(this.modo==='solicitudes')return {accion:'solicitar',alumno_id:this.form.alumno_id,motivo:String(this.form.motivo).trim()};
   return {accion:'material',alumno_id:this.form.alumno_id,descripcion:String(this.form.descripcion).trim()};
  },
  async confirmarRegistro(){
   if(this.ocupado)return;
   this.ocupado=true;this.formError='';
   try{
    await api.post('/gestion-escolar',this.payload());
    this.mensaje='Registro guardado.';
    await this.cargar();
    this.cancelar();
   }catch(e){
    this.formError=e.response?.data?.statusMessage || e.message || 'No se pudo guardar el registro.';
   }finally{this.ocupado=false;}
  },
  async cargar(){try{this.datos=(await api.get('/gestion-escolar')).data.data;}catch(e){this.mensaje=e.response?.data?.statusMessage || e.message;}},
  async accion(body){if(this.ocupado)return;this.ocupado=true;try{await api.post('/gestion-escolar',body);this.mensaje='Registro guardado.';await this.cargar();}catch(e){this.mensaje=e.response?.data?.statusMessage || e.message;}finally{this.ocupado=false;}},
  autorizar(a){const motivo=prompt('Motivo para autorizar la inscripción de '+this.nombre(a)+'. El adeudo seguirá registrado:');if(motivo)this.accion({accion:'autorizar',alumno_id:Number(a.id),motivo});},
  async emitir(r){this.ocupado=true;try{const {data}=await api.post('/gestion-escolar',{accion:'emitir',id:Number(r.id)});await this.$refs.generador.generarReposicionHistorica(data.data);}catch(e){this.mensaje=e.response?.data?.statusMessage || e.message;}finally{this.ocupado=false;}}
 }
};
</script>
<style scoped>
.school-panel{background:rgba(255,255,255,.8);border-radius:24px;padding:24px;overflow:auto}
.asistente-page-header{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.asistente-page-header h3{margin:0}
.asistente-page-header p{margin:4px 0 0;font-size:.85rem}
.card{border:1px solid #dbe6fb;border-radius:18px}
label{display:block}
.table{min-width:680px}
.asistente-picker{position:relative;margin-bottom:0}
.asistente-picker .asistente-field-input{margin-top:8px}
.student-suggestions{position:absolute;top:74px;left:0;right:0;z-index:20;max-height:280px;overflow:auto;list-style:none;padding:6px;background:#fff;border:1px solid #cbdcf7;border-radius:18px;box-shadow:0 16px 38px #203b7026}
.student-suggestions li{padding:12px;border-radius:12px;cursor:pointer;color:#19345d}
.student-suggestions li:hover,.student-suggestions li[aria-selected=true]{background:#e8f0ff}
.student-suggestions small{display:block;color:#60789c;margin-top:4px}
.seleccion-confirmada{margin-top:1.25rem}
.seleccion-confirmada p{margin:0;line-height:1.5}
.asistente-verificacion{display:flex;align-items:flex-start;gap:.625rem;font-size:.8125rem;color:#475569;cursor:pointer}
.asistente-verificacion input{margin-top:.15rem;width:16px;height:16px;accent-color:var(--brand,#245cdb)}
</style>
