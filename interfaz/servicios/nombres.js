function valor(persona, clave) {
  const fuente = persona || {};
  return String(fuente[clave] ?? fuente[clave.replace(/([A-Z])/g, '_$1').toLowerCase()] ?? '').trim();
}

export function nombreCompleto(persona) {
  if (!persona) return '';
  if (typeof persona === 'string') return persona.trim();
  const apellidoP = valor(persona, 'apellidoP');
  const apellidoM = valor(persona, 'apellidoM');
  const nombre = valor(persona, 'nombre');
  const apellidos = [apellidoP, apellidoM].filter(Boolean).join(' ');
  return apellidos ? `${apellidos}${nombre ? `, ${nombre}` : ''}` : nombre;
}

export function claveOrdenNombre(persona) {
  return nombreCompleto(persona)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
