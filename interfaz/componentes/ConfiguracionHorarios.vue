<template>
<section class="horarios-panel">
  <div class="asistente-page-header">
   <div>
    <h3>Días y horarios de los clubes</h3>
    <p class="text-muted">Configura los días de actividad, el horario y el lugar de cada club. Las fechas se generan solas dentro del periodo escolar activo.</p>
   </div>
   <button v-if="manage" type="button" class="btn btn-primary" @click="abrir">Configurar días y horarios</button>
  </div>
  <AvisoGuardado :mensaje="mensaje" :fallo="fallo" @cerrar="mensaje=''" />

  <div class="horarios-resumen">
   <div class="resumen-item"><small>Periodo</small><strong>{{ periodoActual?.nombre || 'Sin periodo activo' }}</strong></div>
   <div class="resumen-item"><small>Días configurados</small><strong>{{ horario.dias.length ? horario.dias.join(', ') : 'Sin configurar' }}</strong></div>
   <div class="resumen-item"><small>Horario</small><strong>{{ horario.inicio && horario.fin ? horario.inicio+' – '+horario.fin : 'Sin configurar' }}</strong></div>
   <div class="resumen-item"><small>Fechas generadas</small><strong>{{ totalFechasGuardadas }}</strong></div>
  </div>

  <div class="horarios-calendario">
   <div class="calendario-encabezado">
    <h4>Calendario de actividades</h4>
    <span>{{ fechasGuardadas.length }} fechas · {{ clubs.length }} clubes</span>
   </div>
   <div v-if="fechasGuardadas.length" class="fechas-chips">
    <span v-for="f in fechasGuardadas" :key="f.fecha" :class="{'fecha-especial':f.tipo!=='Club'}">{{ f.fecha.split('-').reverse().join('/') }}<small v-if="f.nombre"> · {{ f.tipo }}: {{ f.nombre }}</small></span>
   </div>
   <p v-else class="text-muted mb-0">Aún no hay fechas generadas. Configura los días y guarda para generarlas automáticamente.</p>
  </div>

  <div class="modal fade asistente-register-modal" :id="modalId" tabindex="-1">
   <div class="modal-dialog modal-dialog-centered modal-xl">
    <AsistenteRegistro
     class="modal-content"
     titulo="Configuración de días y horarios"
     subtitulo="Aplica a las listas imprimibles y a la vista del monitor"
     :pasos="pasos"
     :paso="paso"
     :error="formError"
     :siguiente-deshabilitado="paso===2 && !dias.length"
     :confirmar-texto="ocupado ? 'Guardando…' : 'Generar fechas y guardar'"
     :confirmar-deshabilitado="ocupado"
     @back="retroceder"
     @next="avanzar"
     @confirm="guardar"
     @cancel="cancelar"
     @clear-error="formError=''"
    >
     <div v-if="paso===1" class="asistente-centered-content">
      <div class="asistente-section-header centered">
       <h3 class="asistente-section-title">Periodo escolar</h3>
       <span class="asistente-section-badge">Paso 1 de 3</span>
      </div>
      <p class="asistente-step-hint">Se tomarán la fecha de inicio y la fecha límite del periodo activo para generar las fechas de los días que elijas.</p>
      <div class="asistente-form-field">
       <label class="asistente-field-label" for="horario-periodo">Periodo <span class="asistente-required">*</span></label>
       <select id="horario-periodo" v-model="periodo_id" class="asistente-field-input">
        <option value="">Selecciona un periodo</option>
        <option v-for="p in periodos" :key="p.id" :value="String(p.id)">{{ p.nombre }} · {{ fecha(p.fecha_inicio) }} al {{ fecha(p.fecha_fin) }}</option>
       </select>
      </div>
      <div v-if="periodoSeleccionado" class="asistente-info-banner">
       <span aria-hidden="true">✓</span>
       <p><strong>{{ periodoSeleccionado.nombre }}</strong><br>{{ fecha(periodoSeleccionado.fecha_inicio) }} — {{ fecha(periodoSeleccionado.fecha_fin) }}</p>
      </div>
      <div class="asistente-form-grid">
       <div class="asistente-form-field">
        <label class="asistente-field-label" for="horario-inicio">Inicio de las actividades <span class="asistente-required">*</span></label>
        <input id="horario-inicio" v-model="inicio" class="asistente-field-input" type="date" :min="limiteInicio" :max="limiteFin">
        <small class="asistente-field-hint">Dentro del periodo seleccionado.</small>
       </div>
       <div class="asistente-form-field">
        <label class="asistente-field-label" for="horario-fin">Fin de las actividades <span class="asistente-required">*</span></label>
        <input id="horario-fin" v-model="fin" class="asistente-field-input" type="date" :min="limiteInicio" :max="limiteFin">
        <small class="asistente-field-hint">Dentro del periodo seleccionado.</small>
       </div>
      </div>
     </div>

     <div v-else-if="paso===2" class="asistente-centered-content">
      <div class="asistente-section-header centered">
       <h3 class="asistente-section-title">Días, horario y lugares</h3>
       <span class="asistente-section-badge">Paso 2 de 3</span>
      </div>
      <div class="asistente-days-selector" role="group" aria-label="Días de la semana">
       <label v-for="dia in diasSemana" :key="dia" class="dia-opcion" :class="{'dia-activo':dias.includes(dia)}">
        <input type="checkbox" v-model="dias" :value="dia">
        <span>{{ dia }}</span>
       </label>
      </div>
      <div class="asistente-form-grid">
       <div class="asistente-form-field">
        <label class="asistente-field-label" for="horario-hora-inicio">Hora de inicio <span class="asistente-required">*</span></label>
        <input id="horario-hora-inicio" v-model="horaInicio" class="asistente-field-input" type="time">
       </div>
       <div class="asistente-form-field">
        <label class="asistente-field-label" for="horario-hora-fin">Hora de término <span class="asistente-required">*</span></label>
        <input id="horario-hora-fin" v-model="horaFin" class="asistente-field-input" type="time">
       </div>
      </div>

      <div v-if="clubs.length && diasOrdenados.length" class="lugares-club">
       <h4>Lugar por día y club</h4>
       <div v-for="c in clubs" :key="c.id" class="lugar-club">
        <strong>{{ c.nombre }}</strong>
        <div class="lugar-dias">
         <label v-for="dia in diasOrdenados" :key="dia">{{ dia }}
          <input v-model="lugares[c.id][dia]" class="asistente-field-input" maxlength="250" placeholder="Ej. Cancha techada" spellcheck="true" lang="es-MX" autocorrect="off" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other">
         </label>
        </div>
       </div>
      </div>
      <p v-else-if="!clubs.length" class="asistente-step-hint">Registra clubes para poder asignarles un lugar por día.</p>

      <div class="eventos-config">
       <div class="eventos-encabezado">
        <h4>Fechas especiales, festivos y participaciones</h4>
        <span>Se marcan con * en las listas y en el monitor</span>
       </div>
       <div class="evento-atajos">
        <button type="button" @click="agregarEvento('09-16','Acto cívico','Independencia de México')">16 de septiembre</button>
        <button type="button" @click="agregarEvento('11-20','Desfile','Revolución Mexicana')">20 de noviembre</button>
        <button type="button" @click="agregarEvento('05-05','Acto cívico','Batalla de Puebla')">5 de mayo</button>
       </div>
       <div v-for="(e,i) in eventos" :key="i" class="evento-fila">
        <input v-model="e.fecha" type="date" class="asistente-field-input" :min="limiteInicio" :max="limiteFin" :aria-label="'Fecha especial '+(i+1)">
        <select v-model="e.tipo" class="asistente-field-input" :aria-label="'Tipo de fecha especial '+(i+1)">
         <option v-for="t in tiposEvento" :key="t">{{ t }}</option>
        </select>
        <input v-model="e.nombre" class="asistente-field-input" maxlength="100" placeholder="Nombre del festivo o participación" spellcheck="true" lang="es-MX" autocorrect="off" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" :aria-label="'Nombre de fecha especial '+(i+1)">
        <button type="button" class="evento-quitar" aria-label="Quitar fecha especial" @click="eventos.splice(i,1)">×</button>
       </div>
       <button type="button" class="evento-agregar" @click="agregarEvento()">+ Agregar fecha especial</button>
      </div>

      <div v-if="fechasGeneradas.length" class="asistente-info-banner">
       <span aria-hidden="true">✓</span>
       <p><strong>{{ fechasGeneradas.length }} fechas</strong> se generarán entre {{ fecha(fechasGeneradas[0].fecha) }} y {{ fecha(fechasGeneradas[fechasGeneradas.length-1].fecha) }}.</p>
      </div>
     </div>

     <div v-else class="asistente-summary-center">
      <div class="asistente-summary-icon">
       <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="46" height="40" rx="10"/><path d="M5 23H51M17 4V16M39 4V16M16 34L21 39L32 28" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>
      <h3 class="asistente-summary-title">Confirmar configuración</h3>
      <p class="asistente-summary-subtitle">Las fechas se agregarán a las listas y al monitor</p>
      <div class="asistente-summary-cards">
       <div class="asistente-summary-card"><span class="asistente-summary-label">Periodo</span><span class="asistente-summary-value">{{ periodoSeleccionado?.nombre || '—' }}</span></div>
       <div class="asistente-summary-card"><span class="asistente-summary-label">Intervalo</span><span class="asistente-summary-value asistente-code-style">{{ inicio }} al {{ fin }}</span></div>
       <div class="asistente-summary-card"><span class="asistente-summary-label">Días</span><span class="asistente-summary-value">{{ diasOrdenados.join(', ') || '—' }}</span></div>
       <div class="asistente-summary-card"><span class="asistente-summary-label">Horario</span><span class="asistente-summary-value asistente-code-style">{{ horaInicio }} – {{ horaFin }}</span></div>
       <div class="asistente-summary-card"><span class="asistente-summary-label">Fechas especiales</span><span class="asistente-summary-value">{{ eventos.length }}</span></div>
       <div class="asistente-summary-card"><span class="asistente-summary-label">Fechas a generar</span><span class="asistente-summary-value">{{ fechasGeneradas.length }} · {{ clubs.length }} clubes</span></div>
      </div>
      <div class="asistente-summary-footer"><p>Se conservarán las asistencias ya registradas. Las fechas sin asistencia que ya no correspondan a los días elegidos se quitarán del monitor.</p></div>
     </div>
    </AsistenteRegistro>
   </div>
  </div>
 </section>
