<template>
<section class="clubs-overview">
 <h3 class="page-title">Clubes</h3>
 <div class="clubs-toolbar">
  <label class="clubs-search" for="buscar-club">
   <i class="bi bi-search" aria-hidden="true"></i>
   <input id="buscar-club" v-model="busqueda" type="search" placeholder="Buscar club por nombre o descripción" spellcheck="true" lang="es-MX" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other">
   <button v-if="busqueda" type="button" class="clubs-search-clear" aria-label="Limpiar búsqueda" @click="busqueda=''">×</button>
  </label>
  <button v-if="canManage" class="btn btn-primary" @click="$refs.gestor.openModal()">Agregar club</button>
 </div>
 <p v-if="mensaje" class="alert alert-info" role="status">{{ mensaje }}</p>
 <div class="period-banner"><strong>{{ periodoActivo?.nombre || 'Sin periodo activo' }}</strong><span v-if="periodoActivo">{{ fecha(periodoActivo.fecha_inicio) }} — {{ fecha(periodoActivo.fecha_fin) }}</span></div>
  <p class="horario-resumen">Horario de los clubes: <strong>{{ horario.dias.length ? horario.dias.join(', ') + ' · ' + horario.inicio + '-' + horario.fin : 'sin configurar' }}</strong>. Configúralo en Configuración → Días y horarios.</p>
 <div class="club-totals"><div><strong>{{ clubs.length }}</strong><span>Clubes</span></div><div><strong>{{ totalAlumnos }}</strong><span>Alumnos inscritos</span></div><div><strong>{{ totalMonitores }}</strong><span>Monitores asignados</span></div></div>
 <p v-if="!clubs.length" class="text-muted text-center">No hay clubes registrados.</p>
 <p v-else-if="!ordenados.length" class="text-muted text-center clubs-empty-search">No hay clubes que coincidan con “{{ busqueda }}”.</p>
 <section v-for="grupo in gruposClubes" :key="grupo.nombre" class="mb-4"><h4 class="mb-3">{{ grupo.nombre }}</h4><div class="club-grid"><article v-for="c in grupo.clubes" :key="c.id" class="club-information">
 <header><span class="category">{{ c.tipo === 'DEPORTIVO' ? 'Deportivo' : 'Cultural' }}</span><h4>{{ c.nombre }}</h4><p>{{ c.descripcion || 'Sin descripción registrada.' }}</p><div v-if="canManage" class="d-flex gap-2 mt-3"><button class="btn btn-sm btn-outline-primary" @click="$refs.gestor.startEdit(c)"><i class="bi bi-pencil-square me-1"></i>Editar</button><button class="btn btn-sm btn-outline-danger" @click="$refs.gestor.confirmDelete(c)"><i class="bi bi-trash me-1"></i>Eliminar</button></div></header>
 <div class="club-people"><div><small>{{ c.monitores?.length>1 ? 'Monitores responsables' : 'Monitor responsable' }}</small><span v-if="!c.monitores?.length">Sin monitor asignado</span><div v-for="m in c.monitores || []" :key="m.id"><strong>{{ nombre(m) }}</strong><span v-if="m.usuario">Usuario: {{ m.usuario }}</span></div></div></div>
  <div class="club-location"><small>Lugar por día</small><div v-for="dia in horario.dias" :key="dia" class="day-place"><strong>{{ dia }} · {{ horario.inicio }}-{{ horario.fin }}</strong><p>{{ lugaresDia[c.id]?.[dia] || ubicaciones[c.id] || 'Sin lugar configurado' }}</p></div><p v-if="!horario.dias.length">Configura los días en Configuración → Días y horarios.</p></div>
 <p class="club-period">Periodo: {{ periodoActivo?.nombre || 'Sin periodo activo' }}</p>
 <div class="occupancy"><span><strong>{{ Number(c.ocupados || 0) }}</strong> alumnos</span><span>Cupo: {{ Number(c.cupo || 0) }}</span></div>
 <label :for="'progreso-club-'+c.id">Ocupación del cupo · {{ porcentaje(c) }}%</label><progress :id="'progreso-club-'+c.id" :value="Math.min(porcentaje(c),100)" max="100"></progress>
 <small>{{ Number(c.ocupados || 0)>Number(c.cupo || 0) ? 'El número de inscritos supera el cupo.' : Math.max(0,Number(c.cupo || 0)-Number(c.ocupados || 0))+' lugares disponibles' }}</small>
 </article></div></section>

