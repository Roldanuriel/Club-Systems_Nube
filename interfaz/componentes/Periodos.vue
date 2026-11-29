<template>
<section class="periodos-panel">
 <div class="asistente-page-header">
  <div>
   <h3>Periodos escolares</h3>
   <p class="text-muted">Registra periodos anteriores o prepara el siguiente. El cierre requiere confirmación.</p>
  </div>
  <button type="button" class="btn btn-primary" @click="abrir">Nuevo periodo</button>
 </div>
 <p v-if="mensaje" class="alert alert-info" role="status">{{ mensaje }}</p>

 <div class="table-responsive">
  <table class="table align-middle">
   <thead><tr><th>Periodo</th><th>Inicio</th><th>Término</th><th>Estado</th><th>Acciones</th></tr></thead>
   <tbody>
    <tr v-for="p in periodos" :key="p.id">
     <td><strong>{{ p.nombre }}</strong></td>
     <td>{{ fecha(p.fecha_inicio) }}</td>
     <td>{{ fecha(p.fecha_fin) }}</td>
     <td><span class="estado-chip" :class="p.estado==='ACTIVO'?'activo':'cerrado'">{{ p.estado==='ACTIVO'?'Activo':'Cerrado' }}</span></td>
     <td>
      <button class="btn btn-sm btn-outline-primary" :disabled="ocupado" @click="editar(p)">Modificar</button>
      <button v-if="p.estado==='ACTIVO'" class="btn btn-sm btn-outline-danger" :disabled="ocupado" @click="confirmar=p">Cerrar periodo</button>
     </td>
    </tr>
    <tr v-if="!periodos.length"><td colspan="5" class="text-center text-muted py-4">No hay periodos registrados.</td></tr>
   </tbody>
  </table>
 </div>

 <div v-if="confirmar" class="confirmar" role="dialog" aria-modal="true" aria-label="Confirmar cierre">
  <div class="confirmar-card">
   <div class="confirmar-icon" aria-hidden="true">
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2"><circle cx="24" cy="24" r="20"/><path d="M24 14V26" stroke-linecap="round"/><circle cx="24" cy="33" r="1.5" fill="currentColor" stroke="none"/></svg>
   </div>
   <h4>¿Deseas cerrar este periodo?</h4>
   <p>{{ confirmar.nombre }}. Se revisarán las evaluaciones y las faltas consecutivas de los alumnos.</p>
   <div class="confirmar-acciones">
    <button class="btn btn-outline-secondary" @click="confirmar=null">Cancelar</button>
    <button class="btn btn-danger" :disabled="ocupado" @click="cerrar">Sí, cerrar periodo</button>
   </div>
  </div>
 </div>

 <div class="modal fade asistente-register-modal" :id="modalId" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered modal-xl">
   <AsistenteRegistro
    class="modal-content"
    :titulo="form.id ? 'Editar periodo' : 'Registro de periodo'"
    subtitulo="Configuración escolar · Periodos"
    :pasos="pasos"
    :paso="paso"
    :error="formError"
    :confirmar-texto="form.id ? 'Guardar cambios' : 'Registrar periodo'"
    :confirmar-deshabilitado="ocupado"
    @back="retroceder"
    @next="avanzar"
    @confirm="guardar"
    @cancel="cancelar"
    @clear-error="formError=''"
   >
    <div v-if="paso===1" class="asistente-centered-content">
     <div class="asistente-section-header centered">
      <h3 class="asistente-section-title">Identificación del periodo</h3>
      <span class="asistente-section-badge">Paso 1 de 3</span>
     </div>
     <div class="asistente-type-selector" role="radiogroup" aria-label="Periodo">
      <div
       v-for="opcion in semestres"
       :key="opcion.valor"
       class="asistente-type-card"
       :class="{ 'asistente-type-active': form.semestre===opcion.valor }"
       role="radio"
       :aria-checked="form.semestre===opcion.valor"
       tabindex="0"
       @click="form.semestre=opcion.valor"
       @keydown.enter.prevent="form.semestre=opcion.valor"
       @keydown.space.prevent="form.semestre=opcion.valor"
      >
       <div class="asistente-type-icon-wrap" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="7" width="24" height="21" rx="4"/><path d="M4 14H28M11 4V10M21 4V10" stroke-linecap="round"/></svg>
       </div>
       <div class="asistente-type-info">
        <span class="asistente-type-name">{{ opcion.valor }}</span>
        <span class="asistente-type-desc">{{ opcion.descripcion }}</span>
       </div>
      </div>
     </div>
     <div class="asistente-form-grid">
      <div class="asistente-form-field">
       <label class="asistente-field-label" for="periodo-anio">Año <span class="asistente-required">*</span></label>
       <input id="periodo-anio" v-model.number="form.anio" class="asistente-field-input" type="number" min="2000" max="2200">
       <small class="asistente-field-hint">Entre 2000 y 2200.</small>
      </div>
      <div v-if="!form.id" class="asistente-form-field">
       <label class="asistente-field-label" for="periodo-estado">Estado</label>
       <select id="periodo-estado" v-model="form.estado" class="asistente-field-input">
        <option value="CERRADO">Histórico (cerrado)</option>
        <option value="ACTIVO">Activo</option>
       </select>
       <small class="asistente-field-hint">Solo puede haber un periodo activo a la vez.</small>
      </div>
     </div>
    </div>

    <div v-else-if="paso===2" class="asistente-centered-content">
     <div class="asistente-section-header centered">
      <h3 class="asistente-section-title">Fechas del periodo</h3>
      <span class="asistente-section-badge">Paso 2 de 3</span>
     </div>
     <p class="asistente-step-hint">Estas fechas delimitan el periodo escolar y se usarán como referencia para generar los días de actividades.</p>
     <div class="asistente-form-grid">
      <div class="asistente-form-field">
       <label class="asistente-field-label" for="periodo-inicio">Inicio <span class="asistente-required">*</span></label>
       <input id="periodo-inicio" v-model="form.fecha_inicio" class="asistente-field-input" type="date">
       <small class="asistente-field-hint">Rango permitido: {{ limiteInicio }}.</small>
      </div>
      <div class="asistente-form-field">
       <label class="asistente-field-label" for="periodo-fin">Término <span class="asistente-required">*</span></label>
       <input id="periodo-fin" v-model="form.fecha_fin" class="asistente-field-input" type="date">
       <small class="asistente-field-hint">Rango permitido: {{ limiteFin }}.</small>
      </div>
     </div>
     <div v-if="form.fecha_inicio && form.fecha_fin && finValido" class="asistente-info-banner">
      <span aria-hidden="true">✓</span>
      <p>El periodo tendrá {{ diasPeriodo }} días de duración.</p>
     </div>
    </div>

    <div v-else class="asistente-summary-center">
     <div class="asistente-summary-icon">
      <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="10" width="44" height="40" rx="10"/><path d="M6 22H50M18 5V15M38 5V15" stroke-linecap="round"/></svg>
     </div>
     <h3 class="asistente-summary-title">Confirmar periodo</h3>
     <p class="asistente-summary-subtitle">Revisa los datos antes de continuar</p>
     <div class="asistente-summary-cards">
      <div class="asistente-summary-card"><span class="asistente-summary-label">Nombre</span><span class="asistente-summary-value">{{ nombrePeriodo }}</span></div>
      <div class="asistente-summary-card"><span class="asistente-summary-label">Inicio</span><span class="asistente-summary-value">{{ fecha(form.fecha_inicio) }}</span></div>
      <div class="asistente-summary-card"><span class="asistente-summary-label">Término</span><span class="asistente-summary-value">{{ fecha(form.fecha_fin) }}</span></div>
      <div class="asistente-summary-card"><span class="asistente-summary-label">Estado</span><span class="asistente-summary-value">{{ form.id ? (periodos.find(p=>Number(p.id)===Number(form.id))?.estado || '—') : form.estado }}</span></div>
     </div>
     <div class="asistente-summary-footer"><p>Al confirmar, se guardará el periodo en la configuración escolar.</p></div>
    </div>
   </AsistenteRegistro>
  </div>
 </div>
