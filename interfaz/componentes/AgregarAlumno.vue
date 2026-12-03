<template>
  <div>
    <button class="btn btn-primary" :disabled="disabled" @click="abrir">Agregar alumno</button>

    <div v-if="showAddModal" class="modal-backdrop" @click.self="cerrar">
      <div class="modal-card asistente-editor" role="dialog" aria-modal="true" aria-labelledby="registro-alumno-titulo">
        <div class="asistente-register-header">
          <div class="asistente-header-left">
            <div class="asistente-logo-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="16" cy="10" r="5"/>
                <path d="M6 28C6 23.0294 10.0294 19 15 19C19.9706 19 24 23.0294 24 28" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="asistente-header-text">
              <h5 class="modal-title" id="registro-alumno-titulo">Registro de alumno</h5>
              <p class="asistente-header-subtitle">Sistema de Gestión de Clubes Estudiantiles</p>
            </div>
          </div>
          <button type="button" class="btn-close" aria-label="Cerrar" @click="cerrar">×</button>

          <div class="asistente-step-navigation" aria-label="Progreso del registro">
            <div class="asistente-step-track">
              <div v-for="n in 3" :key="n" class="asistente-step-dot-wrapper">
                <div class="asistente-step-dot" :class="{ 'asistente-step-current': currentStep === n, 'asistente-step-done': currentStep > n }">
                  <span v-if="currentStep <= n" class="asistente-dot-number">{{ n }}</span>
                  <svg v-else class="asistente-dot-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
                <span class="asistente-step-label-mini">{{ ['Datos', 'Club', 'Confirmar'][n - 1] }}</span>
              </div>
              <div class="asistente-connector-lines">
                <div class="asistente-connector" :class="{ 'asistente-connector-filled': currentStep > 1 }"></div>
                <div class="asistente-connector" :class="{ 'asistente-connector-filled': currentStep > 2 }"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="asistente-workspace-divider"></div>

        <div class="modal-body asistente-register-body">
          <transition name="asistente-fade">
            <div v-if="error" class="asistente-error-banner" role="alert">
              <span class="asistente-banner-icon" aria-hidden="true">!</span>
              <span>{{ error }}</span>
              <button type="button" class="asistente-banner-dismiss" aria-label="Cerrar aviso" @click="error = ''">×</button>
            </div>
          </transition>

          <transition name="asistente-step-slide" mode="out-in">
            <div v-if="currentStep === 1" key="paso-1" class="asistente-form-step-panel">
              <div class="asistente-step-content-grid">
                <aside class="asistente-preview-col" aria-hidden="true">
                  <div class="asistente-preview-card">
                    <div class="asistente-preview-icon">
                      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5">
                        <circle cx="24" cy="17" r="9"/>
                        <path d="M7 42C7 33.1634 14.1634 26 23 26C31.8366 26 39 33.1634 39 42" stroke-linecap="round"/>
                      </svg>
                    </div>
                    <strong>{{ nombreVista || 'Nombre del alumno' }}</strong>
                    <span class="asistente-preview-pill asistente-pill-primary">{{ form.control || 'Número de control' }}</span>
                    <p>{{ form.carrera || 'Selecciona la carrera del alumno.' }}</p>
                    <div class="asistente-preview-cupo"><span>Semestre</span><strong>{{ form.semestre || '—' }}</strong></div>
                  </div>
                </aside>

                <div class="asistente-fields-col">
                  <div class="asistente-section-header">
                    <h3 class="asistente-section-title">Datos del alumno</h3>
                    <span class="asistente-section-badge">Paso 1 de 3</span>
                  </div>
                  <div class="asistente-form-grid">
                    <div class="asistente-form-field asistente-field-full">
                      <label class="asistente-field-label" for="alumno-nombre">Nombre(s) <span class="asistente-required">*</span></label>
                      <input id="alumno-nombre" v-model="form.nombre" class="asistente-field-input" type="text" placeholder="Nombre(s)" spellcheck="true" lang="es-MX" autocomplete="off" autocorrect="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" @input="soloTexto('nombre')" />
                    </div>
                    <div class="asistente-form-field asistente-field-full">
                      <label class="asistente-field-label" for="alumno-paterno">Apellido paterno <span class="asistente-required">*</span></label>
                      <input id="alumno-paterno" v-model="form.apellidoP" class="asistente-field-input" type="text" placeholder="Apellido paterno" spellcheck="true" lang="es-MX" autocomplete="off" autocorrect="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" @input="soloTexto('apellidoP')" />
                    </div>
                    <div class="asistente-form-field asistente-field-full">
                      <label class="asistente-field-label" for="alumno-materno">Apellido materno</label>
                      <input id="alumno-materno" v-model="form.apellidoM" class="asistente-field-input" type="text" placeholder="Apellido materno" spellcheck="true" lang="es-MX" autocomplete="off" autocorrect="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" @input="soloTexto('apellidoM')" />
                    </div>
                    <div class="asistente-form-field">
                      <label class="asistente-field-label" for="alumno-carrera">Carrera</label>
                      <select id="alumno-carrera" v-model="form.carrera" class="asistente-field-input" spellcheck="true" lang="es-MX" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other">
                        <option disabled value="">Selecciona carrera</option>
                        <option v-for="c in carrerasDisponibles" :key="c.id" :value="c.nombre">{{ c.nombre }}</option>
                      </select>
                    </div>
                    <div class="asistente-form-field">
                      <label class="asistente-field-label" for="alumno-semestre">Semestre</label>
                      <select id="alumno-semestre" v-model="form.semestre" class="asistente-field-input">
                        <option disabled value="">Selecciona semestre</option>
                        <option v-for="s in semestresOrdenados" :key="s.id || s.numero || s" :value="s.numero || s">{{ s.numero || s }}</option>
                      </select>
                    </div>
                    <div class="asistente-form-field">
                      <label class="asistente-field-label" for="alumno-control">Número de control (8 dígitos) <span class="asistente-required">*</span></label>
                      <input id="alumno-control" v-model="form.control" class="asistente-field-input" type="text" inputmode="numeric" maxlength="8" placeholder="Número de control (8 dígitos)" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" @input="alertaNumerica('control')" @blur="limpiarNumerico('control')" />
                    </div>
                    <div class="asistente-form-field">
                      <label class="asistente-field-label" for="alumno-telefono">Teléfono</label>
                      <input id="alumno-telefono" v-model="form.telefono" class="asistente-field-input" type="text" inputmode="numeric" placeholder="Teléfono" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" @input="alertaNumerica('telefono')" @blur="limpiarNumerico('telefono')" />
                    </div>
                  </div>
                  <div class="asistente-info-banner">
                    <span aria-hidden="true">i</span>
                    <p>El número de control debe tener 8 dígitos. Revisa los datos antes de continuar.</p>
                  </div>
                </div>
              </div>
            </div>

            <div v-else-if="currentStep === 2" key="paso-2" class="asistente-form-step-panel">
              <div class="asistente-centered-content">
                <div class="asistente-section-header centered">
                  <h3 class="asistente-section-title">Selecciona club</h3>
                  <span class="asistente-section-badge">Paso 2 de 3</span>
                </div>
                <SelectorClub :clubs="clubs" :model-value="form.clubId" :solo-con-cupo="true" @update:model-value="form.clubId = $event" />
                <p class="asistente-step-hint">El club seleccionado es el que aparecerá en las listas, asistencias y constancias del alumno.</p>
              </div>
            </div>

            <div v-else key="paso-3" class="asistente-form-step-panel">
              <div class="asistente-summary-center">
                <div class="asistente-summary-icon">
                  <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="4" y="4" width="48" height="48" rx="12" ry="12"/>
                    <path d="M20 28L24 32L36 20" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </div>
                <h3 class="asistente-summary-title">Confirmar registro</h3>
                <p class="asistente-summary-subtitle">Revisa los datos antes de continuar</p>
                <div class="asistente-summary-cards">
                  <div class="asistente-summary-card"><span class="asistente-summary-label">Nombre completo</span><span class="asistente-summary-value">{{ nombreVista || '—' }}</span></div>
                  <div class="asistente-summary-card"><span class="asistente-summary-label">Número de control</span><span class="asistente-summary-value asistente-code-style">{{ form.control || '—' }}</span></div>
                  <div class="asistente-summary-card"><span class="asistente-summary-label">Carrera y semestre</span><span class="asistente-summary-value">{{ form.carrera || '—' }} · {{ form.semestre || '—' }}</span></div>
                  <div class="asistente-summary-card"><span class="asistente-summary-label">Teléfono</span><span class="asistente-summary-value">{{ form.telefono || '—' }}</span></div>
                  <div class="asistente-summary-card asistente-field-full"><span class="asistente-summary-label">Club asignado</span><span class="asistente-summary-value">{{ clubSeleccionado ? clubSeleccionado.nombre : '—' }}</span></div>
                </div>
                <div class="asistente-summary-footer"><p>Al confirmar, el alumno quedará registrado en el club seleccionado.</p></div>
              </div>
            </div>
          </transition>
        </div>

        <div class="asistente-register-footer">
          <button v-if="currentStep > 1" type="button" class="asistente-footer-btn asistente-back-btn" @click="prevStep">
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4L5 9L11 14" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Atrás
          </button>
          <span v-else></span>
          <button type="button" class="asistente-cancel-link" @click="cerrar">Cancelar</button>
          <button v-if="currentStep < 3" type="button" class="asistente-footer-btn asistente-next-btn" @click="nextStep">
            Continuar
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4L13 9L7 14" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button v-else type="button" class="asistente-footer-btn asistente-confirm-btn" :disabled="loading" @click="guardar">
            <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="9" r="7.5"/><path d="M6.25 9L7.75 10.5L11.75 6.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            {{ loading ? 'Guardando…' : 'Confirmar registro' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="mensaje" class="toast-local success" role="status">{{ mensaje }}</div>
  </div>