<ClubsR ref="gestor" :clubs="clubs" :can-manage="canManage" modal-only @add-club="(...args)=>$emit('add-club',...args)" @edit-club="(...args)=>$emit('edit-club',...args)" @delete-club="(...args)=>$emit('delete-club',...args)" @refresh="$emit('refresh')" @show-error="$emit('show-error',$event)" />
</section>
</template>
<script>
import ClubsR from './ClubsR.vue';
import api from '../servicios/cliente-http';
export default {
 components:{ClubsR},emits:["add-club","edit-club","delete-club","refresh","show-error"],
  data:()=>({horario:{dias:[],inicio:"",fin:""},lugaresDia:{},ubicaciones:{},mensajeTimer:null,mensaje:"",busqueda:""}),
  async mounted(){const leer=valor=>{try{return JSON.parse(valor);}catch{return null;}};try{const {data}=await api.get('/config');for(const r of data.data || []){if(r.clave==='clubs_horario_semanal')this.horario=leer(r.valor)||{dias:[],inicio:'',fin:''};else if(r.clave.startsWith('club_lugares_'))this.lugaresDia[r.clave.slice(13)]=leer(r.valor)||{};else if(r.clave.startsWith('club_ubicacion_'))this.ubicaciones[r.clave.slice(15)]=r.valor;}}catch(e){this.avisar('No se pudo cargar la configuración de horarios.');}},
 beforeUnmount(){clearTimeout(this.mensajeTimer);},
 props:{canManage:Boolean,clubs:{type:Array,default:()=>[]},usuarios:{type:Array,default:()=>[]},periodoActivo:{type:Object,default:null}},
  computed:{gruposClubes(){return [{nombre:'Clubes regulares',clubes:this.ordenados.filter(c=>!c.extemporaneo)},{nombre:'Clubes extemporáneos',clubes:this.ordenados.filter(c=>c.extemporaneo)}].filter(g=>g.clubes.length);},ordenados(){const normalizar=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const q=normalizar(this.busqueda);return [...this.clubs].filter(c=>!q||normalizar(c.nombre).includes(q)||normalizar(c.descripcion).includes(q)||normalizar(c.tipo).includes(q)).sort((a,b)=>String(a.nombre||'').localeCompare(String(b.nombre||''),'es'));},totalAlumnos(){return this.clubs.reduce((n,c)=>n+Number(c.ocupados || 0),0);},totalMonitores(){return new Set(this.clubs.flatMap(c=>(c.monitores || []).map(m=>m.id))).size;}},
 methods:{avisar(texto){clearTimeout(this.mensajeTimer);this.mensaje=texto;this.mensajeTimer=setTimeout(()=>this.mensaje='',6500);},
  nombre(u){return [u.nombre,u.apellidoP,u.apellidoM].filter(Boolean).join(' ');},responsable(c){return [...this.usuarios,...(c.monitores || [])].find(u=>Number(u.id)===Number(c.id_responsable));},porcentaje(c){return Number(c.cupo)>0?Math.round(Number(c.ocupados || 0)/Number(c.cupo)*100):0;},fecha(v){if(!v)return 'Sin fecha';const d=new Date(String(v).slice(0,10)+'T12:00:00');return Number.isNaN(d.getTime())?'Sin fecha':d.toLocaleDateString('es-MX');}}
};
</script>
<style scoped>
.clubs-toolbar{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin:4px 0 18px}.clubs-search{position:relative;display:flex;align-items:center;flex:1;min-width:260px;max-width:520px}.clubs-search i{position:absolute;left:16px;color:#7c93b3;font-size:.95rem;pointer-events:none}.clubs-search input{width:100%;padding:12px 42px 12px 42px;border:1px solid #d5e2f6;border-radius:14px;background:#fff;color:#223c61;font-size:.875rem;outline:none;transition:border-color .2s,box-shadow .2s}.clubs-search input:focus{border-color:var(--brand,#245cdb);box-shadow:0 0 0 3px #245cdb1f}.clubs-search input::placeholder{color:#94a3b8}.clubs-search-clear{position:absolute;right:10px;border:0;background:transparent;color:#7c93b3;font-size:1.15rem;line-height:1;cursor:pointer}.clubs-empty-search{padding:24px}.period-banner{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:14px;background:#e6efff;border:1px solid #d6e3fa;border-radius:18px;padding:18px;color:#254779;margin:22px 0}.period-banner span{font-size:.85rem}.club-totals{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:24px}.club-totals>div{display:flex;flex-direction:column;align-items:center;background:#ffffffc9;border-radius:18px;padding:18px;border:1px solid white}.club-totals strong{font-size:1.7rem;color:#245adb}.club-totals span{color:#617694;font-size:.85rem}.club-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:22px}.club-information{background:#fff;border:1px solid #e0e9f8;border-radius:24px;padding:24px;box-shadow:0 8px 24px #2547790a}.category{display:inline-block;background:#e8f0ff;color:#3160ae;border-radius:20px;font-size:.72rem;padding:5px 10px;margin-bottom:10px}.club-information h4{margin-bottom:10px}.club-information header p{color:#64748b;font-size:.85rem}.club-people{display:grid;gap:16px;border-block:1px solid #e6edf8;padding:16px 0}.club-people strong,.club-people span,.club-people small{display:block}.club-people small{color:#6e829e;text-transform:uppercase;font-size:.65rem;letter-spacing:.08em;margin-bottom:5px}.club-people strong{font-size:.9rem;color:#243e64}.club-people span{font-size:.8rem;color:#637997}.club-period{font-size:.8rem;margin-top:16px;color:#456187}.occupancy{display:flex;justify-content:space-between;margin:16px 0 10px}.club-information label,.club-information>small{font-size:.75rem;color:#64748b}progress{display:block;width:100%;height:9px;border:0;border-radius:8px;overflow:hidden;margin:8px 0 12px;accent-color:#3472e9}progress::-webkit-progress-bar{background:#e6edf8}progress::-webkit-progress-value{background:linear-gradient(90deg,#168df0,#314bea)}@media(max-width:520px){.club-totals{gap:8px}.club-totals>div{padding:12px 6px}.club-totals span{text-align:center;font-size:.7rem}}
</style>
<style scoped>.horario-resumen{padding:12px 16px;background:#f5f9ff;border:1px solid #d7e4fa;border-radius:14px;color:#597299;font-size:.8rem;margin-bottom:18px}.horario-resumen strong{color:#24456f}</style>
