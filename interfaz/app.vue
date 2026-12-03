<template>
  <div>
    <NuxtPage />
    <Transition name="descarga-fade">
      <div v-if="descarga.activo" class="descarga-overlay" role="status" aria-live="polite" aria-atomic="true">
        <div class="descarga-card">
          <div class="descarga-icono" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M12 3v10m0 0 4-4m-4 4-4-4M5 17v1a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <p class="descarga-titulo">{{ descarga.titulo }}</p>
          <p class="descarga-detalle">{{ descarga.detalle }}</p>
          <div class="descarga-barra" aria-hidden="true"><span :style="{ width: descarga.progreso + '%' }"></span></div>
          <p class="descarga-progreso">{{ Math.round(descarga.progreso) }}%</p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { estadoDescarga as descarga } from './servicios/estado-descarga.js';
</script>

<style scoped>
.descarga-overlay{position:fixed;inset:0;z-index:5000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(15,23,42,.28);backdrop-filter:blur(4px)}
.descarga-card{width:min(420px,100%);background:#fff;border-radius:20px;padding:28px 28px 22px;box-shadow:0 20px 60px rgba(15,23,42,.18);text-align:center}
.descarga-icono{width:56px;height:56px;margin:0 auto 14px;border-radius:16px;display:grid;place-items:center;background:linear-gradient(135deg,#e8f1ff,#eefbf5);color:#245cdb}
.descarga-icono svg{width:28px;height:28px;animation:descarga-bounce 1.4s ease-in-out infinite}
.descarga-titulo{margin:0;font:700 1.05rem/1.3 'Manrope','Segoe UI',sans-serif;color:#183153}
.descarga-detalle{margin:8px 0 18px;font:500 .88rem/1.5 'Inter','Segoe UI',sans-serif;color:#5d718d}
.descarga-barra{height:8px;border-radius:999px;background:#e8eef8;overflow:hidden}
.descarga-barra span{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#245cdb,#3bb3a3);transition:width .35s ease}
.descarga-progreso{margin:10px 0 0;font:700 .75rem/1 'Inter','Segoe UI',sans-serif;color:#245cdb;letter-spacing:.04em}
.descarga-fade-enter-active,.descarga-fade-leave-active{transition:opacity .25s ease}
.descarga-fade-enter-from,.descarga-fade-leave-to{opacity:0}
@keyframes descarga-bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
@media(prefers-reduced-motion:reduce){.descarga-icono svg,.descarga-barra span,.descarga-fade-enter-active,.descarga-fade-leave-active{animation:none;transition:none}}
</style>