</template>
<script>
import AvisoGuardado from './AvisoGuardado.vue';
import api from '../servicios/cliente-http';
import { fechasListas, tiposEvento } from '../servicios/calendario-listas';
import AsistenteRegistro from './AsistenteRegistro.vue';

export default {
 components: { AvisoGuardado, AsistenteRegistro },
 props: {
  manage: { type: Boolean, default: false },
  clubs: { type: Array, default: () => [] },
  periodoActivo: { type: Object, default: null }
 },
 data: () => ({
  periodos: [], config: {}, calendario: null,
  periodo_id: '', inicio: '', fin: '',
  horaInicio: '16:00', horaFin: '18:00',
  dias: [], diasSemana: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
  lugares: {}, horario: { dias: [], inicio: '', fin: '' },
  eventos: [], tiposEvento,
  paso: 1, pasos: ['Periodo', 'Días y horario', 'Confirmar'],
  formError: '', mensaje: '', fallo: false, ocupado: false,
  modalId: 'modalConfiguracionHorarios'
 }),
 computed: {
  periodoActual() { return this.periodoSeleccionado || this.periodoActivo; },
  periodoSeleccionado() { return this.periodos.find(p => String(p.id) === String(this.periodo_id)); },
  limiteInicio() { return this.periodoSeleccionado ? String(this.periodoSeleccionado.fecha_inicio).slice(0, 10) : ''; },
  limiteFin() { return this.periodoSeleccionado ? String(this.periodoSeleccionado.fecha_fin).slice(0, 10) : ''; },
  diasOrdenados() { return this.diasSemana.filter(d => this.dias.includes(d)); },
  fechasGeneradas() { try { return this.calcularFechas(); } catch { return []; } },
  fechasGuardadas() { return this.fechasGeneradas; },
  totalFechasGuardadas() { return this.fechasGuardadas.length; }
 },
 async mounted() { await this.cargar(); },
 watch: {
  clubs() { if (!this.ocupado) this.inicializarLugares(); }
 },
 methods: {
  fecha(v) { return v ? new Date(String(v).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-MX') : 'Sin fecha'; },
  notificar(texto, fallo = false) { this.mensaje = texto; this.fallo = fallo; },
  calcularFechas() {
   return fechasListas({ inicio: this.inicio, fin: this.fin, eventos: this.eventos }, this.diasOrdenados);
  },
  async cargar() {
   try {
    const [configRes, periodosRes] = await Promise.all([api.get('/config'), api.get('/periodos')]);
    for (const fila of configRes.data.data || []) this.config[fila.clave] = fila.valor;
    this.periodos = (periodosRes.data.data || []).filter(p => p.estado === 'ACTIVO');
    try { this.horario = JSON.parse(this.config.clubs_horario_semanal || '{"dias":[],"inicio":"","fin":""}'); } catch { this.horario = { dias: [], inicio: '', fin: '' }; }
    try { this.calendario = this.config.listas_calendario ? JSON.parse(this.config.listas_calendario) : null; } catch { this.calendario = null; }
   } catch (e) { this.notificar(e.response?.data?.statusMessage || e.message, true); return; }

   const periodo = this.periodoActivo || this.periodos.find(p => p.estado === 'ACTIVO') || this.periodos[0];
   this.periodo_id = periodo ? String(periodo.id) : '';
   this.inicio = periodo ? String(periodo.fecha_inicio).slice(0, 10) : '';
   this.fin = periodo ? String(periodo.fecha_fin).slice(0, 10) : '';
   this.horaInicio = this.horario.inicio || '16:00';
   this.horaFin = this.horario.fin || '18:00';
   this.dias = [...(this.horario.dias || [])];
   const guardados = this.calendario && String(this.calendario.periodo_id) === this.periodo_id ? this.calendario.eventos : [];
   this.eventos = Array.isArray(guardados) ? guardados.map(e => ({ fecha: String(e.fecha || '').slice(0, 10), tipo: e.tipo || 'Acto cívico', nombre: e.nombre || '' })) : [];
   this.inicializarLugares();
  },
  inicializarLugares() {
   const lugares = {};
   for (const club of this.clubs) {
    let guardados = {};
    try { guardados = JSON.parse(this.config['club_lugares_' + club.id] || '{}'); } catch { guardados = {}; }
    const actuales = this.lugares[club.id] || {};
    lugares[club.id] = Object.fromEntries(this.diasOrdenados.map(d => [d, actuales[d] ?? guardados[d] ?? '']));
   }
   this.lugares = lugares;
  },
  agregarEvento(mesDia = '', tipo = 'Acto cívico', nombre = '') {
   const anio = String(this.inicio || '').slice(0, 4);
   const fecha = mesDia && /^\d{2}-\d{2}$/.test(mesDia) ? `${anio}-${mesDia}` : '';
   this.eventos.push({ fecha, tipo, nombre });
  },
  abrir() {
   this.formError = ''; this.paso = 1;
   this.inicializarLugares();
   new bootstrap.Modal(document.getElementById(this.modalId)).show();
  },
  cancelar() {
   this.formError = '';
   if (document.activeElement) document.activeElement.blur();
   const instancia = bootstrap.Modal.getInstance(document.getElementById(this.modalId));
   if (instancia) instancia.hide();
  },
  retroceder() { if (this.paso > 1) { this.formError = ''; this.paso--; } },
  validarPaso(paso) {
   if (paso === 1) {
    if (!this.periodoSeleccionado) return 'Selecciona un periodo escolar.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(this.fin)) return 'Indica la fecha de inicio y la fecha límite.';
    if (this.inicio < this.limiteInicio || this.inicio > this.limiteFin || this.fin < this.limiteInicio || this.fin > this.limiteFin) return `Las fechas deben estar entre ${this.limiteInicio} y ${this.limiteFin}.`;
    if (this.fin < this.inicio) return 'La fecha final debe ser posterior a la de inicio.';
    return '';
   }
   if (!this.diasOrdenados.length) return 'Selecciona al menos un día de la semana.';
   if (!/^\d{2}:\d{2}$/.test(this.horaInicio) || !/^\d{2}:\d{2}$/.test(this.horaFin)) return 'Indica la hora de inicio y de término.';
   if (this.horaFin <= this.horaInicio) return 'La hora de término debe ser posterior a la de inicio.';
   for (const club of this.clubs) {
    for (const dia of this.diasOrdenados) {
     if (!String(this.lugares[club.id]?.[dia] || '').trim()) return `Indica el lugar de ${dia} para ${club.nombre}.`;
    }
   }
   for (const e of this.eventos) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.fecha) || e.fecha < this.inicio || e.fecha > this.fin) return 'Las fechas especiales deben estar dentro del intervalo configurado.';
    if (!tiposEvento.includes(e.tipo) || !String(e.nombre || '').trim()) return 'Completa el tipo y nombre de cada fecha especial.';
   }
   try {
    if (!this.calcularFechas().length) return 'No se generaron fechas. Revisa el intervalo y los días seleccionados.';
   } catch (e) { return e.message; }
   return '';
  },
  avanzar() {
   const error = this.validarPaso(this.paso);
   if (error) { this.formError = error; return; }
   this.formError = '';
   if (this.paso < 3) { this.paso++; if (this.paso === 2) this.inicializarLugares(); }
  },
  async guardar() {
   for (const paso of [1, 2]) {
    const error = this.validarPaso(paso);
    if (error) { this.formError = error; this.paso = paso; return; }
   }
   if (this.ocupado) return;
   this.ocupado = true; this.formError = ''; this.notificar('');
   try {
    const fechas = this.calcularFechas();
    const horario = { dias: this.diasOrdenados, inicio: this.horaInicio, fin: this.horaFin };
    await api.post('/config', { clave: 'clubs_horario_semanal', valor: JSON.stringify(horario) });
    this.config.clubs_horario_semanal = JSON.stringify(horario);

    for (const club of this.clubs) {
     let anteriores = {};
     try { anteriores = JSON.parse(this.config['club_lugares_' + club.id] || '{}'); } catch { anteriores = {}; }
     const lugares = { ...anteriores };
     for (const dia of this.diasOrdenados) lugares[dia] = String(this.lugares[club.id]?.[dia] || '').trim();
     await api.post('/config', { clave: 'club_lugares_' + club.id, valor: JSON.stringify(lugares) });
     this.config['club_lugares_' + club.id] = JSON.stringify(lugares);
    }

    // El calendario guardado es liviano: las fechas se recalculan desde inicio, fin, días y eventos.
    const calendario = {
     periodo_id: this.periodo_id, inicio: this.inicio, fin: this.fin,
     dias: this.diasOrdenados,
     eventos: this.eventos.map(e => ({ fecha: e.fecha, tipo: e.tipo, nombre: String(e.nombre || '').trim() }))
    };
    await api.post('/config', { clave: 'listas_calendario', valor: JSON.stringify(calendario) });
    this.calendario = calendario;

    if (this.clubs.length) {
     await api.post('/asistencias/generar', {
      fechas: fechas.map(f => f.fecha),
      club_ids: this.clubs.map(c => c.id),
      dias: this.diasOrdenados,
      periodo_id: Number(this.periodo_id)
     });
    }

    this.notificar(`Configuración guardada. ${fechas.length} fechas disponibles en listas y monitor.`);
    this.cancelar();
   } catch (e) {
    this.formError = e.response?.data?.statusMessage || e.message || 'No se pudo guardar la configuración.';
   } finally { this.ocupado = false; }
  }
 }
};
</script>
<style scoped>
.horarios-panel{background:#ffffffd9;border:1px solid #dae6fa;border-radius:24px;padding:24px}
.asistente-page-header{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.asistente-page-header h3{margin:0}
.asistente-page-header p{margin:4px 0 0;font-size:.85rem}
.horarios-resumen{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin-bottom:22px}
.resumen-item{display:flex;flex-direction:column;gap:6px;padding:16px;background:#f4f8ff;border:1px solid #dbe6fa;border-radius:16px}
.resumen-item small{color:#617694;text-transform:uppercase;font-size:.65rem;letter-spacing:.07em}
.resumen-item strong{color:#24456f;font-size:.95rem}
.horarios-calendario{padding:20px;background:#f8fbff;border:1px solid #dce7fa;border-radius:18px}
.calendario-encabezado{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.calendario-encabezado h4{margin:0}
.calendario-encabezado span{color:#617694;font-size:.8rem}
.fechas-chips{display:flex;flex-wrap:wrap;gap:8px;max-height:260px;overflow:auto}
.fechas-chips span{padding:6px 10px;background:#fff;border:1px solid #d9e5f9;border-radius:10px;font-size:.75rem;color:#34577f}
.fechas-chips small{color:#68809f}
.fechas-chips .fecha-especial{background:#fff3d4;border-color:#f0ce74}
.asistente-days-selector{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:8px 0 22px}
.dia-opcion{position:relative;display:inline-flex;align-items:center;justify-content:center;padding:10px 16px;background:#fff;border:1px solid #d6e3f7;border-radius:12px;color:#47607f;font-size:.82rem;font-weight:600;cursor:pointer;transition:all .2s}
.dia-opcion input{position:absolute;opacity:0;pointer-events:none}
.dia-opcion.dia-activo{background:linear-gradient(135deg,var(--brand,#245cdb),var(--brand-dark,#183b8c));border-color:transparent;color:#fff;box-shadow:0 6px 18px #245cdb30}
.lugares-club{margin-top:24px;border-top:1px solid #e2eaf8;padding-top:18px}
.lugares-club h4{font-size:.95rem;margin-bottom:14px}
.lugar-club{padding:14px;border-radius:14px;background:#f6f9ff;border:1px solid #e1e9f8;margin-bottom:12px}
.lugar-club>strong{display:block;margin-bottom:10px;color:#24456f}
.lugar-dias{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
.lugar-dias label{font-size:.78rem;color:#597299;font-weight:600}
.lugar-dias input{margin-top:6px;padding:10px 12px;border:1px solid #d3e0f5;border-radius:10px;font-size:.82rem;color:#223c61}
.lugar-dias input:focus{outline:none;border-color:var(--brand,#245cdb);box-shadow:0 0 0 3px #245cdb1f}
.eventos-config{margin-top:24px;border-top:1px solid #e2eaf8;padding-top:18px}
.eventos-encabezado{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
.eventos-encabezado h4{font-size:.95rem;margin-bottom:0}
.eventos-encabezado span{color:#617694;font-size:.74rem}
.evento-atajos{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.evento-atajos button{padding:7px 11px;border:1px solid #d7e4f8;border-radius:10px;background:#f8fbff;color:#355a86;font-size:.75rem;cursor:pointer}
.evento-atajos button:hover{background:#eaf2ff;border-color:#bcd2f4}
.evento-fila{display:grid;grid-template-columns:150px 1fr 2fr 36px;gap:8px;align-items:center;margin-bottom:8px}
.evento-fila input,.evento-fila select{width:100%;padding:10px 12px;border:1px solid #d3e0f5;border-radius:10px;font-size:.82rem;color:#223c61;background:#fff}
.evento-quitar{width:36px;height:36px;border:1px solid #f2c9c9;border-radius:10px;background:#fff5f5;color:#b54848;font-size:1.1rem;cursor:pointer}
.evento-agregar{margin-top:4px;padding:9px 14px;border:1px dashed #b8cdf0;border-radius:10px;background:#f7faff;color:#315fa8;font-size:.8rem;font-weight:600;cursor:pointer}
@media(max-width:700px){.evento-fila{grid-template-columns:1fr 1fr}.evento-quitar{width:100%}}
</style>
