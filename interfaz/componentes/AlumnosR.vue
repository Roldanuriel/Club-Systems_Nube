<template>
  <div class="modern-records students-page">
    <h3>Alumnos registrados</h3>

<div class="student-search">
      <input v-model="textoBusqueda" type="search" placeholder="Nombre o número de control" @keyup.enter="buscarAlumno" />
      <button class="btn btn-primary" @click="buscarAlumno">Buscar</button>
      <button v-if="busquedaAplicada" class="btn btn-light" @click="limpiarBusqueda">Mostrar todos</button>
    </div>

    <div class="registered-table-scroll">
    <table class="table registered-table">
      <thead>
        <tr>
          <th class="col-nombre">Nombre completo</th>
          <th class="col-carrera">Carrera</th>
          <th class="col-sem">Semestre</th>
          <th class="col-control">Número de control</th>
          <th class="col-tel">Teléfono</th>
          <th class="col-club">Club</th>
          <th class="col-opciones">Opciones elegidas</th>
          <th class="col-acciones">Acciones</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(alumno, index) in alumnosFiltrados" :key="alumno.id || alumno.control || index">
          <td class="col-nombre">{{ nombreCompleto(alumno) }}</td>
          <td class="col-carrera" :title="alumno.carrera">{{ displayCarrera(alumno.carrera) }}</td>
          <td class="col-sem">{{ alumno.semestre }}</td>
          <td class="col-control">{{ alumno.control }}</td>
          <td class="col-tel">{{ alumno.telefono }}</td>
          <td class="col-club">{{ alumno.club }}</td>
          <td class="col-opciones">
            <span v-if="!(alumno.opciones || []).length">—</span>
            <ol v-else class="chosen-options"><li v-for="opcion in alumno.opciones" :key="opcion">{{ opcion }}</li></ol>
          </td>
          <td class="col-acciones">
            <div class="actions">
              <button class="btn btn-warning btn-sm" @click="startEdit(indiceOriginal(alumno))">Modificar</button>
              <button v-if="canManage" class="btn btn-danger btn-sm" @click="confirmDelete(indiceOriginal(alumno))">Eliminar</button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
    </div>

    <Teleport to="body">
    <!-- Modal editar (sin Bootstrap) -->
    <div v-if="showEditModal" class="modal-backdrop" @click.self="showEditModal = false">
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-header">
          <h5>Modificar alumno</h5>
          <button class="btn-close" @click="showEditModal = false" aria-label="Cerrar"></button>
        </div>
        <div class="modal-body">
          <div v-if="errorEdit" class="edit-error" role="alert">{{ errorEdit }}</div>
          <div class="grid">
            <input v-model="editForm.nombre" class="input" placeholder="Nombre(s)" @input="soloTextoEdit('nombre')" />
            <input v-model="editForm.apellidoP" class="input" placeholder="Apellido paterno" @input="soloTextoEdit('apellidoP')" />
            <input v-model="editForm.apellidoM" class="input" placeholder="Apellido materno" @input="soloTextoEdit('apellidoM')" />

            <select v-model="editForm.carreraId" class="input">
              <option disabled value="">Selecciona carrera</option>
              <option v-for="c in carreras" :key="c.id" :value="Number(c.id)">{{ c.nombre }}</option>
            </select>

            <select v-model="editForm.semestre" class="input">
              <option disabled value="">Selecciona semestre</option>
              <option v-for="n in 7" :key="n">{{ n }}</option>
            </select>

            <input v-model="editForm.control" maxlength="8" class="input" inputmode="numeric" placeholder="Número de control (8 dígitos)" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" @input="alertaNumericaEdit('control')" @blur="limpiarNumericoEdit('control')" />
            <input v-model="editForm.telefono" class="input" inputmode="numeric" placeholder="Teléfono" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-form-type="other" @input="alertaNumericaEdit('telefono')" @blur="limpiarNumericoEdit('telefono')" />

            <div class="club-selector-wrapper">
              <label class="asistente-field-label">Selecciona club</label>
              <SelectorClub :clubs="clubs" v-model="editForm.clubId" />
            </div>
          </div>
        </div>
        <div class="modal-footer modal-actions">
          <button class="btn btn-light" @click="showEditModal = false">Cancelar</button>
          <button class="btn btn-primary" @click="updateRegistered" :disabled="loading" :aria-busy="loading">{{ loading ? 'Guardando…' : 'Actualizar' }}</button>
        </div>
      </div>
    </div>

    <!-- Confirmación eliminar (sin Bootstrap) -->
    <div v-if="canManage && showDeleteModal" class="modal-backdrop" @click.self="showDeleteModal = false">
      <div class="modal-card">
        <div class="modal-header">
          <h5>Confirmar eliminación</h5>
          <button class="btn-close" @click="showDeleteModal = false" aria-label="Cerrar"></button>
        </div>
        <div class="modal-body">
          <p>¿Seguro que desea eliminar este alumno?</p>
        </div>
        <div class="modal-footer modal-actions">
          <button class="btn btn-light" @click="showDeleteModal = false">Cancelar</button>
          <button class="btn btn-danger" @click="deleteConfirmed">Eliminar</button>
        </div>
      </div>
    </div>

    </Teleport>
    <!-- Mensajes simples -->
    <AvisoGuardado :mensaje="toastMsg" @cerrar="toastMsg = ''" />
    <AvisoGuardado :mensaje="errorMsg" fallo @cerrar="errorMsg = ''" />
  </div>
