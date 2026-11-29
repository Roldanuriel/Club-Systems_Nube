<template>
  <div class="asistente-editor">
    <div class="asistente-register-header">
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
          <h5 class="modal-title">{{ titulo }}</h5>
          <p class="asistente-header-subtitle">{{ subtitulo }}</p>
        </div>
      </div>

      <button
        v-if="enModal"
        type="button"
        class="btn-close"
        data-bs-dismiss="modal"
        aria-label="Cerrar"
        @click="$emit('cancel')"
      ></button>

      <div class="asistente-step-navigation" aria-label="Progreso del registro">
        <div class="asistente-step-track">
          <div v-for="(etiqueta, i) in pasos" :key="etiqueta" class="asistente-step-dot-wrapper">
            <div
              class="asistente-step-dot"
              :class="{ 'asistente-step-current': paso === i + 1, 'asistente-step-done': paso > i + 1 }"
            >
              <span v-if="paso <= i + 1" class="asistente-dot-number">{{ i + 1 }}</span>
              <svg v-else class="asistente-dot-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <span class="asistente-step-label-mini">{{ etiqueta }}</span>
          </div>
          <div class="asistente-connector-lines">
            <div
              v-for="i in pasos.length - 1"
              :key="'linea-' + i"
              class="asistente-connector"
              :class="{ 'asistente-connector-filled': paso > i }"
            ></div>
          </div>
        </div>
      </div>
    </div>

    <div class="asistente-workspace-divider"></div>

    <div class="asistente-register-body" :class="bodyClass">
      <transition name="asistente-fade">
        <div v-if="error" class="asistente-error-banner" role="alert">
          <span class="asistente-banner-icon" aria-hidden="true">!</span>
          <span>{{ error }}</span>
          <button type="button" class="asistente-banner-dismiss" aria-label="Cerrar aviso" @click="$emit('clear-error')">×</button>
        </div>
      </transition>

      <transition name="asistente-step-slide" mode="out-in">
        <div :key="paso" class="asistente-form-step-panel">
          <slot />
        </div>
      </transition>
    </div>

    <div class="asistente-register-footer">
      <button
        v-if="paso > 1"
        type="button"
        class="asistente-footer-btn asistente-back-btn"
        @click="$emit('back')"
      >
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4L5 9L11 14" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Atrás
      </button>
      <span v-else></span>

      <button
        type="button"
        class="asistente-cancel-link"
        :data-bs-dismiss="enModal ? 'modal' : undefined"
        @click="$emit('cancel')"
      >
        Cancelar
      </button>

      <button
        v-if="paso < pasos.length"
        type="button"
        class="asistente-footer-btn asistente-next-btn"
        :disabled="siguienteDeshabilitado"
        @click="$emit('next')"
      >
        Continuar
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M7 4L13 9L7 14" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </button>
      <button
        v-else
        type="button"
        class="asistente-footer-btn asistente-confirm-btn"
        :disabled="confirmarDeshabilitado"
        @click="$emit('confirm')"
      >
        <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 1.5C13.1421 1.5 16.5 4.85786 16.5 9C16.5 13.1421 13.1421 16.5 9 16.5C4.85786 16.5 1.5 13.1421 1.5 9C1.5 4.85786 4.85786 1.5 9 1.5Z"/>
          <path d="M6.25 9L7.75 10.5L11.75 6.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        {{ confirmarTexto }}
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AsistenteRegistro',
  props: {
    titulo: { type: String, required: true },
    subtitulo: { type: String, default: 'Sistema de Gestión de Clubes Estudiantiles' },
    pasos: { type: Array, default: () => ['Datos', 'Detalles', 'Confirmar'] },
    paso: { type: Number, default: 1 },
    error: { type: String, default: '' },
    enModal: { type: Boolean, default: true },
    confirmarTexto: { type: String, default: 'Confirmar registro' },
    siguienteDeshabilitado: { type: Boolean, default: false },
    confirmarDeshabilitado: { type: Boolean, default: false },
    bodyClass: { type: String, default: '' }
  },
  emits: ['back', 'next', 'confirm', 'cancel', 'clear-error']
};
</script>

<style src="./AsistenteRegistro.css"></style>
