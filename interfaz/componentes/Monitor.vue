<template>
  <div class="monitor-wrapper">
    <div class="d-flex flex-column monitor-background p-4 min-vh-100">
    <!-- PERFIL DEL MONITOR -->
    <div class="card profile-card shadow-sm p-3 mb-3 bg-white d-flex flex-row align-items-center">
      <div class="profile-initials rounded-circle me-3 d-flex align-items-center justify-content-center text-white fw-bold" aria-hidden="true">
        {{ getInitials(usuarioActual.nombre, usuarioActual.apellidoP) }}
      </div>
      <div>
        <h4 class="text-primary mb-2">Registro de Asistencias</h4>
        <p><strong>Usuario:</strong> {{ nombreCompleto(usuarioActual) }}</p>
        <p>
          <strong>Club asignado:</strong>
          <span v-if="usuarioActual.club_nombre">{{ usuarioActual.club_nombre }}</span>
          <span v-else>- Ninguno -</span>
        </p>
      </div>
      <div class="ms-auto">
        <button class="btn btn-outline-danger btn-sm" @click="cerrarSesion">
          Cerrar sesión
        </button>
      </div>
    </div>


    <!-- ALERTAS -->
    <transition name="fade">
      <div
        v-if="mensaje.texto"
        :class="['alert', mensaje.tipo, 'position-fixed top-0 end-0 mt-3 me-3 shadow']"
        style="z-index:2000; min-width:280px"
        role="alert"
      >
        {{ mensaje.texto }}
      </div>
    </transition>

    <!-- CONTENEDOR DE ASISTENCIAS -->
    <div class="card attendance-card shadow-sm p-3 flex-grow-1">
      <h5 class="text-secondary mb-3">Asistencias del Club</h5>


      <!-- TABLA DE ASISTENCIAS SIEMPRE VISIBLE PARA MOSTRAR FECHAS -->
      <div v-if="fechasData.length" class="mobile-date-navigation" aria-label="Mover fechas">
        <button type="button" @pointerdown.prevent="desplazarFechas(-1)" @keydown.enter.prevent="desplazarFechas(-1)" aria-label="Ver fechas anteriores">‹</button>
        <span>Desliza o usa las flechas para ver las fechas</span>
        <button type="button" @pointerdown.prevent="desplazarFechas(1)" @keydown.enter.prevent="desplazarFechas(1)" aria-label="Ver fechas siguientes">›</button>
      </div>
      <div class="attendance-table-layout">
      <div v-if="alumnosClub.length" class="mobile-student-names" aria-label="Nombres de alumnos">
        <div class="mobile-student-names__header">Nombre</div>
        <div v-for="(alumno, index) in alumnosClub" :key="`mobile-name-${index}`" class="mobile-student-names__item">
          {{ nombreCompleto(alumno) }}
        </div>
      </div>
      <div ref="attendanceScroll" class="attendance-table-scroll" tabindex="0" role="region" aria-label="Lista de estudiantes y asistencias, desplazable">
      <table class="table table-hover align-middle">
         <thead class="text-center modern-table-header">
           <tr>
             <th class="header-cell">Nombre</th>
             <th v-for="fecha in fechasData" :key="fecha" class="header-cell date-cell" :class="{'fecha-especial':fechasMeta[fecha] && fechasMeta[fecha].tipo!=='Club'}" :aria-label="fechaConMes(fecha) + (fechasMeta[fecha]?.nombre ? ' · '+fechasMeta[fecha].tipo+': '+fechasMeta[fecha].nombre : '')" :title="fechaConMes(fecha) + (fechasMeta[fecha]?.nombre ? ' · '+fechasMeta[fecha].tipo+': '+fechasMeta[fecha].nombre : '')"><span class="fecha-dia">{{ fecha.slice(8, 10) }}</span><span class="fecha-mes">{{ fechaCortaConMes(fecha).split(' ')[1] }}</span><span v-if="fechasMeta[fecha]?.nombre || (fechasMeta[fecha]?.tipo && fechasMeta[fecha].tipo !== 'Club')" class="fecha-evento">{{ fechasMeta[fecha].nombre || fechasMeta[fecha].tipo.replace(/^Club\s*\+\s*/, '') }}</span></th>
             <th class="header-cell">Estatus</th>
             <th class="header-cell">Evaluación</th>
           </tr>
         </thead>
        <tbody>
          <tr v-if="alumnosClub.length === 0">
            <td :colspan="(fechasData.length + 3)" class="text-center text-muted">
              No hay alumnos registrados en este club.
            </td>
          </tr>
          <tr v-else v-for="(alumno, index) in alumnosClub" :key="index">
            <td class="student-name">{{ nombreCompleto(alumno) }}</td>
            <td v-for="fecha in fechasData" :key="fecha" class="text-center date-cell">
              <label class="attendance-tap-target" :aria-label="`Asistencia de ${nombreCompleto(alumno)} para ${fechaConMes(fecha)}`">
                <input
                  type="checkbox"
                  v-model="alumno.asistencias[fecha]"
                  @change="onToggleAsistencia(alumno, fecha)"
                />
              </label>
            </td>
             <td class="text-center">
             <span
                 class="status-pill"
                 :class="estadoAsistencia(alumno).clase"
               >
                 <span class="status-dot"></span>
                 {{ estadoAsistencia(alumno).texto }}
               </span>
             </td>
            <td class="text-center">
              <button
                v-if="!isEvaluated(alumno)"
                class="btn btn-sm btn-outline-primary"
                @click="openEvalModal(alumno)"
              >
                Evaluar
              </button>
              <button v-else-if="isEvaluated(alumno)" class="btn btn-sm btn-outline-primary" :disabled="descargandoEvaluacion" @click="descargarWord(alumno)">Descargar evaluación PDF</button>
            </td>
          </tr>
        </tbody>
      </table>
      </div>
      </div>

      <section v-if="alumnosClub.length" class="evaluaciones-descarga mt-3 p-3 rounded-4 border bg-light">
        <div><h6 class="mb-1">Evaluaciones para Extraescolares</h6><p class="mb-0 text-muted small">Descarga las evaluaciones guardadas en un solo PDF. Enviarlo por correo a extraescolares. Las evaluaciones pendientes no se incluyen.</p></div>
        <button type="button" class="btn btn-primary mt-3" :disabled="descargandoEvaluacion || !alumnosClub.some(a => isEvaluated(a))" @click="descargarTodasEvaluaciones"><i class="bi bi-file-earmark-pdf me-2" aria-hidden="true"></i>{{ descargandoEvaluacion ? 'Preparando PDF…' : 'Descargar todos los PDF' }}</button>
      </section>
      <!-- BOTÓN GUARDAR CAMBIOS (OPCIONAL) -->
      <div class="d-flex justify-content-end mt-3" v-if="alumnosClub.length">
        <button class="btn btn-outline-primary" @click="guardarCambios">
          Guardar cambios
        </button>
      </div>
    </div>

    <!-- MODAL EVALUACION -->
    <div v-if="showEvalModal" class="modal-backdrop fade show"></div>
    <div v-if="showEvalModal" class="modal d-block" tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-scrollable">
        <div class="modal-content">
          <div class="modal-header text-white" style="background-color: var(--brand);">
            <h5 class="modal-title">Evaluación de Desempeño</h5>
            <button type="button" class="btn-close btn-close-white" @click="closeEvalModal"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3 p-2 bg-light rounded border">
              <div class="row">
                <div class="col-md-6"><strong>Estudiante:</strong> {{ evalForm.nombre_estudiante }}</div>
                <div class="col-md-6"><strong>Club:</strong> {{ evalForm.nombre_club }}</div>
                <div v-if="currentStudent && estadoAsistencia(currentStudent).clase === 'status-not-accredited'" class="col-12 mt-2">
                  <div class="alert alert-warning py-1 mb-0 small">
                    <i class="bi bi-exclamation-triangle-fill me-1"></i>
                    Este estudiante tiene tres faltas consecutivas y no acreditará créditos independientemente de la evaluación.
                  </div>
                </div>
                <div class="col-12 mt-2">
                  <label class="form-label"><strong>Periodo de realización:</strong></label>
                  <div class="form-control bg-light">{{ periodoEtiqueta }}</div>
                </div>
              </div>
            </div>

            <div class="mb-3">
              <div class="card bg-light mb-2">
                <div class="card-body py-2">
                  <h6 class="mb-1">Guía de Valores</h6>
                  <ul class="list-unstyled small mb-0 d-flex justify-content-between flex-wrap">
                    <li v-for="(nivel, indice) in nivelesEvaluacion" :key="indice" class="me-2"><strong>{{ indice }}:</strong> {{ nivel }}</li>
                  </ul>
                </div>
              </div>

              <h6>Criterios a evaluar</h6>
              <div class="evaluation-legend" aria-label="Estado de los criterios">
                <span class="legend-graded"><i aria-hidden="true"></i>Calificada</span>
                <span class="legend-pending"><i aria-hidden="true"></i>Pendiente</span>
              </div>
              <div class="table-responsive">
                <table class="table table-sm table-bordered">
                  <thead class="table-light text-center">
                    <tr>
                      <th style="width: 5%">No.</th>
                      <th style="width: 55%">Criterio</th>
                      <th style="width: 8%">0</th>
                      <th style="width: 8%">1</th>
                      <th style="width: 8%">2</th>
                      <th style="width: 8%">3</th>
                      <th style="width: 8%">4</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(criterio, i) in criteriosList" :key="i" :class="Number.isInteger(evalForm['criterio_' + (i+1)]) ? 'criterio-contestado' : 'criterio-pendiente'">
                      <td class="text-center">{{ i + 1 }}<span v-if="Number.isInteger(evalForm['criterio_' + (i+1)])" class="respuesta-marca" aria-label="Criterio contestado">✓</span></td>
                      <td>{{ criterio }}</td>
                      <td v-for="val in 5" :key="val" class="text-center">
                        <input 
                          type="radio" 
                          :name="'criterio_' + (i+1)" 
                          :value="val - 1" 
                          v-model="evalForm['criterio_' + (i+1)]"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label"><strong>Observaciones:</strong></label>
              <textarea v-model="evalForm.observaciones" class="form-control" rows="4" placeholder="Escriba sus observaciones aquí..."></textarea>
            </div>

            <div class="row">
              <div class="col-md-6">
                <label class="form-label"><strong>Valor numérico de la actividad Cultural y/o Deportiva:</strong></label>
                <div class="form-control bg-light">{{ evaluationSummary ? evaluationSummary.valor_numerico : "Califica los siete criterios" }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label"><strong>Nivel de desempeño alcanzado de la actividad Cultural y/o Deportiva:</strong></label>
                 <div class="form-control bg-light">{{ evaluationSummary?.desempeno || "Pendiente" }}</div>
              </div>
            </div>

          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="closeEvalModal">Cancelar</button>
            <button type="button" class="btn btn-primary" @click="submitEvaluacion">Guardar Evaluación</button>
          </div>
        </div>
      </div>
    </div>
    </div>
  </div>
</template>

<script>
import { descargarEvaluacionAlumno, descargarEvaluacionesClub } from '../servicios/descargar-evaluacion';
import { revisarAsistencia } from '../servicios/acreditacion.js';
import api from '../servicios/cliente-http';
import { fechasListas, fechaConMes as fechaConMesTexto, fechaCortaConMes as fechaCortaConMesTexto } from '../servicios/calendario-listas';
import { nombreCompleto as nombreCompletoTexto } from '../servicios/nombres';
import { periodoMeses } from '../servicios/periodos';
import axios from "axios";
import { getPeriodoActivo, getAsistenciasPorClub, actualizarAsistencia, getAlumnos, saveEvaluacion, getEvaluatedStudents, getClubs } from "../servicios/api";
import { BACKEND } from "../servicios/direccion-servidor";
import { authService } from "../servicios/autenticacion";
import { calculateEvaluation, evaluationCriteria, performanceNames } from '../servicios/reglas-evaluacion.js';
export default {
  name: "Monitor",
  data() {
    return {
      usuarioActual: {
        nombre: "",
        apellidoP: "",
        tipo: "",
        club_asignado: null,
        club_nombre: null
      },
      monitor: {
        nombre: "",
        club: ""
      },
      clubsList: [],
      selectedClubId: null,
      assigning: false,
      mensaje: {
        texto: "",
        tipo: ""
      },
      descargandoEvaluacion: false,
      alumnosData: [],
      fechasData: [],
      fechasMeta: {},
      calendario: null,
      showEvalModal: false,
      currentStudent: null,
      evaluados: [],
      periodoActivo: null,
      criteriosList: evaluationCriteria,
      nivelesEvaluacion: [...performanceNames],
      pesosEvaluacion:null,
      evalForm: {
        nombre_estudiante: '',
        nombre_club: '',
        periodo_realizacion: '',
        criterio_1: null,
        criterio_2: null,
        criterio_3: null,
        criterio_4: null,
        criterio_5: null,
        criterio_6: null,
        criterio_7: null,
        observaciones: '',
        valor_numerico: null,
        nivel_desempeno: null
      }
    };
  },
  computed: {
    periodoEtiqueta() {
      const meses = periodoMeses(this.periodoActivo?.fecha_inicio, this.periodoActivo?.fecha_fin);
      return meses || this.periodoActivo?.nombre || 'No hay periodo activo';
    },
    evaluationSummary() { return calculateEvaluation(Array.from({ length: 7 }, (_, index) => this.evalForm[`criterio_${index + 1}`]),this.pesosEvaluacion); },
    alumnosClub() {
      return (this.alumnosData || []).map(a => {
        if (!a.asistencias) a.asistencias = {};
        const hoy = this.fechaActualLocal();
        this.fechasData.forEach(f => {
          if (f <= hoy && !(f in a.asistencias)) a.asistencias[f] = false;
        });
        a.faltas = Object.values(a.asistencias).filter(v => v === false).length;
        return a;
      });
    }
  },
  methods: {
    async descargarTodasEvaluaciones() {
      if(this.descargandoEvaluacion)return;
      this.descargandoEvaluacion=true;
      try { await descargarEvaluacionesClub(this.usuarioActual.club_asignado); }
      catch(error){this.mostrarMensaje(error.message || 'No se pudieron descargar las evaluaciones','alert-danger');}
      finally{this.descargandoEvaluacion=false;}
    },
    async descargarWord(alumno) {
      if(this.descargandoEvaluacion)return;
      this.descargandoEvaluacion=true;
      try { await descargarEvaluacionAlumno(this.usuarioActual.club_asignado,alumno.id); }
      catch(error){this.mostrarMensaje(error.message || 'No se pudo descargar la evaluación','alert-danger');}
      finally{this.descargandoEvaluacion=false;}
    },
    desplazarFechas(direccion) {
      const contenedor = this.$refs.attendanceScroll;
      if (!contenedor) return;
      const distancia = Number(direccion) * Math.max(220, contenedor.clientWidth * 0.95);
      const limite = Math.max(0, contenedor.scrollWidth - contenedor.clientWidth);
      const destino = Math.min(limite, Math.max(0, contenedor.scrollLeft + distancia));
      contenedor.scrollLeft = destino;
    },
    nombreCompleto(persona) {
      return nombreCompletoTexto(persona);
    },
    fechaConMes(fecha) {
      return fechaConMesTexto(fecha);
    },
    fechaCorta(fecha) {
      return fechaCortaConMesTexto(fecha);
    },
    fechaCortaConMes(fecha) {
      return fechaCortaConMesTexto(fecha);
    },
    fechaActualLocal() {
      const hoy = new Date();
      const year = hoy.getFullYear();
      const month = String(hoy.getMonth() + 1).padStart(2, '0');
      const day = String(hoy.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    },
    calcularFaltas(asistencias = {}) {
      return this.fechasData.filter(fecha => asistencias[fecha] === false).length;
    },
    estadoAsistencia(alumno) {
      if (!this.fechasData.length) return {
        texto: 'Pendiente',
        clase: 'status-pending'
      };
      return !revisarAsistencia(this.fechasData, alumno.asistencias || {}).bloqueado ? {
        texto: 'Acreditado',
        clase: 'status-accredited'
      } : {
        texto: 'No acreditado',
        clase: 'status-not-accredited'
      };
    },
    getInitials(nombre, apellido) {
      let initials = "";
      if (nombre && typeof nombre === "string" && nombre.trim()) {
        initials += nombre.trim()[0].toUpperCase();
      }
      if (apellido && typeof apellido === "string" && apellido.trim()) {
        initials += apellido.trim()[0].toUpperCase();
      }
      return initials || "U";
    },
    async cargarUsuarioActual() {
      try {
        const usuarioId = sessionStorage.getItem("usuarioId");
        if (!usuarioId) return;
        const response = await axios.get(`${BACKEND}/usuarios/${usuarioId}`, {
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem('auth_token') || ''}`
          }
        });
        if (response.data?.status === "success") {
          const datos = response.data.data;
          this.usuarioActual.id = datos.id;
          this.usuarioActual.nombre = datos.nombre || "";
          this.usuarioActual.apellidoP = datos.apellidoP || "";
          this.usuarioActual.tipo = datos.tipo || sessionStorage.getItem("usuarioTipo") || "";
          this.usuarioActual.club_asignado = datos.club_asignado ?? null;
          this.usuarioActual.club_nombre = datos.club_nombre ?? null;
          this.selectedClubId = this.usuarioActual.club_asignado;
          if (datos.club_nombre) this.monitor.club = datos.club_nombre;
        }
      } catch (error) {
        // Silencioso en producción
      }
    },
    async cargarCalendario() {
      try {
        const { data } = await api.get('/config?clave=listas_calendario');
        const raw = data.data?.valor ? JSON.parse(data.data.valor) : null;
        if (!raw || !this.periodoActivo || String(raw.periodo_id) !== String(this.periodoActivo.id)) return;
        let fechas = [];
        try {
          fechas = fechasListas(raw, raw.dias || []);
        } catch (e) {
          fechas = Array.isArray(raw.fechas) ? raw.fechas : [];
        }
        this.calendario = { ...raw, fechas };
        this.fechasMeta = Object.fromEntries(fechas.map(f => [f.fecha, f]));
      } catch (e) {
        this.calendario = null;
        this.fechasMeta = {};
      }
    },
    async loadAsistencias() {
      const clubId = this.usuarioActual.club_asignado;
      if (!clubId) return;
      try {
        let alumnosClub = [];
        try {
          const res = await fetch(`${BACKEND}/alumnos?club_id=${encodeURIComponent(clubId)}`, {
            headers: {
              Authorization: `Bearer ${sessionStorage.getItem('auth_token') || ''}`
            }
          });
          const json = await res.json();
          if (res.ok && json && Array.isArray(json.data)) {
            alumnosClub = json.data;
          }
        } catch (e) {
          // Silencioso
        }
        const data = await getAsistenciasPorClub(clubId);
        const apiFechas = Array.isArray(data.fechas) ? data.fechas : [];
        const canonicas = (this.calendario?.fechas || []).map(f => f.fecha);
        this.fechasData = canonicas.length ? [...new Set(canonicas)].sort() : [...new Set(apiFechas)].sort();
        const alumnos = Array.isArray(data.alumnos) && data.alumnos.length ? data.alumnos : alumnosClub;
        const asist = data.asistencias || {};
        this.alumnosData = (alumnos || []).map(al => {
          const rawMap = asist[al.id] || {};
          const map = {};
          Object.keys(rawMap).forEach(f => {
            map[f] = rawMap[f] == 1;
          });
          const hoy = this.fechaActualLocal();
          this.fechasData.forEach(fecha => {
            if (fecha <= hoy && !(fecha in map)) map[fecha] = false;
          });
          return {
            ...al,
            asistencias: map,
            faltas: this.calcularFaltas(map)
          };
        });
        if (this.alumnosData.length > 0) {
          const clubName = this.usuarioActual.club_nombre || this.alumnosData[0].club || '';
          if (clubName) this.loadEvaluatedStudents(clubName);
        }
        this.$forceUpdate();
      } catch (e) {
        // Silencioso - mostrar mensaje solo en interacción explícita
        this.mostrarMensaje('No se pudieron cargar asistencias', 'alert-danger');
      }
    },
    async loadEvaluatedStudents(clubName) {
      try {
        this.evaluados = await getEvaluatedStudents(clubName);
      } catch (e) {
        // Silencioso
      }
    },
    isEvaluated(alumno) {
      const nombreFull = nombreCompletoTexto(alumno);
      function normalize(s) {
        if (!s) return '';
        const from = s.normalize('NFD').replace(/\p{Diacritic}/gu, '');
        return from.toLowerCase().replace(/\s+/g, ' ').trim();
      }
      const target = normalize(nombreFull);
      const targetTokens = target.split(' ').filter(Boolean);
      return this.evaluados.some(e => {
        if (e.alumno_id) return Number(e.alumno_id) === Number(alumno.id);
        const norm = normalize(e.nombre_estudiante || '');
        if (norm === target) return true;
        return targetTokens.every(t => norm.includes(t));
      });
    },
    mostrarMensaje(texto, tipo) {
      this.mensaje.texto = texto;
      this.mensaje.tipo = tipo;
      setTimeout(() => this.mensaje.texto = "", 2500);
    },
    cerrarSesion() {
      this.mostrarMensaje("Sesión cerrada correctamente.", "alert-info");
      setTimeout(() => {
        authService.logout('current').then(() => {
          this.$router.push("/");
        }).catch(() => {
          authService.clearAuth();
          this.$router.push("/");
        });
      }, 500);
    },
    async guardarCambios() {
      try {
        const promesas = [];
        for (const alumno of this.alumnosData) {
          for (const fecha of this.fechasData) {
            promesas.push(actualizarAsistencia({
              alumno_id: alumno.id,
              fecha,
              presente: !!alumno.asistencias[fecha]
            }));
          }
        }
        await Promise.all(promesas);
        this.mostrarMensaje("Cambios guardados correctamente.", "alert-success");
        // NOTA: Auditoría manejada por el backend
      } catch (e) {
        this.mostrarMensaje("Error al guardar cambios.", "alert-danger");
      }
    },
    async onToggleAsistencia(alumno, fecha) {
      const presente = !!alumno.asistencias[fecha];
      try {
        await actualizarAsistencia({
          alumno_id: alumno.id,
          fecha,
          presente
        });
        alumno.faltas = this.calcularFaltas(alumno.asistencias);
      } catch (e) {
        alumno.asistencias[fecha] = !presente;
        this.mostrarMensaje('Error al actualizar asistencia', 'alert-danger');
      }
    },
    async openEvalModal(alumno) {
      try {
        const {data}=await api.get('/config',{params:{clave:'evaluacion_config_'+this.periodoActivo?.id}});
        const config=data.data?.valor?JSON.parse(data.data.valor):null;
        if(!config?.preguntas || config.preguntas.length!==7)throw Error('Carga primero el formato de evaluación con sus siete criterios.');
        this.criteriosList=config.preguntas;
        this.pesosEvaluacion=config.pesos;
        if(config.niveles?.length===5)this.nivelesEvaluacion=config.niveles;
      }catch(error){this.mostrarMensaje(error.response?.data?.statusMessage || error.message || 'No se pudieron cargar las preguntas del formato','alert-danger');return;}
      this.currentStudent = alumno;
      const clubName = alumno.club || this.alumnosData[0]?.club || this.usuarioActual.club_nombre || 'Sin Club';
      this.evalForm = {
        alumno_id: Number(alumno.id),
        nombre_estudiante: nombreCompletoTexto(alumno),
        nombre_club: clubName,
        periodo_realizacion: new Date().toISOString().split('T')[0],
        criterio_1: null,
        criterio_2: null,
        criterio_3: null,
        criterio_4: null,
        criterio_5: null,
        criterio_6: null,
        criterio_7: null,
        observaciones: '',
        valor_numerico: null,
        nivel_desempeno: null
      };
      this.showEvalModal = true;
    },
    closeEvalModal() {
      this.showEvalModal = false;
    },
    async submitEvaluacion() {
      const f = this.evalForm;
      if (!this.evaluationSummary) return alert('Califica los siete criterios con valores de 0 a 4.');
      try {
        const sendPayload = { ...this.evalForm, ...this.evaluationSummary };
        const res = await saveEvaluacion(sendPayload);
        if (res.status === 'success') {
          this.mostrarMensaje('Evaluación guardada exitosamente', 'alert-success');
          this.showEvalModal = false;
          // NOTA: Auditoría manejada por el backend
          if (!this.evaluados.some(e => e.nombre_estudiante === f.nombre_estudiante)) {
            this.evaluados.push({
              alumno_id: f.alumno_id,
              nombre_estudiante: f.nombre_estudiante,
              nivel_desempeno: sendPayload.nivel_desempeno,
              valor_numerico: sendPayload.valor_numerico,
              observaciones: sendPayload.observaciones
            });
          }
        }
      } catch (e) {
        this.mostrarMensaje(e.message || 'Error al guardar evaluación', 'alert-danger');
      }
    }
  },
  async mounted() {
    this.periodoActivo = (await getPeriodoActivo()).data;
    const cfg=(await api.get('/config',{params:{clave:'evaluacion_config_'+this.periodoActivo?.id}})).data.data;
    if(cfg?.valor){const e=JSON.parse(cfg.valor);this.criteriosList=Array.isArray(e.preguntas)&&e.preguntas.length===7?e.preguntas:this.criteriosList;this.pesosEvaluacion=e.pesos;if(Array.isArray(e.niveles)&&e.niveles.length===5)this.nivelesEvaluacion=e.niveles;}
    await this.cargarCalendario();
    await this.cargarUsuarioActual();
    await this.loadAsistencias();
    // Auto-refresco cada 10 segundos
    this.refreshInterval = setInterval(async () => {
      try {
        await this.loadAsistencias();
      } catch (e) {
        // Silencioso
      }
    }, 10000);
  },
  beforeUnmount() {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
  }
};
</script>

<style scoped src="./Monitor.css"></style>

<style scoped>
.fecha-dia,.fecha-mes{display:block;line-height:1.5;white-space:nowrap;}
.attendance-table-scroll .fecha-evento{display:block;white-space:normal;overflow-wrap:anywhere;text-transform:none;font-size:.7rem;line-height:1.3;margin:5px auto 0;min-width:90px;max-width:140px;}
</style>

<style scoped>
.criterio-contestado > td {background:#edf7ef !important;--bs-table-bg:#edf7ef;--bs-table-accent-bg:transparent;transition:background-color .2s;}
.criterio-pendiente > td {background:#fdf2f2 !important;--bs-table-bg:#fdf2f2;--bs-table-accent-bg:transparent;transition:background-color .2s;}
.respuesta-marca{display:block;color:#287542;font-weight:700;font-size:.85rem;}
.evaluation-legend{display:flex;gap:14px;align-items:center;margin:0 0 8px;font-size:.72rem;color:#5a687a;}
.evaluation-legend span{display:inline-flex;align-items:center;gap:5px;}
.evaluation-legend i{width:9px;height:9px;border-radius:50%;display:inline-block;}
.evaluation-legend .legend-graded i{background:#9fd3aa;}
.evaluation-legend .legend-pending i{background:#e7a6a6;}
@media(prefers-reduced-motion:reduce){.criterio-contestado > td,.criterio-pendiente > td{transition:none;}}
</style>
