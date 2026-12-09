<template>
<Teleport to="body"><Transition name="aviso-guardado"><aside v-if="visible && mensaje" class="aviso-guardado" :class="{fallo}" :role="fallo ? 'alert' : 'status'" aria-live="polite" aria-atomic="true"><span class="aviso-icono" aria-hidden="true">{{ fallo ? '!' : '✓' }}</span><div><strong>{{ fallo ? 'No se pudo completar' : 'Guardado correctamente' }}</strong><p>{{ mensaje }}</p></div><button type="button" aria-label="Cerrar aviso" @click="cerrar">×</button></aside></Transition></Teleport>
</template>
<script setup>
import { ref, watch, onBeforeUnmount } from 'vue';
const props=defineProps({mensaje:String,fallo:Boolean});const emit=defineEmits(['cerrar']);const visible=ref(false);let timer;
function cerrar(){clearTimeout(timer);visible.value=false;emit('cerrar');}
watch(()=>[props.mensaje,props.fallo],()=>{clearTimeout(timer);visible.value=Boolean(props.mensaje);if(visible.value)timer=setTimeout(cerrar,props.fallo?8000:4500);},{immediate:true});
onBeforeUnmount(()=>clearTimeout(timer));
</script>
<style scoped>
.aviso-guardado{position:fixed;z-index:10000;left:50%;top:24px;transform:translateX(-50%);width:min(480px,calc(100vw - 32px));display:flex;gap:14px;align-items:center;padding:20px;border:1px solid #a9dec4;border-radius:20px;background:#f1fff7;color:#165d3e;box-shadow:0 16px 48px #18315330;font-family:'Segoe UI',sans-serif}.aviso-icono{display:grid;place-items:center;flex-shrink:0;width:40px;height:40px;border-radius:50%;background:#d0f1df;font-size:26px}.aviso-guardado strong{font-size:17px}.aviso-guardado p{margin:5px 0 0;font-size:14px;line-height:1.45}.aviso-guardado button{margin-left:auto;align-self:flex-start;background:none;border:0;color:inherit;font-size:25px;cursor:pointer}.aviso-guardado.fallo{background:#fff3f3;border-color:#f0bcbc;color:#9f2525}.fallo .aviso-icono{background:#fbdada}.aviso-guardado-enter-active,.aviso-guardado-leave-active{transition:opacity .2s,translate .2s}.aviso-guardado-enter-from,.aviso-guardado-leave-to{opacity:0;translate:0 -12px}@media(prefers-reduced-motion:reduce){.aviso-guardado-enter-active,.aviso-guardado-leave-active{transition:none}}
</style>