</template>
<script>
import { createAlumno, getCarreras, getSemestres } from '../servicios/api';
import SelectorClub from './SelectorClub.vue';

const nuevoFormulario = () => ({ nombre: '', apellidoP: '', apellidoM: '', carrera: '', semestre: '', control: '', telefono: '', clubId: '' });

export default {
  name: 'AgregarAlumno',
  components: { SelectorClub },
  props: {
    clubs: { type: Array, default: () => [] },
    carreras: { type: Array, default: () => [] },
    semestres: { type: Array, default: () => [] },
    disabled: Boolean
  },
  emits: ['add-alumno', 'request-reload-alumnos'],
  data() {
    return {
      form: nuevoFormulario(),
      carrerasLocales: [],
      semestresLocales: [],
      showAddModal: false,
      loading: false,
      error: '',
      mensaje: '',
      currentStep: 1
    };
  },
  watch: {
    carreras: { immediate: true, handler(v) { if (Array.isArray(v) && v.length) this.carrerasLocales = [...v]; } },
    semestres: { immediate: true, handler(v) { if (Array.isArray(v) && v.length) this.semestresLocales = [...v]; } }
  },
  computed: {
    semestresOrdenados() {
      const src = (this.semestresLocales?.length ? this.semestresLocales : this.semestres) || [];
      return [...src].sort((a,b)=>Number(a.numero||a)-Number(b.numero||b));
    },
    carrerasDisponibles() {
      return (this.carrerasLocales?.length ? this.carrerasLocales : this.carreras) || [];
    },
    clubSeleccionado() {
      return (this.clubs || []).find(c => String(c.id ?? c.nombre) === String(this.form.clubId)) || null;
    },
    nombreVista() {
      return [this.form.apellidoP, this.form.apellidoM, this.form.nombre].filter(Boolean).join(' ');
    }
  },
  async mounted() {
    await this.cargarCatalogos();
  },
  methods: {
    async cargarCatalogos() {
      try {
        const [carreras, semestres] = await Promise.all([
          getCarreras().catch(() => []),
          getSemestres().catch(() => [])
        ]);
        if (Array.isArray(carreras) && carreras.length) this.carrerasLocales = carreras;
        else if (!this.carrerasLocales.length && Array.isArray(this.carreras) && this.carreras.length) this.carrerasLocales = [...this.carreras];
        if (Array.isArray(semestres) && semestres.length) this.semestresLocales = semestres;
        else if (!this.semestresLocales.length && Array.isArray(this.semestres) && this.semestres.length) this.semestresLocales = [...this.semestres];
      } catch (_) {
        if (!this.carrerasLocales.length && Array.isArray(this.carreras)) this.carrerasLocales = [...this.carreras];
        if (!this.semestresLocales.length && Array.isArray(this.semestres)) this.semestresLocales = [...this.semestres];
      }
    },
    async abrir() {
      this.form = nuevoFormulario();
      this.error = '';
      this.mensaje = '';
      this.currentStep = 1;
      this.showAddModal = true;
      await this.cargarCatalogos();
    },
    cerrar() {
      if (!this.loading) this.showAddModal = false;
    },
    soloTexto(campo) {
      this.form[campo] = (this.form[campo] || '').replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]/g, '').replace(/\s+/g, ' ').trimStart().split(' ').map(p => p ? p[0].toUpperCase() + p.slice(1).toLowerCase() : '').join(' ').trimEnd();
      if (this.error === 'Este campo es solo numérico') this.error = '';
    },
    alertaNumerica(campo) {
      if (/[^\d]/.test(this.form[campo] || '')) {
        this.error = 'Este campo es solo numérico';
      } else if (this.error === 'Este campo es solo numérico') {
        this.error = '';
      }
    },
    limpiarNumerico(campo) {
      this.form[campo] = (this.form[campo] || '').replace(/\D/g, '');
      if (this.error === 'Este campo es solo numérico') this.error = '';
    },
    validarPaso(paso) {
      if (paso === 1) {
        if (!this.form.nombre.trim()) return 'Escribe el nombre del alumno.';
        if (!this.form.apellidoP.trim()) return 'Escribe el apellido paterno.';
        if (!this.form.carrera) return 'Selecciona la carrera del alumno.';
        if (!this.form.semestre) return 'Selecciona el semestre del alumno.';
        if (!/^\d{8}$/.test(this.form.control)) return 'El número de control debe tener 8 dígitos.';
        if (/[^\d]/.test(this.form.telefono || '')) return 'Este campo es solo numérico';
        if (!/^\d{7,15}$/.test(this.form.telefono || '')) return 'Escribe un teléfono de 7 a 15 dígitos.';
        return '';
      }
      if (paso === 2) return this.clubSeleccionado ? '' : 'Selecciona el club del alumno.';
      return '';
    },
    nextStep() {
      const error = this.validarPaso(this.currentStep);
      if (error) {
        this.error = error;
        return;
      }
      this.error = '';
      if (this.currentStep < 3) this.currentStep += 1;
    },
    prevStep() {
      this.error = '';
      if (this.currentStep > 1) this.currentStep -= 1;
    },
    async guardar() {
      if (this.loading) return;
      this.error = '';
      for (const paso of [1, 2]) {
        const error = this.validarPaso(paso);
        if (error) {
          this.currentStep = paso;
          this.error = error;
          return;
        }
      }
      this.loading = true;
      try {
        const id_club = Number(this.clubSeleccionado.id ?? this.clubSeleccionado.nombre);
        const saved = await createAlumno({
          nombre: this.form.nombre,
          apellidoP: this.form.apellidoP,
          apellidoM: this.form.apellidoM,
          numeroControl: this.form.control,
          telefono: this.form.telefono || null,
          carrera_id: this.carrerasDisponibles.find(c => c.nombre === this.form.carrera)?.id || null,
          semestre_id: this.form.semestre ? Number(this.form.semestre) : null,
          id_club: Number.isFinite(id_club) ? id_club : this.clubSeleccionado.nombre
        });
        this.$emit('add-alumno', {
          id: saved.id,
          nombre: saved.nombre,
          apellidoP: saved.apellidoP,
          apellidoM: saved.apellidoM,
          carrera: this.form.carrera,
          semestre: this.form.semestre,
          control: saved.numeroControl,
          telefono: saved.telefono,
          club: this.clubSeleccionado.nombre
        }, 'Usuario Oficina');
        this.$emit('request-reload-alumnos');
        this.showAddModal = false;
        this.mensaje = 'Alumno registrado. Puedes consultarlo en Alumnos registrados.';
      } catch (e) {
        this.error = e.message || 'Error al registrar alumno';
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>
<style scoped src="./AsistenteRegistro.css"></style>
<style scoped>
.modal-backdrop { position: fixed; inset: 0; background: rgba(15, 23, 42, .55); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 12px; }
.modal-card { width: min(1040px, 96%); max-height: calc(100dvh - 24px); overflow-y: auto; }
.asistente-register-body { max-height: calc(100dvh - 260px); overflow-y: auto; }
.toast-local { position: fixed; right: 12px; bottom: 12px; padding: 10px 14px; border-radius: 6px; color: #fff; z-index: 2100; }
.toast-local.success { background: #2f855a; }
@media (max-width: 700px) {
  .asistente-register-body { max-height: calc(100dvh - 230px); }
  .modal-card { width: calc(100vw - 16px); }
}
</style>
