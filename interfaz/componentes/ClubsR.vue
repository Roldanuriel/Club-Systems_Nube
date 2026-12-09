<template>
  <div>
    <h3 v-if="!modalOnly">Clubs registrados</h3>
    <div v-if="!modalOnly" class="d-flex justify-content-between align-items-center my-3">
      <div>
        <button v-if="canManage" class="btn btn-success me-2" @click="openModal">Agregar club</button>
        <button class="btn btn-outline-secondary" @click="$emit('refresh')" title="Refrescar lista">
          <i class="bi bi-arrow-clockwise"></i> Refrescar
        </button>
      </div>
    </div>

    <div v-if="!modalOnly && clubs && clubs.length">
      <table class="table table-bordered table-striped align-middle">
        <thead class="table-primary">
          <tr>
            <th>Nombre</th>
            <th>Tipo</th>
            <th>Descripción</th>
            <th>Cupo</th>
            <th>Ocupados</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <!-- Usamos clubsConOcupados en lugar de clubs -->
          <tr v-for="(club, index) in clubsVisibles" :key="(club.id || club.nombre) + '-' + index">
            <td>{{ club.nombre }} <span v-if="club.extemporaneo" class="badge bg-warning text-dark ms-1">Extemporáneo</span></td>
            <td>
              <span :class="['badge', club.tipo === 'DEPORTIVO' ? 'bg-primary' : 'bg-secondary']">
                {{ club.tipo || 'CULTURAL' }}
              </span>
            </td>
            <td>{{ club.descripcion }}</td>
            <td>{{ club.cupo }}</td>
            <td>{{ club.ocupados }}</td>
            <td>
              <button class="btn btn-outline-primary btn-sm me-2" @click="verAsistencias(club)">Ver lista y asistencias</button>
              <button v-if="canManage" class="btn btn-warning btn-sm me-2" @click="startEdit(club)">Editar</button>
              <button v-if="canManage" class="btn btn-danger btn-sm" @click="confirmDelete(club)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else-if="!modalOnly" class="text-muted">No hay clubs registrados.</p>

    <div v-if="!modalOnly && clubsExtemporaneos.length" class="mt-4">
      <h4 class="h5 mb-3">Clubes extemporáneos</h4>
      <table class="table table-bordered table-striped align-middle">
        <thead class="table-warning">
          <tr><th>Nombre</th><th>Tipo</th><th>Descripción</th><th>Cupo</th><th>Ocupados</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          <tr v-for="club in clubsExtemporaneos" :key="'ext-'+(club.id||club.nombre)">
            <td>{{ club.nombre }} <span class="badge bg-warning text-dark ms-1">Extemporáneo</span></td>
            <td><span :class="['badge', club.tipo === 'DEPORTIVO' ? 'bg-primary' : 'bg-secondary']">{{ club.tipo || 'CULTURAL' }}</span></td>
            <td>{{ club.descripcion }}</td><td>{{ club.cupo }}</td><td>{{ club.ocupados }}</td>
            <td>
              <button class="btn btn-outline-primary btn-sm me-2" @click="verAsistencias(club)">Ver lista y asistencias</button>
              <button v-if="canManage" class="btn btn-warning btn-sm me-2" @click="startEdit(club)">Editar</button>
              <button v-if="canManage" class="btn btn-danger btn-sm" @click="confirmDelete(club)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="!modalOnly && clubSeleccionado" class="card border-0 shadow-sm mt-4">
      <div class="card-header text-white d-flex justify-content-between align-items-center" style="background:var(--brand)">
        <strong>{{ clubSeleccionado.nombre }} — Lista y asistencias · Monitor(a): {{ monitorClub(clubSeleccionado) }}</strong>
        <button class="btn btn-sm btn-light" @click="clubSeleccionado = null">Cerrar</button>
      </div>
      <div class="card-body">
        <div v-if="cargandoDetalle" class="text-center py-3">Cargando asistencias...</div>
        <div v-else-if="errorDetalle" class="alert alert-danger mb-0">{{ errorDetalle }}</div>
        <div v-else class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead><tr><th>Alumno</th><th>Número de control</th><th v-for="fecha in detalleClub.fechas" :key="fecha" class="text-center">{{ fechaCorta(fecha) }}</th><th class="text-center">Faltas</th></tr></thead>
            <tbody>
              <tr v-for="alumno in detalleClub.alumnos" :key="alumno.id"><td>{{ nombreAlumno(alumno) }}</td><td>{{ alumno.numeroControl }}</td><td v-for="fecha in detalleClub.fechas" :key="fecha" class="text-center"><span :class="asistio(alumno.id, fecha) ? 'text-success' : 'text-danger'">{{ asistio(alumno.id, fecha) ? '✓' : '✕' }}</span></td><td class="text-center fw-bold">{{ faltasAlumno(alumno.id) }}</td></tr>
              <tr v-if="!detalleClub.alumnos.length"><td :colspan="detalleClub.fechas.length + 3" class="text-center text-muted py-4">No hay alumnos inscritos en este club.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Modal agregar/editar: flujo de registro unificado -->
    <div class="modal fade asistente-register-modal" id="modalClubsR" tabindex="-1" aria-labelledby="asistente-register-title">
      <div class="modal-dialog modal-dialog-centered modal-xl">
        <div class="modal-content asistente-editor">
          <template v-if="!confirmarEdicion">
            <div class="modal-header asistente-register-header">
              <div class="asistente-header-left">
                <div class="asistente-logo-mark" aria-hidden="true">
                  <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="16" cy="10" r="5" stroke="currentColor" stroke-width="2"/>
                    <path d="M6 28C6 23.0294 10.0294 19 15 19C19.9706 19 24 23.0294 24 28" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="24" cy="8" r="1.5" fill="currentColor" opacity="0.4"/>
                    <circle cx="8" cy="8" r="1.5" fill="currentColor" opacity="0.4"/>
                  </svg>
                </div>
                <div class="asistente-header-text">
                  <h5 class="modal-title" id="asistente-register-title">{{ editingIndex === null ? 'Registro de Club' : 'Editar Club' }}</h5>
                  <p class="asistente-header-subtitle">Sistema de Gestión de Clubes Estudiantiles</p>
                </div>
              </div>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button>

              <div class="asistente-step-navigation" aria-label="Progreso del registro">
                <div class="asistente-step-track">
                  <div v-for="n in 3" :key="n" class="asistente-step-dot-wrapper">
                    <div class="asistente-step-dot" :class="{ 'asistente-step-current': currentStep === n, 'asistente-step-done': currentStep > n }">
                      <span v-if="currentStep <= n" class="asistente-dot-number">{{ n }}</span>
                      <svg v-else class="asistente-dot-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </div>
                    <span class="asistente-step-label-mini">{{ ['Tipo', 'Detalles', 'Confirmar'][n - 1] }}</span>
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
                <div v-if="formError" class="asistente-error-banner" role="alert">
                  <span class="asistente-banner-icon" aria-hidden="true">!</span>
                  <span>{{ formError }}</span>
                  <button type="button" class="asistente-banner-dismiss" @click="formError = ''" aria-label="Cerrar aviso">×</button>
                </div>
              </transition>

              <transition name="asistente-step-slide" mode="out-in">
                <div v-if="currentStep === 1" key="asistente-step-1" class="asistente-form-step-panel">
                  <div class="asistente-centered-content">
                    <div class="asistente-section-header centered">
                      <h3 class="asistente-section-title">Tipo de club</h3>
                      <span class="asistente-section-badge">Paso 1 de 3</span>
                    </div>

                    <div class="asistente-type-selector" role="radiogroup" aria-label="Tipo de club">
                      <div
                        v-for="tipo in tiposClub"
                        :key="tipo.valor"
                        class="asistente-type-card"
                        :class="{ 'asistente-type-active': localClub.tipo === tipo.valor }"
                        role="radio"
                        :aria-checked="localClub.tipo === tipo.valor"
                        tabindex="0"
                        @click="localClub.tipo = tipo.valor"
                        @keydown.enter.prevent="localClub.tipo = tipo.valor"
                        @keydown.space.prevent="localClub.tipo = tipo.valor"
                      >
                        <div class="asistente-type-icon-wrap" :class="{ 'asistente-icon-active': localClub.tipo === tipo.valor }">
                          <svg v-if="tipo.valor === 'CULTURAL'" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75">
                            <path d="M3 14l4-8 3 5 2-3 5 6H3z" stroke-linejoin="round"/>
                            <circle cx="15" cy="5" r="2"/>
                          </svg>
                          <svg v-else viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75">
                            <circle cx="10" cy="10" r="7"/>
                            <path d="M10 3v14M3 10h14M5 5l10 10M15 5L5 15"/>
                          </svg>
                        </div>
                        <div class="asistente-type-info">
                          <span class="asistente-type-name">{{ tipo.nombre }}</span>
                          <span class="asistente-type-desc">{{ tipo.descripcion }}</span>
                        </div>
                        <div class="asistente-type-radio" :class="{ 'asistente-radio-checked': localClub.tipo === tipo.valor }">
                          <div class="asistente-radio-dot"></div>
                        </div>
                      </div>
                    </div>

                    <p class="asistente-step-hint">Selecciona la categoría que corresponde a la actividad del club. Podrás cambiarla antes de confirmar.</p>
                  </div>
                </div>

                <div v-else-if="currentStep === 2" key="asistente-step-2" class="asistente-form-step-panel">
                  <div class="asistente-step-content-grid">
                    <aside class="asistente-preview-col" aria-hidden="true">
                      <div class="asistente-preview-card">
                        <div class="asistente-preview-icon">
                          <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5">
                            <circle cx="24" cy="17" r="9"/>
                            <path d="M7 42C7 33.1634 14.1634 26 23 26C31.8366 26 39 33.1634 39 42" stroke-linecap="round"/>
                          </svg>
                        </div>
                        <strong>{{ localClub.nombre || 'Nombre del club' }}</strong>
                        <span class="asistente-preview-pill" :class="localClub.tipo === 'DEPORTIVO' ? 'asistente-pill-secondary' : 'asistente-pill-primary'">
                          {{ localClub.tipo === 'DEPORTIVO' ? 'Deportivo' : 'Cultural' }}
                        </span>
                        <p>{{ localClub.descripcion || 'La descripción aparecerá aquí.' }}</p>
                        <div class="asistente-preview-cupo"><span>Cupo máximo</span><strong>{{ localClub.cupo || '—' }}</strong></div>
                      </div>
                    </aside>

                    <div class="asistente-fields-col">
                      <div class="asistente-section-header">
                        <h3 class="asistente-section-title">Datos del club</h3>
                        <span class="asistente-section-badge">Paso 2 de 3</span>
                      </div>

                      <div class="asistente-form-grid">
                        <div class="asistente-form-field asistente-field-full">
                          <label class="asistente-field-label" for="asistente-nombre">Nombre del club <span class="asistente-required">*</span></label>
                          <input
                            v-model="localClub.nombre"
                            id="asistente-nombre"
                            class="asistente-field-input"
                            :class="{ 'asistente-field-invalid': intentado && erroresCampo.nombre }"
                            type="text"
                            placeholder="Ej: Danza Folclórica"
                            spellcheck="true"
                            lang="es-MX"
                            autocorrect="off"
                            autocomplete="off"
                            data-lpignore="true"
                            data-1p-ignore="true"
                            data-form-type="other"
                            :aria-invalid="intentado && !!erroresCampo.nombre"
                            @input="soloTextoClub"
                          />
                          <small class="asistente-field-hint">Solo letras y espacios. Cada palabra debe iniciar con mayúscula.</small>
                        </div>

                        <div class="asistente-form-field">
                          <label class="asistente-field-label" for="asistente-cupo">Cupo máximo <span class="asistente-required">*</span></label>
                          <input
                            v-model.number="localClub.cupo"
                            id="asistente-cupo"
                            class="asistente-field-input"
                            :class="{ 'asistente-field-invalid': intentado && erroresCampo.cupo }"
                            type="number"
                            inputmode="numeric"
                            min="1"
                            max="50"
                            placeholder="Ej: 25"
                            :aria-invalid="intentado && !!erroresCampo.cupo"
                          />
                          <small class="asistente-field-hint">Número entero entre 1 y 50.</small>
                        </div>

                        <div class="asistente-form-field asistente-field-full">
                          <label class="asistente-field-check" for="asistente-extemporaneo">
                            <input id="asistente-extemporaneo" v-model="localClub.extemporaneo" type="checkbox" />
                            <span>Club extemporáneo</span>
                          </label>
                          <small class="asistente-field-hint">Marca esta opción si el club se registra fuera del periodo ordinario.</small>
                        </div>

                        <div class="asistente-form-field asistente-field-full">
                          <label class="asistente-field-label" for="asistente-descripcion">Descripción <span class="asistente-required">*</span></label>
                          <textarea
                            v-model="localClub.descripcion"
                            id="asistente-descripcion"
                            class="asistente-field-input asistente-field-textarea"
                            :class="{ 'asistente-field-invalid': intentado && erroresCampo.descripcion }"
                            rows="3"
                            placeholder="Ej: Grupo De Baile Tradicional"
                            spellcheck="true"
                            lang="es-MX"
                            autocorrect="off"
                            autocomplete="off"
                            data-lpignore="true"
                            data-1p-ignore="true"
                            data-form-type="other"
                            :aria-invalid="intentado && !!erroresCampo.descripcion"
                            @input="soloTextoDescripcion"
                          ></textarea>
                          <small class="asistente-field-hint">Descripción breve de la actividad que realiza el club.</small>
                        </div>
                      </div>

                      <div class="asistente-info-banner">
                        <span aria-hidden="true">i</span>
                        <p>El tipo seleccionado se muestra en el resumen. Revisa que la información sea correcta antes de guardar.</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div v-else key="asistente-step-3" class="asistente-form-step-panel">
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
                      <div class="asistente-summary-card">
                        <span class="asistente-summary-label">Nombre del club</span>
                        <span class="asistente-summary-value">{{ formatearTitulo(localClub.nombre) || '—' }}</span>
                      </div>
                      <div class="asistente-summary-card">
                        <span class="asistente-summary-label">Tipo de club</span>
                        <span class="asistente-summary-value">
                          <span class="asistente-type-pill" :class="localClub.tipo === 'DEPORTIVO' ? 'asistente-pill-secondary' : 'asistente-pill-primary'">
                            {{ localClub.tipo === 'DEPORTIVO' ? 'Deportivo' : 'Cultural' }}
                          </span>
                        </span>
                      </div>
                      <div class="asistente-summary-card">
                        <span class="asistente-summary-label">Descripción</span>
                        <span class="asistente-summary-value">{{ formatearTitulo(localClub.descripcion) || '—' }}</span>
                      </div>
                      <div class="asistente-summary-card">
                        <span class="asistente-summary-label">Cupo máximo</span>
                        <span class="asistente-summary-value asistente-code-style">{{ localClub.cupo }}</span>
                      </div>
                    </div>

                    <div class="asistente-summary-footer">
                      <p>Al confirmar, se {{ editingIndex === null ? 'creará el club con' : 'actualizará el club con' }} los datos mostrados.</p>
                    </div>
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

              <button type="button" class="asistente-cancel-link" data-bs-dismiss="modal">Cancelar</button>

              <button v-if="currentStep < 3" type="button" class="asistente-footer-btn asistente-next-btn" @click="nextStep">
                Continuar
                <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 4L13 9L7 14" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <button v-else type="button" class="asistente-footer-btn asistente-confirm-btn" @click="saveClub()">
                <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 1.5C13.1421 1.5 16.5 4.85786 16.5 9C16.5 13.1421 13.1421 16.5 9 16.5C4.85786 16.5 1.5 13.1421 1.5 9C1.5 4.85786 4.85786 1.5 9 1.5Z"/><path d="M6.25 9L7.75 10.5L11.75 6.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
                {{ editingIndex === null ? 'Confirmar registro' : 'Guardar cambios' }}
              </button>
            </div>
          </template>

          <div v-else class="edit-confirmation" role="alert">
            <i class="bi bi-exclamation-triangle-fill confirmation-symbol" aria-hidden="true"></i>
            <strong>¿Estás seguro de guardar los cambios?</strong>
            <p>Se actualizará la información de este club.</p>
            <button class="btn btn-outline-secondary me-2" @click="confirmarEdicion=false">Seguir editando</button>
            <button class="btn btn-warning" @click="saveClub(true)">Sí, guardar cambios</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Confirm delete modal -->
    <div class="modal fade" id="confirmDeleteClub" tabindex="-1">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content asistente-editor">
          <div class="modal-header bg-danger text-white">
            <h5 class="modal-title">Confirmar eliminación</h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
          </div>
          <div class="modal-body">
            <i class="bi bi-trash3-fill confirmation-symbol text-danger" aria-hidden="true"></i><p class="fw-semibold">¿Estás seguro de eliminar este club?</p><p>Una vez eliminado, no podrás recuperar la información del club desde el sistema.</p>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            <button class="btn btn-danger" :disabled="deleteSeconds>0" @click="deleteConfirmed">{{ deleteSeconds>0 ? "Espera "+deleteSeconds+" segundos" : "Sí, eliminar definitivamente" }}</button>
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script>
import { getAsistenciasPorClub } from '../servicios/api';
import { nombreCompleto as nombreCompletoTexto } from '../servicios/nombres';
import { fechaCortaConMes as fechaCortaConMesTexto } from '../servicios/calendario-listas';
export default {
  name: 'ClubsR',
  // Ahora recibimos alumnos también
  props: {
    clubs: {
      type: Array,
      default: () => []
    },
    fechas: {
      type: Array,
      default: () => []
    },
    alumnos: {
      type: Array,
      default: () => []
    },
    canManage: {
      type: Boolean,
      default: false
    },
    modalOnly: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      localClub: {
        nombre: '',
        tipo: 'CULTURAL',
        descripcion: '',
        cupo: 0,
        extemporaneo: false
      },
      deleteSeconds:5,deleteTimer:null,deleteReadyAt:0,intentado:false,formError:'',confirmarEdicion:false,
      currentStep: 1,
      tiposClub: [
        { valor: 'CULTURAL', nombre: 'Cultural', descripcion: 'Danza, teatro, música y más' },
        { valor: 'DEPORTIVO', nombre: 'Deportivo', descripcion: 'Fútbol, voleibol, basquetbol y más' }
      ],
      editingIndex: null,
      pendingDeleteIndex: null,
      clubSeleccionado: null,
      detalleClub: {
        fechas: [],
        alumnos: [],
        asistencias: {}
      },
      cargandoDetalle: false,
      errorDetalle: ''
    };
  },
  computed: {
    clubsVisibles() { return this.clubsConOcupados.filter(c=>!c.extemporaneo && c.activo!==false); },
    clubsExtemporaneos() { return this.clubsConOcupados.filter(c=>c.extemporaneo && c.activo!==false); },
    erroresCampo(){const c=this.localClub;return {nombre:!String(c.nombre||'').trim(),tipo:!['CULTURAL','DEPORTIVO'].includes(c.tipo),descripcion:!String(c.descripcion||'').trim(),cupo:!Number.isInteger(Number(c.cupo))||Number(c.cupo)<1||Number(c.cupo)>50};},
    alumnosVersion() {
      return (this.alumnos || []).map(alumno => `${alumno.id}:${alumno.clubId ?? alumno.club_id ?? ''}`).join('|');
    },
    // Mapea campos que vienen de la BD a un formato uniforme y calcula ocupados.
    clubsConOcupados() {
      const rawClubs = Array.isArray(this.clubs) ? this.clubs : [];
      const alumnos = Array.isArray(this.alumnos) ? this.alumnos : [];
      const norm = s => {
        const str = s == null ? '' : String(s);
        return str.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      };
      return rawClubs.map(c => {
        // Normalización de campos desde la BD
        const id = c.id ?? c.ID ?? c.id_club ?? null;
        const nombre = c.nombre ?? c.Name ?? c.titulo ?? '';
        const tipo = c.tipo ?? c.Type ?? 'CULTURAL';
        const descripcion = c.descripcion ?? c.description ?? '';
        const cupo = c.cupo != null ? c.cupo : c.cupo_limite != null ? c.cupo_limite : 0;
        // Preferimos valor de BD si existe
        let ocupados = c.ocupados != null ? c.ocupados : c.cupo_ocupado != null ? c.cupo_ocupado : null;

        // Si no viene de BD o viene 0, intentamos contar alumnos inscritos
        if (ocupados == null || ocupados === 0) {
          // Primero intento por id si el club tiene id
          let ocupadosPorId = 0;
          if (id != null) {
            ocupadosPorId = alumnos.filter(a => {
              const alumnoClubId = a && a.clubId != null ? a.clubId : a && a.club_id != null ? a.club_id : a && a.club && a.club.id != null ? a.club.id : null;
              return alumnoClubId != null && String(alumnoClubId) === String(id);
            }).length;
          }

          // Luego intento por nombre (por si los alumnos no traen id del club)
          const ocupadosPorNombre = alumnos.filter(a => {
            const nombreAlumnoClub = a && a.clubNombre != null ? a.clubNombre : a && typeof a.club === 'string' ? a.club : a && a.club && a.club.nombre ? a.club.nombre : '';
            return norm(nombreAlumnoClub) === norm(nombre);
          }).length;
          ocupados = Math.max(ocupadosPorId, ocupadosPorNombre);
        }
        return {
          ...c,
          id,
          nombre,
          tipo,
          descripcion,
          cupo,
          ocupados
        };
      });
    }
  },
  watch: {
    // Si se asigna un alumno mientras está abierto el detalle, refrescar la lista
    // del club para que aparezca inmediatamente.
    alumnosVersion() {
      if (this.clubSeleccionado && !this.cargandoDetalle) this.verAsistencias(this.clubSeleccionado);
    }
  },
  methods: {
    async verAsistencias(club) {
      this.clubSeleccionado = club;
      this.cargandoDetalle = true;
      this.errorDetalle = '';
      try {
        this.detalleClub = await getAsistenciasPorClub(club.id);
      } catch (error) {
        this.errorDetalle = error.message || 'No se pudieron cargar las asistencias';
      } finally {
        this.cargandoDetalle = false;
      }
    },
    nombreAlumno(alumno) {
      return nombreCompletoTexto(alumno);
    },
    monitorClub(club) {
      const monitores = Array.isArray(club?.monitores) ? club.monitores : [];
      return monitores.length ? nombreCompletoTexto(monitores[0]) : 'No asignado';
    },
    asistio(id, fecha) {
      return Boolean(this.detalleClub.asistencias?.[id]?.[fecha]);
    },
    faltasAlumno(id) {
      return this.detalleClub.fechas.filter(fecha => !this.asistio(id, fecha)).length;
    },
    fechaCorta(fecha) {
      return fechaCortaConMesTexto(fecha);
    },
    emitError(msg) {
      this.$emit('show-error', msg);
    },
    normalizarTexto(valor) {
      // No forzar trim/capitalización mientras el usuario escribe para no romper espacios.
      return (valor || '').replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]/g, '');
    },
    formatearTitulo(valor) {
      const limpio = (valor || '').replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]/g, '').replace(/\s+/g, ' ').trim();
      if (!limpio) return '';
      return limpio.split(' ').map(p => p ? p.charAt(0).toUpperCase() + p.slice(1).toLowerCase() : '').join(' ');
    },
    sugerirNombreClub(valor) {
      return String(valor || '').replace(/([aeiouáéíóúü])\1+/giu, '$1').replace(/(\p{L})\1{2,}/giu, '$1').replace(/\s+/g, ' ').trim();
    },
    soloTextoClub() {
      this.localClub.nombre = this.normalizarTexto(this.localClub.nombre);
    },
    soloTextoDescripcion() {
      this.localClub.descripcion = this.normalizarTexto(this.localClub.descripcion);
    },
    openModal() {
      this.intentado=false;this.formError="";this.confirmarEdicion=false;this.currentStep=1;
      if (!this.canManage) return;
      this.editingIndex = null;
      this.localClub = {
        nombre: '',
        tipo: 'CULTURAL',
        descripcion: '',
        cupo: 0,
        extemporaneo: false
      };
      new bootstrap.Modal(document.getElementById('modalClubsR')).show();
    },
    startEdit(club) {
      this.intentado=false;this.formError="";this.confirmarEdicion=false;this.currentStep=1;
      if (!this.canManage) return;
      this.editingIndex = club?.id ?? null;
      const c = club || {};
      this.localClub = {
        nombre: c.nombre,
        tipo: c.tipo || 'CULTURAL',
        descripcion: c.descripcion,
        cupo: c.cupo,
        extemporaneo: Boolean(c.extemporaneo)
      };
      new bootstrap.Modal(document.getElementById('modalClubsR')).show();
    },
    validarPaso(paso) {
      if (paso === 1) {
        return ['CULTURAL','DEPORTIVO'].includes(this.localClub.tipo) ? '' : 'Selecciona el tipo de club.';
      }
      if (paso === 2) {
        const error = this.validarClub();
        if (error) return error;
        return this.erroresCampo.tipo ? 'Selecciona el tipo de club.' : '';
      }
      return '';
    },
    nextStep() {
      const error = this.validarPaso(this.currentStep);
      if (error) {
        this.intentado = true;
        this.formError = error;
        if (this.currentStep === 1 && this.$el.querySelector('.asistente-type-card')) {
          this.$el.querySelector('.asistente-type-card').focus();
        } else {
          this.$nextTick(() => this.$el.querySelector('.asistente-field-invalid')?.focus());
        }
        return;
      }
      this.formError = '';
      if (this.currentStep < 3) this.currentStep += 1;
    },
    prevStep() {
      if (this.currentStep > 1) {
        this.formError = '';
        this.currentStep -= 1;
      }
    },
    validarClub() {
      const nombre = (this.localClub.nombre || '').trim();
      const descripcion = (this.localClub.descripcion || '').trim();
      const cupo = Number(this.localClub.cupo);
      if (!nombre) return 'El nombre del club es obligatorio.';
      if (nombre.length > 100) return 'El nombre debe tener máximo 100 caracteres.';
      if (/(\p{L})\1\1|([aeiouáéíóúü])\2/iu.test(nombre)) return `“${nombre}” parece estar escrito incorrectamente. ¿Quiso escribir “${this.sugerirNombreClub(nombre)}”?`;
      if (!/^[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]*$/.test(nombre)) {
        return 'El nombre solo permite letras y espacios, y debe iniciar con mayúscula.';
      }
      if (!descripcion) return 'La descripción del club es obligatoria.';
      if (!/^[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚáéíóúÑñÜü\s]*$/.test(descripcion)) {
        return 'La descripción solo permite texto y debe iniciar con mayúscula.';
      }
      if (!Number.isInteger(cupo) || cupo < 1 || cupo > 50) {
        return 'El cupo debe ser un número entero entre 1 y 50.';
      }
      return '';
    },
    saveClub(confirmado=false) {
      this.intentado=true;this.formError="";
      if (!this.canManage) return;
      // Formatear al guardar, sin interferir con la escritura del usuario.
      this.localClub.nombre = this.formatearTitulo(this.localClub.nombre);
      this.localClub.descripcion = this.formatearTitulo(this.localClub.descripcion);
      const error = this.validarClub() || (this.erroresCampo.tipo ? "Selecciona el tipo de club." : "");
      if (error) {
        this.$emit('log', {
          usuario: 'Usuario Oficina',
          accion: 'Error',
          tipo: 'club',
          descripcion: 'Campos obligatorios'
        });
        this.formError=error;
        this.currentStep = 2;
        this.$nextTick(()=>document.querySelector("#modalClubsR .asistente-field-invalid")?.focus());
        return;
      }
      if(this.editingIndex!==null && confirmado!==true){this.confirmarEdicion=true;return;}
      this.confirmarEdicion=false;
      if (this.editingIndex === null) {
        this.$emit('add-club', {
          ...this.localClub,
          extemporaneo: Boolean(this.localClub.extemporaneo)
        }, 'Usuario Oficina');
      } else {
        this.$emit('edit-club', {
          id: this.editingIndex,
          club: {
            ...this.localClub,
            extemporaneo: Boolean(this.localClub.extemporaneo)
          }
        }, 'Usuario Oficina');
      }
      // Mover foco antes de cerrar para evitar el warning de aria-hidden
      if (document.activeElement) document.activeElement.blur();
      bootstrap.Modal.getInstance(document.getElementById('modalClubsR')).hide();
    },
    confirmDelete(club) {
      if (!this.canManage) return;
      clearInterval(this.deleteTimer);this.deleteSeconds=5;this.deleteReadyAt=Date.now()+5000;
      this.deleteTimer=setInterval(()=>{this.deleteSeconds=Math.max(0,Math.ceil((this.deleteReadyAt-Date.now())/1000));if(!this.deleteSeconds)clearInterval(this.deleteTimer);},200);
      this.pendingDeleteIndex = club?.id ?? null;
      new bootstrap.Modal(document.getElementById('confirmDeleteClub')).show();
    },
    deleteConfirmed() {
      if (!this.canManage || this.deleteSeconds>0 || Date.now()<this.deleteReadyAt) return;
      clearInterval(this.deleteTimer);
      this.$emit('delete-club', this.pendingDeleteIndex, 'Usuario Oficina');
      // Mover foco antes de cerrar para evitar el warning de aria-hidden
      if (document.activeElement) document.activeElement.blur();
      bootstrap.Modal.getInstance(document.getElementById('confirmDeleteClub')).hide();
    }
  },
  beforeUnmount(){clearInterval(this.deleteTimer);},
  mounted() {
    // Solución global al warning de aria-hidden:
    // Cada vez que Bootstrap VAYA A ocultar cualquiera de los modales,
    // movemos el foco fuera antes de que se aplique aria-hidden="true".
    const blurOnHide = () => {
      if (document.activeElement && document.activeElement !== document.body) {
        document.activeElement.blur();
      }
    };
    ['modalClubsR', 'confirmDeleteClub'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('hide.bs.modal', blurOnHide);
    });
  }
};
</script>

<style scoped src="./AsistenteRegistro.css"></style>
<style scoped>.edit-confirmation{margin:0!important;padding:36px 28px;text-align:center;background:linear-gradient(135deg,#fff9dd,#ffedaf);border:2px solid #efc654;border-radius:24px;color:#795711}.edit-confirmation strong{display:block;font-size:1.25rem}.confirmation-symbol{display:block;font-size:2.6rem;margin-bottom:16px}.edit-confirmation .btn-warning{background:#f2c441;color:#513c0b;border-color:#dfb334}#confirmDeleteClub .asistente-editor{border:2px solid #e05a6a;background:#fff5f6}#confirmDeleteClub .modal-header{background:#ffe0e5!important}#confirmDeleteClub .modal-title{color:#ac203c!important}#confirmDeleteClub .modal-body{text-align:center;color:#8c2840}#confirmDeleteClub .btn-danger{background:#d52949;border-color:#c0213e;font-weight:700}#confirmDeleteClub .btn-danger:disabled{background:#f5b0bd;color:#702136;border-color:#eda0b0;opacity:1}</style>