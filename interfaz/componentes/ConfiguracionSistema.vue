<template>
  <section class="school-panel">
    <div class="asistente-page-header">
      <div>
        <h3>Configuración del sistema</h3>
        <p class="text-muted">Administra las carreras y semestres que se usan en los registros del sistema.</p>
      </div>
    </div>

    <AvisoGuardado :mensaje="mensaje" @cerrar="mensaje=''" />
    <AvisoGuardado :mensaje="error" :fallo="true" @cerrar="error=''" />

    <div class="row g-4">
      <div class="col-lg-7">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
              <h4 class="h5 mb-0">Carreras</h4>
              <button type="button" class="btn btn-primary btn-sm" @click="abrirCarrera()">Agregar carrera</button>
            </div>
            <div class="table-responsive">
              <table class="table align-middle mb-0">
                <thead><tr><th>Nombre</th><th>Abreviatura</th><th class="text-end">Acciones</th></tr></thead>
                <tbody>
                  <tr v-for="c in carrerasLocales" :key="c.id">
                    <td>{{ c.nombre }}</td>
                    <td>{{ c.abreviatura }}</td>
                    <td class="text-end">
                      <button type="button" class="btn btn-outline-primary btn-sm me-2" @click="abrirCarrera(c)">Editar</button>
                      <button type="button" class="btn btn-outline-danger btn-sm" @click="eliminarCarrera(c)">Eliminar</button>
                    </td>
                  </tr>
                  <tr v-if="!carrerasLocales.length"><td colspan="3" class="text-muted text-center py-4">No hay carreras registradas.</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-5">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap">
              <h4 class="h5 mb-0">Semestres</h4>
              <button type="button" class="btn btn-primary btn-sm" @click="abrirSemestre()">Agregar semestre</button>
            </div>
            <div class="table-responsive">
              <table class="table align-middle mb-0">
                <thead><tr><th>Semestre</th><th class="text-end">Acciones</th></tr></thead>
                <tbody>
                  <tr v-for="s in semestresLocales" :key="s.id">
                    <td>{{ s.numero }}</td>
                    <td class="text-end">
                      <button type="button" class="btn btn-outline-primary btn-sm me-2" @click="abrirSemestre(s)">Editar</button>
                      <button type="button" class="btn btn-outline-danger btn-sm" @click="eliminarSemestre(s)">Eliminar</button>
                    </td>
                  </tr>
                  <tr v-if="!semestresLocales.length"><td colspan="2" class="text-muted text-center py-4">No hay semestres registrados.</td></tr>
                </tbody>
              </table>
            </div>
            <p class="small text-muted mt-3 mb-0">Solo se permiten semestres del 1 al 9.</p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="modalCarrera" class="modal-backdrop" @click.self="modalCarrera=false">
      <div class="modal-card modal-card-sm" role="dialog" aria-modal="true" aria-label="Formulario de carrera">
        <h5 class="mb-3">{{ formCarrera.id ? 'Editar carrera' : 'Agregar carrera' }}</h5>
        <label class="form-label" for="cfg-carrera-nombre">Nombre</label>
        <input id="cfg-carrera-nombre" v-model="formCarrera.nombre" class="form-control mb-3" maxlength="100" spellcheck="true" lang="es-MX" autocomplete="off" autocorrect="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" />
        <label class="form-label" for="cfg-carrera-abrev">Abreviatura</label>
        <input id="cfg-carrera-abrev" v-model="formCarrera.abreviatura" class="form-control mb-3" maxlength="20" spellcheck="true" lang="es-MX" autocomplete="off" autocorrect="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" />
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-outline-secondary" @click="modalCarrera=false">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="ocupado" @click="guardarCarrera">Guardar</button>
        </div>
      </div>
    </div>

    <div v-if="modalSemestre" class="modal-backdrop" @click.self="modalSemestre=false">
      <div class="modal-card modal-card-sm" role="dialog" aria-modal="true" aria-label="Formulario de semestre">
        <h5 class="mb-3">{{ formSemestre.id ? 'Editar semestre' : 'Agregar semestre' }}</h5>
        <label class="form-label" for="cfg-semestre-numero">Número de semestre</label>
        <input id="cfg-semestre-numero" v-model.number="formSemestre.numero" type="number" min="1" max="9" step="1" class="form-control mb-2" />
        <p class="small text-muted mb-3">Valor permitido: del 1 al 9.</p>
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-outline-secondary" @click="modalSemestre=false">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="ocupado" @click="guardarSemestre">Guardar</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import AvisoGuardado from './AvisoGuardado.vue';
import { createCarrera, createSemestre, deleteCarrera, deleteSemestre, getCarreras, getSemestres, updateCarrera, updateSemestre } from '../servicios/api';