</section>
</template>
<script>
import api from '../servicios/cliente-http';
import AsistenteRegistro from './AsistenteRegistro.vue';

const inicial = () => ({ id: null, semestre: 'ENERO - JUNIO', anio: new Date().getFullYear(), fecha_inicio: '', fecha_fin: '', estado: 'CERRADO' });

export default {
 components: { AsistenteRegistro },
 emits: ['request-reload-alumnos'],
 data: () => ({
  periodos: [], form: inicial(), confirmar: null, mensaje: '', ocupado: false,
  formError: '', paso: 1, pasos: ['Periodo', 'Fechas', 'Confirmar'], modalId: 'modalPeriodos',
  semestres: [
   { valor: 'ENERO - JUNIO', descripcion: 'Primer semestre' },
   { valor: 'AGOSTO - DICIEMBRE', descripcion: 'Segundo semestre' }
  ]
 }),
 computed: {
  nombrePeriodo() { return `${this.form.semestre} ${this.form.anio}`; },
  esEnero() { return String(this.form.semestre).startsWith('ENERO'); },
  limiteInicio() { return `${this.form.anio}-${this.esEnero ? '01-01' : '08-01'}`; },
  limiteFin() { return `${this.form.anio}-${this.esEnero ? '06-30' : '12-31'}`; },
  finValido() { return this.form.fecha_fin >= this.form.fecha_inicio; },
  diasPeriodo() {
   const a = Date.parse(this.form.fecha_inicio + 'T12:00:00Z');
   const b = Date.parse(this.form.fecha_fin + 'T12:00:00Z');
   return Number.isFinite(a) && Number.isFinite(b) ? Math.round((b - a) / 86400000) + 1 : 0;
  }
 },
 async mounted() { await this.cargar(); },
 methods: {
  async cargar() {
   try { this.periodos = (await api.get('/periodos')).data.data || []; }
   catch (e) { this.mensaje = e.response?.data?.statusMessage || e.message; }
  },
  fecha(v) { return v ? new Date(String(v).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-MX') : 'Sin fecha'; },
  abrir() {
   this.formError = ''; this.paso = 1; this.form = inicial();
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
    if (!this.semestres.some(s => s.valor === this.form.semestre)) return 'Selecciona un semestre.';
    const anio = Number(this.form.anio);
    if (!Number.isInteger(anio) || anio < 2000 || anio > 2200) return 'Indica un año entre 2000 y 2200.';
    return '';
   }
   if (!/^\d{4}-\d{2}-\d{2}$/.test(this.form.fecha_inicio) || !/^\d{4}-\d{2}-\d{2}$/.test(this.form.fecha_fin)) return 'Indica la fecha de inicio y de término.';
   if (this.form.fecha_inicio < this.limiteInicio || this.form.fecha_inicio > this.limiteFin || this.form.fecha_fin < this.limiteInicio || this.form.fecha_fin > this.limiteFin) {
    return `Las fechas deben estar entre ${this.limiteInicio} y ${this.limiteFin}.`;
   }
   if (!this.finValido) return 'La fecha de término debe ser posterior o igual a la de inicio.';
   return '';
  },
  avanzar() {
   const error = this.validarPaso(this.paso);
   if (error) { this.formError = error; return; }
   this.formError = '';
   if (this.paso < 3) this.paso++;
  },
  async guardar() {
   const error = [1, 2].map(p => this.validarPaso(p)).find(Boolean);
   if (error) { this.formError = error; this.paso = error.includes('fecha') || error.includes('término') ? 2 : 1; return; }
   if (this.ocupado) return;
   this.ocupado = true; this.formError = '';
   const body = { nombre: this.nombrePeriodo, fecha_inicio: this.form.fecha_inicio, fecha_fin: this.form.fecha_fin, estado: this.form.estado };
   try {
    if (this.form.id) await api.put('/periodos/' + this.form.id, body);
    else await api.post('/periodos', body);
    this.mensaje = this.form.id ? 'Periodo actualizado.' : 'Periodo registrado.';
    await this.cargar();
    this.cancelar();
   } catch (e) {
    this.formError = e.response?.data?.statusMessage || e.message || 'No se pudo guardar el periodo.';
   } finally { this.ocupado = false; }
  },
  editar(p) {
   this.formError = ''; this.paso = 1;
   this.form = { id: p.id, semestre: String(p.nombre).split(' ').slice(0, -1).join(' '), anio: Number(String(p.nombre).split(' ').pop()), fecha_inicio: String(p.fecha_inicio).slice(0, 10), fecha_fin: String(p.fecha_fin).slice(0, 10), estado: p.estado };
   new bootstrap.Modal(document.getElementById(this.modalId)).show();
  },
  async cerrar() {
   if (this.ocupado) return;
   this.ocupado = true;
   try {
    await api.post('/periodos?action=cerrar', { periodo_id: Number(this.confirmar.id) });
    this.confirmar = null;
    this.mensaje = 'Periodo cerrado correctamente.';
    await this.cargar();
    this.$emit('request-reload-alumnos');
   } catch (e) { this.mensaje = e.response?.data?.statusMessage || e.message; }
   finally { this.ocupado = false; }
  }
 }
};
</script>
<style scoped>
.periodos-panel{background:#ffffffd9;border:1px solid #dae6fa;border-radius:24px;padding:24px}
.asistente-page-header{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:18px}
.asistente-page-header h3{margin:0}
.asistente-page-header p{margin:4px 0 0;font-size:.85rem}
.table{min-width:620px}
.estado-chip{display:inline-block;padding:5px 10px;border-radius:20px;font-size:.72rem;font-weight:700}
.estado-chip.activo{background:#e3f7ed;color:#1b7a45}
.estado-chip.cerrado{background:#eef2f7;color:#64748b}
.confirmar{position:fixed;inset:0;z-index:2100;display:grid;place-items:center;background:#0f234066;padding:20px}
.confirmar-card{width:min(440px,100%);background:#fff;border-radius:24px;padding:28px;text-align:center;box-shadow:0 24px 60px #183b8c33}
.confirmar-icon{width:64px;height:64px;margin:0 auto 14px;color:var(--brand,#245cdb)}
.confirmar-card h4{margin-bottom:8px}
.confirmar-card p{color:#64748b;font-size:.875rem}
.confirmar-acciones{display:flex;justify-content:center;gap:10px;margin-top:22px}
</style>