</template>

<script>
import { updateAlumno, deleteAlumno } from '../servicios/api';
import { nombreCompleto as nombreCompletoTexto } from '../servicios/nombres';
import SelectorClub from './SelectorClub.vue';
import AvisoGuardado from './AvisoGuardado.vue';
export default {
  name: 'AlumnosR',
  components: { SelectorClub, AvisoGuardado },
  props: {
    alumnos: {
      type: Array,
      default: () => []
    },
    clubs: {
      type: Array,
      default: () => []
    },
    carreras: {
      type: Array,
      default: () => []
    },
    canManage: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      editForm: {
        id: null,
        nombre: '',
        apellidoP: '',
        apellidoM: '',
        carrera: '',
        semestre: '',
        control: '',
        telefono: '',
        club: '',
        clubId: ''
      },
      editingIndex: null,
      pendingDeleteIndex: null,
      showEditModal: false,
      showDeleteModal: false,
      loading: false,
      toastMsg: '',
      errorMsg: '',
      errorEdit: '',
      textoBusqueda: '',
      busquedaAplicada: '',
      carreraAlias: {
        'Ingeniería Civil': 'ICIV',
        'Ingeniería Industrial': 'IIND',
        'Ingeniería en Sistemas Computacionales': 'ISC',
        'Ingeniería en Gestión Empresarial': 'ING',
        'Licenciatura en Administración': 'ADMON',
        'Licenciatura en Arquitectura': 'ARQU',
        'Ingeniería en Mecatrónica': 'IMCT'
      }
    };
  },
  computed: {
    semestresOrdenados() { return [...(this.semestres || [])].sort((a,b)=>Number(a.numero||a)-Number(b.numero||b)); },
    alumnosFiltrados() {
      const termino = this.normalizarBusqueda(this.busquedaAplicada);
      if (!termino) return this.alumnos;
      return this.alumnos.filter(alumno => this.normalizarBusqueda(`${alumno.nombre || ''} ${alumno.apellidoP || ''} ${alumno.apellidoM || ''} ${alumno.control || alumno.numeroControl || ''}`).includes(termino));
    }
  },
  methods: {
    nombreCompleto(persona) {
      return nombreCompletoTexto(persona);
    },
    normalizarBusqueda(valor) {
      return String(valor || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
    },
    buscarAlumno() {
      this.busquedaAplicada = this.textoBusqueda.trim();
    },
    limpiarBusqueda() {
      this.textoBusqueda = '';
      this.busquedaAplicada = '';
    },
    indiceOriginal(alumno) {
      return this.alumnos.indexOf(alumno);
    },
    normalizarTexto(valor) {
      const limpio = (valor || '').replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]/g, '').replace(/\s+/g, ' ').trimStart();
      return limpio.split(' ').map(p => p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : '').join(' ');
    },
    soloTextoEdit(campo) {
      this.editForm[campo] = this.normalizarTexto(this.editForm[campo]);
    },
    normalizarNumeroEdit(valor, campo) {
      const texto = String(valor ?? '').normalize('NFKC');
      return campo === 'telefono' ? texto.replace(/[\s\u200B-\u200D\uFEFF()\-]/g, '') : texto.replace(/[\s\u200B-\u200D\uFEFF]/g, '');
    },
    alertaNumericaEdit(campo) {
      const valor = this.normalizarNumeroEdit(this.editForm[campo], campo);
      const mensaje = campo === 'control' ? 'El número de control solo debe contener números' : 'El teléfono solo debe contener números';
      if (/[^\d]/.test(valor)) this.errorEdit = mensaje;
      else if (this.errorEdit === mensaje || this.errorEdit === 'Este campo es solo numérico') this.errorEdit = '';
    },
    limpiarNumericoEdit(campo) {
      this.editForm[campo] = this.normalizarNumeroEdit(this.editForm[campo], campo);
      this.alertaNumericaEdit(campo);
    },
    showToast(msg) {
      this.toastMsg = msg;

    },
    showError(msg) {
      this.errorMsg = msg;

    },
    displayCarrera(nombre) {
      return this.carreraAlias[nombre] || nombre || '';
    },
    startEdit(index) {
      this.editingIndex = index;
      this.errorEdit = '';
      const a = this.alumnos[index];
      const idClub = a?.clubId ?? a?.club_id ?? null;
      const norm = s => String(s ?? '').trim().toLowerCase();
      const found = idClub != null
        ? this.clubs.find(c => Number(c.id) === Number(idClub))
        : this.clubs.find(c => norm(c.nombre) === norm(a?.club));
      this.editForm = {
        ...a,
        carreraId: Number(a?.carrera_id) || Number(this.carreras.find(c => c.nombre === a?.carrera)?.id) || '',
        apellidoP: a?.apellidoP || '',
        apellidoM: a?.apellidoM || '',
        control: this.normalizarNumeroEdit(a?.control ?? a?.numeroControl, 'control'),
        telefono: this.normalizarNumeroEdit(a?.telefono, 'telefono'),
        clubId: found ? found.id : (idClub ?? ''),
        club: found ? found.nombre : (a?.club || '')
      };
      this.showEditModal = true;
    },
    async updateRegistered() {
      if (this.loading) return;
      this.errorMsg = '';
      this.toastMsg = '';
      if (!this.editForm || !this.editForm.id) {
        return this.showError('Alumno sin id para actualizar');
      }
      for (const campo of ['control', 'telefono']) {
        this.editForm[campo] = this.normalizarNumeroEdit(this.editForm[campo], campo);
        if (/[^\d]/.test(String(this.editForm[campo] ?? ''))) {
          this.errorEdit = campo === 'control' ? 'El número de control solo debe contener números' : 'El teléfono solo debe contener números';
          return;
        }
      }
      if (this.editForm.control && !/^\d{8}$/.test(this.editForm.control)) {
        this.errorEdit = 'El número de control debe tener 8 dígitos';
        return;
      }
      if (this.editForm.telefono && !/^\d{7,15}$/.test(this.editForm.telefono)) {
        this.errorEdit = 'Escribe un teléfono de 7 a 15 dígitos';
        return;
      }
      this.errorEdit = '';
      try {
        this.loading = true;
        const id_club = this.editForm.clubId ? Number(this.editForm.clubId) : null;
        const carObj = Array.isArray(this.carreras) ? this.carreras.find(c => Number(c.id) === Number(this.editForm.carreraId)) : null;
        const carrera_id = Number(this.editForm.carreraId);
        const payload = {
          nombre: this.editForm.nombre,
          apellidoP: this.editForm.apellidoP,
          apellidoM: this.editForm.apellidoM,
          numeroControl: this.editForm.control,
          telefono: this.editForm.telefono || null,
          carrera_id,
          semestre_id: this.editForm.semestre ? Number(this.editForm.semestre) : null,
          id_club
        };
        await updateAlumno(this.editForm.id, payload);
        this.showEditModal = false;
        this.showToast('Alumno actualizado correctamente');
        const clubName = Array.isArray(this.clubs) && id_club ? this.clubs.find(c => Number(c.id) === id_club)?.nombre || this.editForm.club : this.editForm.club;
        this.$emit('update-alumno', {
          index: this.editingIndex,
          alumno: {
            ...this.editForm,
            club: clubName
          }
        }, 'Usuario Oficina');
        this.$emit('request-reload-alumnos');
        this.showEditModal = false;
        this.showToast('Alumno actualizado en BD');
      } catch (e) {
        this.errorEdit = e.message || 'No se pudo actualizar el alumno';
        this.showError(this.errorEdit);
      } finally {
        this.loading = false;
      }
    },
    confirmDelete(index) {
      if (!this.canManage) return;
      this.pendingDeleteIndex = index;
      this.showDeleteModal = true;
    },
    async deleteConfirmed() {
      if (!this.canManage || this.loading) return;
      const alumno = this.alumnos[this.pendingDeleteIndex];
      if (!alumno?.id) return this.showError('Alumno sin identificador para eliminar');
      try {
        this.loading = true;
        await deleteAlumno(alumno.id);
        this.showDeleteModal = false;
        this.$emit('request-reload-alumnos');
        this.showToast('Alumno eliminado correctamente');
      } catch (error) {
        this.showError(error.message || 'No se pudo eliminar el alumno');
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>

<style scoped>
.toolbar {
  display: flex; justify-content: flex-start; align-items: center; margin: 12px 0;
}
.table {
  width: 100%; border-collapse: collapse; background: #fff; table-layout: fixed;
}
.table th, .table td { border: 1px solid #ddd; padding: 8px; }
.table thead th { background: #e3f2fd; text-align: left; }
.registered-table-scroll { width: 100%; max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
.registered-table { min-width: 1310px; }
.students-page .registered-table th { white-space: normal; line-height: 1.4; }
.registered-table th { vertical-align: bottom; overflow-wrap: normal; word-break: normal; }
.student-search { display: flex; gap: 8px; margin: 0 0 16px; }
.student-search input { flex: 1; min-width: 180px; padding: 9px 12px; border: 1px solid #cbd5e1; border-radius: 7px; outline: none; }
.student-search input:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(76,56,255,.12); }

.btn { padding: 6px 12px; border-radius: 6px; border: 1px solid #999; background: #f5f5f5; cursor: pointer; }
.btn-primary { background: #1976d2; color: #fff; border-color: #1976d2; }
.btn-light { background: #fafafa; color: #333; border-color: #ddd; }
.btn-danger { background: #d32f2f; color: #fff; border-color: #d32f2f; }
.btn-warning { background: #f9a825; color: #fff; border-color: #f9a825; }
.btn-sm { padding: 4px 10px; font-size: 0.875rem; }
.btn:disabled { opacity: .6; cursor: not-allowed; }
.btn:hover { filter: brightness(0.95); }
.btn-close { border: none; background: transparent; font-size: 22px; line-height: 1; cursor: pointer; }

.edit-error { margin-bottom: 10px; padding: 8px 10px; border: 1px solid #f3c2c2; border-radius: 6px; background: #fff5f5; color: #b42318; font-size: .85rem; }
.input { padding: 8px; border: 1px solid #ccc; border-radius: 4px; min-width: 0; }
.grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.club-selector-wrapper { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 8px; }
.club-selector-wrapper > label { font-size: 0.8rem; font-weight: 600; color: #2b466e; }

.modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.5); display: flex; align-items: center; justify-content: center; z-index: 2000; }
.modal-card { max-height: calc(100vh - 24px); max-height: calc(100dvh - 24px); overflow: hidden; min-height: 0; width: min(800px, calc(100% - 24px)); background: #fff; border-radius: 8px; box-shadow: 0 10px 30px rgba(0,0,0,.2); display: flex; flex-direction: column; }
.modal-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; border-bottom: 1px solid #eee; }
.modal-body { padding: 14px; flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-gutter: stable; }
.modal-header, .modal-footer { flex: 0 0 auto; background: #fff; }
.modal-footer { padding: 10px 14px; display: flex; justify-content: flex-end; border-top: 1px solid #eee; }
.modal-actions { gap: 10px; }

.toast-local { position: fixed; right: 12px; bottom: 12px; padding: 10px 14px; border-radius: 6px; color: #fff; z-index: 2100; }
.toast-local.success { background: #43a047; }
.toast-local.error { background: #e53935; }
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.actions .btn {
  min-width: 88px;
  white-space: nowrap;
  text-align: center;
}
.col-nombre { width: 230px; }
.col-carrera { width: 100px; }
.col-sem { width: 110px; text-align: center; }
.col-control { width: 155px; }
.col-tel { width: 145px; }
.col-club { width: 180px; }
.col-opciones { width: 250px; }
.col-acciones { width: 140px; }
.registered-table td { white-space: normal; overflow-wrap: anywhere; }
.registered-table .col-control, .registered-table .col-tel { white-space: nowrap; }
.chosen-options { margin: 0; padding-left: 22px; font-size: .88rem; line-height: 1.5; }
.chosen-options li + li { margin-top: 6px; }

@media (max-width: 1200px) {
  .actions {
    flex-direction: column;
    align-items: stretch;
  }
  .actions .btn {
    width: 100%;
  }
}
@media (max-width: 900px) {
  .toolbar { flex-wrap: wrap; gap: 10px; }

  .modal-card { width: calc(100% - 24px); }
}
@media (max-width: 576px) {
  .student-search { flex-wrap: wrap; }
  .student-search input { flex-basis: 100%; }

  .grid { grid-template-columns: 1fr; }
  .modal-footer { flex-wrap: wrap; gap: 8px; }
  .modal-footer .btn { flex: 1 1 120px; }
}
</style>
