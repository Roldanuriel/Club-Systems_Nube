<template>
  <div class="selector-club asistente-type-selector" role="radiogroup" aria-label="Selecciona club">
    <button
      v-for="club in clubes"
      :key="club.id ?? club.nombre"
      type="button"
      class="asistente-type-card selector-club-card"
      :class="{ 'asistente-type-active': esSeleccionado(club) }"
      role="radio"
      :aria-checked="esSeleccionado(club)"
      @click="seleccionar(club)"
    >
      <div class="asistente-type-icon-wrap" :class="{ 'asistente-icon-active': esSeleccionado(club) }">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
          <circle cx="10" cy="7" r="3.2"/>
          <path d="M3.5 17c.6-3.4 3.2-5.4 6.5-5.4s5.9 2 6.5 5.4" stroke-linecap="round"/>
        </svg>
      </div>
      <div class="asistente-type-info">
        <span class="asistente-type-name">{{ club.nombre }}</span>
        <span class="asistente-type-desc">{{ etiquetaTipo(club) }} · {{ disponible(club) }} lugares disponibles</span>
      </div>
      <div class="asistente-type-radio" :class="{ 'asistente-radio-checked': esSeleccionado(club) }">
        <div class="asistente-radio-dot"></div>
      </div>
    </button>
    <p v-if="!clubes.length" class="selector-club-vacio">{{ soloConCupo ? 'No hay clubs con cupo disponible en este momento.' : 'No hay clubs registrados. Crea un club en la sección Clubes antes de registrar alumnos.' }}</p>
  </div>
</template>
<script>
export default {
  name: 'SelectorClub',
  props: {
    clubs: { type: Array, default: () => [] },
    modelValue: { default: '' }
  },
  emits: ['update:modelValue'],
  props: {
    clubs: { type: Array, default: () => [] },
    modelValue: { default: '' },
    soloConCupo: { type: Boolean, default: false }
  },
  computed: {
    clubes() {
      const lista = [...(this.clubs || [])]
        .filter(c => c && c.activo !== false && c.activo !== 0)
        .filter(c => !this.soloConCupo || this.tieneCupo(c))
        .sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'));
      return lista;
    }
  },
  methods: {
    esSeleccionado(club) {
      return String(this.modelValue ?? '') !== '' && String(this.modelValue) === String(club.id ?? club.nombre);
    },
    seleccionar(club) {
      this.$emit('update:modelValue', club.id ?? club.nombre);
    },
    etiquetaTipo(club) {
      const tipo = String(club.tipo || '').toUpperCase();
      if (tipo === 'DEPORTIVO') return 'Deportivo';
      if (tipo === 'CULTURAL') return 'Cultural';
      return tipo || 'Sin categoría';
    },
    disponible(club) {
      const cupo = Number(club.cupo ?? club.cupo_limite ?? 0);
      const ocupados = Number(club.ocupados ?? club.cupo_ocupado ?? 0);
      return cupo ? Math.max(0, cupo - ocupados) : 0;
    },
    tieneCupo(club) {
      return this.disponible(club) > 0;
    }
  }
};
</script>
<style scoped src="./AsistenteRegistro.css"></style>
<style scoped>
.selector-club {
  grid-template-columns: repeat(auto-fit, minmax(min(260px, 100%), 1fr));
}
.selector-club-card {
  width: 100%;
  text-align: left;
  font: inherit;
}
.selector-club-vacio {
  grid-column: 1 / -1;
  margin: 0;
  padding: 16px;
  border: 1px dashed #cbd9ee;
  border-radius: 12px;
  color: #64748b;
  font-size: 0.85rem;
}
</style>
