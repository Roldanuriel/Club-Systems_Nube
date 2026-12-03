<template>
  <section class="school-panel">
    <div class="asistente-page-header">
      <div>
        <h3>Historial de clubes</h3>
        <p class="text-muted">Consulta alumnos registrados por periodo y club, incluyendo acreditados, no acreditados, evaluaciones y faltas.</p>
      </div>
      <div class="d-flex gap-2 flex-wrap">
        <select v-model="periodoId" class="form-select"><option value="">Todos los periodos</option><option v-for="p in periodos" :key="p.id" :value="String(p.id)">{{ etiquetaPeriodo(p) }}</option></select>
        <select v-model="clubFiltro" class="form-select"><option value="">Todos los clubs</option><option v-for="c in clubesFiltro" :key="c" :value="c">{{ c }}</option></select>
        <input v-model="busqueda" class="form-control" placeholder="Buscar alumno o control" />
      </div>
    </div>

    <p v-if="error" class="alert alert-danger" role="alert">{{ error }}</p>
    <p v-if="cargando" class="text-muted" role="status">Cargando historial…</p>

    <div class="table-responsive" v-if="!cargando">
      <table class="table align-middle">
        <thead><tr>
          <th>Alumno</th><th>Control</th><th>Periodo</th><th>Club</th><th>Estado</th><th>Faltas</th><th>Evaluación</th><th>Acciones</th>
        </tr></thead>
        <tbody>
          <tr v-for="a in filas" :key="a.id + '-' + a.periodo_id">
            <td>{{ nombre(a) }}</td>
            <td>{{ a.numeroControl }}</td>
            <td>{{ etiquetaPeriodo(a) }}</td>
            <td>
              {{ a.club || 'Club ya no disponible' }}
              <span v-if="a.club && a.club_activo === false" class="badge text-bg-secondary ms-1">Club ya no disponible</span>
              <span v-if="a.club_extemporaneo" class="badge text-bg-warning ms-1">Extemporáneo</span>
            </td>
            <td><span :class="['badge', a.apto ? 'text-bg-success' : 'text-bg-danger']">{{ a.apto ? 'Acreditado' : 'No acreditado' }}</span><div class="small text-muted">{{ a.motivo || 'Cumple criterios' }}</div></td>
            <td>{{ a.faltas ?? 0 }} <span class="small text-muted">(consecutivas: {{ a.consecutivas ?? 0 }})</span></td>
            <td>{{ a.evaluacion_id ? `${a.valor_numerico} / ${a.nivel_desempeno}` : 'Pendiente' }}</td>
            <td>
              <button type="button" class="btn btn-outline-primary btn-sm" @click="abrirReposicion(a)">Solicitar reposición</button>
            </td>
          </tr>
          <tr v-if="!filas.length"><td colspan="8" class="text-center text-muted py-4">No hay registros para los filtros seleccionados.</td></tr>
        </tbody>
      </table>
    </div>

    <div v-if="modal" class="modal-backdrop" @click.self="cerrarModal">
      <div class="modal-card" role="dialog" aria-modal="true">
        <h5 class="mb-3">Solicitud de reposición de constancia</h5>
        <p class="text-muted small">Se registrará la solicitud para {{ nombre(seleccionado) }} con el periodo vigente y el jefe de departamento actual al emitir la constancia.</p>
        <label class="form-label">Motivo de reposición</label>
        <textarea v-model="motivo" class="form-control mb-3" rows="3" placeholder="Describe el motivo"></textarea>
        <label class="form-label">Folio de pago (si ya existe)</label>
        <input v-model="folio" class="form-control mb-3" placeholder="Folio" />
        <label class="form-label">Monto</label>
        <input v-model.number="monto" type="number" min="0" step="0.01" class="form-control mb-3" />
        <p v-if="modalError" class="alert alert-danger">{{ modalError }}</p>
        <div class="d-flex justify-content-end gap-2">
          <button type="button" class="btn btn-outline-secondary" @click="cerrarModal">Cancelar</button>
          <button type="button" class="btn btn-primary" :disabled="ocupado" @click="guardarReposicion">{{ ocupado ? 'Guardando…' : 'Registrar solicitud' }}</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script>
import { getHistorialClubes, getPeriodos, gestionEscolarAccion } from '../servicios/api';
import { nombreCompleto } from '../servicios/nombres';
import { periodoMeses } from '../servicios/periodos';

export default {
  name: 'HistorialClubes',
  data() {
    return { filasBase: [], periodos: [], periodoId: '', clubFiltro: '', busqueda: '', cargando: false, error: '', modal: false, seleccionado: null, motivo: '', folio: '', monto: 0, modalError: '', ocupado: false };
  },
  computed: {
    clubesFiltro() {
      return [...new Set(this.filasBase.map(a => a.club).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
    },
    filas() {
      const q = this.busqueda.trim().toLowerCase();
      return this.filasBase.filter(a => {
        if (this.periodoId && String(a.periodo_id) !== String(this.periodoId)) return false;
        if (this.clubFiltro && String(a.club || '') !== this.clubFiltro) return false;
        if (!q) return true;
        return `${this.nombre(a)} ${a.numeroControl || ''}`.toLowerCase().includes(q);
      });
    }
  },
  async created() {
    this.cargando = true;
    try {
      const [historial, periodos] = await Promise.all([getHistorialClubes(), getPeriodos()]);
      this.filasBase = Array.isArray(historial) ? historial : [];
      this.periodos = Array.isArray(periodos) ? periodos : Array.isArray(periodos?.data) ? periodos.data : [];
    } catch (e) { this.error = e.message || 'No se pudo cargar el historial.'; }
    finally { this.cargando = false; }
  },
  methods: {
    nombre: nombreCompleto,
    etiquetaPeriodo(p) {
      const meses = periodoMeses(p?.fecha_inicio, p?.fecha_fin);
      const anio = String(p?.fecha_inicio || p?.fecha_fin || '').slice(0,4);
      return meses ? `${meses}${anio ? ' ' + anio : ''}` : (p?.nombre || p?.periodo || 'Periodo');
    },
    abrirReposicion(a) { this.seleccionado = a; this.motivo = ''; this.folio = ''; this.monto = 0; this.modalError = ''; this.modal = true; },
    cerrarModal() { if (!this.ocupado) this.modal = false; },
    async guardarReposicion() {
      if (!this.seleccionado) return;
      if (this.motivo.trim().length < 3) { this.modalError = 'Escribe un motivo de reposición.'; return; }
      this.ocupado = true; this.modalError = '';
      try {
        const solicitud = await gestionEscolarAccion({ accion: 'solicitar', alumno_id: Number(this.seleccionado.id), motivo: this.motivo.trim() });
        const solicitudId = solicitud?.data?.solicitud_id || solicitud?.solicitud_id || null;
        if (this.folio.trim()) {
          await gestionEscolarAccion({ accion: 'pago', alumno_id: Number(this.seleccionado.id), folio: this.folio.trim(), monto: Number(this.monto || 0), solicitud_id: solicitudId, verificado: true });
        }
        this.modal = false;
      } catch (e) { this.modalError = e.message || 'No se pudo registrar la solicitud.'; }
      finally { this.ocupado = false; }
    }
  }
};
</script>

<style scoped>
.modal-backdrop { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 16px; }
.modal-card { width: min(560px, 100%); background: #fff; border-radius: 18px; padding: 24px; box-shadow: 0 20px 60px rgba(15,23,42,.18); }
</style>