export default { components: { AvisoGuardado },
  name: 'ConfiguracionSistema',
  props: {
    carreras: { type: Array, default: () => [] },
    semestres: { type: Array, default: () => [] }
  },
  emits: ['catalogos-actualizados'],
  data() {
    return {
      carrerasLocales: [],
      semestresLocales: [],
      modalCarrera: false,
      modalSemestre: false,
      formCarrera: { id: null, nombre: '', abreviatura: '' },
      formSemestre: { id: null, numero: 1 },
      ocupado: false,
      mensaje: '',
      error: ''
    };
  },
  watch: {
    carreras: { immediate: true, handler(v) { this.carrerasLocales = Array.isArray(v) ? [...v] : []; } },
    semestres: { immediate: true, handler(v) { this.semestresLocales = Array.isArray(v) ? [...v] : []; } }
  },
  async mounted() {
    if (!this.carrerasLocales.length || !this.semestresLocales.length) {
      try { await this.recargar(); } catch (_) {}
    }
  },
  methods: {
    async recargar() {
      const [carreras, semestres] = await Promise.all([getCarreras(), getSemestres()]);
      this.carrerasLocales = Array.isArray(carreras) ? carreras : [];
      this.semestresLocales = Array.isArray(semestres) ? semestres : [];
      this.$emit('catalogos-actualizados', { carreras: this.carrerasLocales, semestres: this.semestresLocales });
    },
    abrirCarrera(c = null) {
      this.error = ''; this.mensaje = '';
      this.formCarrera = c ? { id: c.id, nombre: c.nombre, abreviatura: c.abreviatura } : { id: null, nombre: '', abreviatura: '' };
      this.modalCarrera = true;
    },
    abrirSemestre(s = null) {
      this.error = ''; this.mensaje = '';
      const existentes = new Set(this.semestresLocales.map(x => Number(x.numero)));
      let sugerido = 1;
      for (let i = 1; i <= 9; i += 1) { if (!existentes.has(i)) { sugerido = i; break; } }
      this.formSemestre = s ? { id: s.id, numero: Number(s.numero) } : { id: null, numero: sugerido };
      this.modalSemestre = true;
    },
    async guardarCarrera() {
      this.ocupado = true; this.error = ''; this.mensaje = '';
      try {
        const payload = { nombre: String(this.formCarrera.nombre || '').trim(), abreviatura: String(this.formCarrera.abreviatura || '').trim() };
        if (!payload.nombre || !payload.abreviatura) { this.error = 'Nombre y abreviatura son obligatorios.'; return; }
        if (this.formCarrera.id) await updateCarrera(this.formCarrera.id, payload);
        else await createCarrera(payload);
        this.modalCarrera = false;
        this.mensaje = this.formCarrera.id ? 'Carrera actualizada.' : 'Carrera agregada.';
        await this.recargar();
      } catch (e) { this.error = e.message || 'No se pudo guardar la carrera.'; }
      finally { this.ocupado = false; }
    },
    async guardarSemestre() {
      this.ocupado = true; this.error = ''; this.mensaje = '';
      try {
        const numero = Number(this.formSemestre.numero);
        if (!Number.isInteger(numero) || numero < 1 || numero > 9) {
          this.error = 'El semestre debe ser un número entero entre 1 y 9.';
          return;
        }
        const payload = { numero };
        if (this.formSemestre.id) await updateSemestre(this.formSemestre.id, payload);
        else await createSemestre(payload);
        this.modalSemestre = false;
        this.mensaje = this.formSemestre.id ? 'Semestre actualizado.' : 'Semestre agregado.';
        await this.recargar();
      } catch (e) { this.error = e.message || 'No se pudo guardar el semestre.'; }
      finally { this.ocupado = false; }
    },
    async eliminarCarrera(c) {
      if (!confirm(`¿Eliminar la carrera "${c.nombre}"?`)) return;
      this.error = ''; this.mensaje = '';
      try { await deleteCarrera(c.id); this.mensaje = 'Carrera eliminada.'; await this.recargar(); }
      catch (e) { this.error = e.message || 'No se pudo eliminar la carrera.'; }
    },
    async eliminarSemestre(s) {
      if (!confirm(`¿Eliminar el semestre ${s.numero}?`)) return;
      this.error = ''; this.mensaje = '';
      try { await deleteSemestre(s.id); this.mensaje = 'Semestre eliminado.'; await this.recargar(); }
      catch (e) { this.error = e.message || 'No se pudo eliminar el semestre.'; }
    }
  }
};
</script>

<style scoped>
.modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 16px; }
.modal-card { width: min(560px, 100%); background: #fff; border-radius: 18px; padding: 24px; box-shadow: 0 20px 60px rgba(15,23,42,.18); }
.modal-card-sm { width: min(480px, 100%); }
</style>
