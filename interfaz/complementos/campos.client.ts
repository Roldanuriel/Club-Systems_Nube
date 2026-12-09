const MENSAJE_NUMERICO = 'Este campo es solo numérico'

const PALABRAS = `
el la los las un una unos unas este esta estos estas ese esa esos esas aquel aquella aquellos aquellas lo
a ante bajo con contra de del desde en entre hacia hasta mediante para por sin sobre tras
y o u ni pero si porque aunque cuando mientras como así que quien cual quienes cuales cuál
yo tú usted él ella ello nosotros nosotras vosotros vosotras ellos ellas me te se nos os les
mi mí tu tus su sus nuestro nuestra nuestros nuestras sí no
ser soy eres es somos sois son era eras éramos fueron siendo sido estar estoy estás está estamos estáis están
estaba estuvieron estado tener tengo tienes tiene tenemos tenéis tienen tuve tenido hacer hago haces hace hacemos
hacéis hacen hecho ir voy vas va vamos vais van fui ido venir vengo vienes viene venimos vienen vino venido
decir digo dices dice decimos dicen dije dicho ver veo ves ve vemos ven vi visto dar doy das da damos dan di dado
saber sé sabes sabe sabemos saben supe sabido querer quiero quieres quiere queremos quieren quise querido
poder puedo puedes puede podemos pueden pude podido deber debo debes debe debemos deben debí debido
necesitar necesito necesitas necesita necesitamos necesitan necesité necesario necesaria necesarios necesarias
gustar gusta gustan gusto gustado gustaría gustarían gustarías gustaríamos gustaríais
hablar comer vivir trabajar estudiar registrar inscribir revisar corregir guardar enviar recibir
hay había hubo habrá habrían hayan haya siendo existe existen existió existieron
familia casa hogar escuela colegio instituto universidad tecnológico tecnológica técnico técnica alumno alumna alumnos alumnas
estudiante estudiantes profesor profesora maestro maestra director directora jefe jefa responsable responsables
monitor monitora usuarios usuario contraseña contraseñas cuenta cuentas sesión sistema aplicaciones aplicación
programa programas proyecto proyectos club clubes actividad actividades evento eventos evaluación evaluaciones
periodo periodos reinscripción reinscripciones constancia constancias auditoría registro registros
reporte reportes lista listas asistencia asistencias falta faltas calificación calificaciones calificar
nota notas examen exámenes prueba pruebas tarea tareas práctica prácticas trabajo trabajos
documento documentos formato formatos archivo archivos imagen imágenes fotografía foto fotos
correo mensaje mensajes teléfono números número control nombre nombres apellido apellidos
paterno materno carrera carreras ingeniería ingeniero ingeniera civil industrial sistemas
computacionales gestión empresarial administración arquitectura mecatrónica licenciatura
semestre semestres grupo grupos salón aulas aula taller talleres laboratorio biblioteca
cancha gimnasio escenario danza folclórica robótica ajedrez fútbol basquetbol voleibol
natación atletismo música teatro arte artes cultura cultural deporte deportes
planes plan escolar escolares institucional institucionales académico académica academia
electrónica electrónico eléctrico eléctrica teléfono telefónico matemática matemáticas
español historia histórico histórica geografía física química biología inglés público pública privado privada
bueno buena buenos buenas malo mala malos malas grande grandes pequeño pequeña pequeños pequeñas
nuevo nueva nuevos nuevas antiguo antigua importantes importante disponible disponibles
activo activa activos activas pendiente pendientes registrado registrada registrados registradas
correcto correcta correctos incorrecto incorrecta numérico numérica numéricos numéricas
solo sola solos solas profundos profunda medio media medios medias pastel planetario planetaria
cálido cálida frío fría claro clara oscuro oscura cálidos cálidas
muy más menos mucho mucha muchos muchas poco poca pocos pocas aquí allí acá allá ahora hoy ayer mañana aún
siempre nunca veces bien mejor peor rápido despacio primero segunda tercero tercera último última
otro otra otros otras mismo misma mismos mismas cada todo todos toda todas nada algo alguien nadie
durante antes después contra entre también todavía quizá tal vez adiós árbol área corazón razón situación
información educación nación sección dirección atención solución revisión versión opción función
presentación inscripción descripción asignación ubicación coordinación autorización certificación
computadora computadoras ventana ventanas silla sillas mesa mesas libro libros cuaderno cuadernos lápiz lápices papel papeles
juan carlos pérez garcía lópez gonzález rodríguez hernández martínez ruiz torres domínguez vázquez
cruz salazar soto mendoza juárez aguilar ramírez fernández dávila castillo medina ortiz
ana maría guadalupe José Manuel Francisco Javier Miguel Ángel pedro pablo luis alejandro rafael
ricardo roberto daniel david Fernando Gerardo Héctor Ignacio Jesús Jorge Julio Karla Laura
Lucía Lucas Mariana Marisol Natalia Patricia Paulina Rocío Sandra Sara Sofía Teresa Valeria
Verónica Victoria Xóchitl Rosa Carmen Beatriz Claudia Elena Emilia Gabriela Isabel Jacqueline
Mónica Paola Renata Susana
`.trim().split(/\s+/)

function normalizar(palabra: string): string {
  return palabra.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

function tieneTilde(palabra: string): boolean {
  return /[\u00C0-\u024F]/.test(palabra)
}

const DICCIONARIO = new Set<string>()
const NORMALIZADAS = new Map<string, string[]>()

for (const palabra of PALABRAS) {
  const baja = palabra.toLowerCase()
  DICCIONARIO.add(baja)
  const clave = normalizar(baja)
  const variantes = NORMALIZADAS.get(clave) ?? []
  if (!variantes.includes(baja)) variantes.push(baja)
  NORMALIZADAS.set(clave, variantes)
}

function distancia(a: string, b: string): number {
  if (a === b) return 0
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const actual = [i]
    for (let j = 1; j <= b.length; j++) {
      actual[j] = Math.min(
        actual[j - 1]! + 1,
        anterior[j]! + 1,
        anterior[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)
      )
    }
    anterior = actual
  }
  return anterior[b.length]!
}

function preferida(variantes: string[]): string {
  return variantes.find(tieneTilde) ?? variantes[0]!
}

function sugerencias(clave: string): string[] {
  const limite = clave.length <= 5 ? 2 : 3
  const vistas = new Set<string>()
  const candidatas: Array<{ palabra: string; distancia: number }> = []

  NORMALIZADAS.forEach((variantes, normalizada) => {
    const d = distancia(clave, normalizada)
    if (d === 0 || d > limite) return
    const palabra = preferida(variantes)
    if (vistas.has(palabra)) return
    vistas.add(palabra)
    candidatas.push({ palabra, distancia: d })
  })

  return candidatas
    .sort((a, b) => a.distancia - b.distancia || a.palabra.localeCompare(b.palabra, 'es'))
    .slice(0, 3)
    .map(c => c.palabra)
}

type Diagnostico = {
  palabra: string
  tipo: 'acento' | 'desconocida'
  propuestas: string[]
}

function diagnosticar(palabra: string): Diagnostico | null {
  const exacta = palabra.toLowerCase()
  const clave = normalizar(exacta)
  if (clave.length < 3) return null
  if (DICCIONARIO.has(exacta)) return null

  const variantes = NORMALIZADAS.get(clave)
  if (variantes) {
    const acentuadas = variantes.filter(tieneTilde)
    if (acentuadas.length) {
      return { palabra, tipo: 'acento', propuestas: acentuadas.slice(0, 3) }
    }
    return null
  }

  const consonantada = /[^aeiouáéíóú]{4,}/.test(clave)
  const sinVocales = !/[aeiouáéíóú]/.test(clave)
  if (!sinVocales && !consonantada) return null

  return { palabra, tipo: 'desconocida', propuestas: sugerencias(clave) }
}

function conservarMayuscula(original: string, reemplazo: string): string {
  const mayuscula = /^\p{Lu}/u.test(original)
  return mayuscula ? reemplazo.charAt(0).toUpperCase() + reemplazo.slice(1) : reemplazo
}

const TIPOS_IGNORADOS = new Set(['hidden', 'password', 'checkbox', 'radio', 'file', 'button', 'submit', 'reset', 'color', 'range', 'date', 'month', 'week', 'time'])
const NUMERICO = /(numero(?:\s+de\s+)?[\s_-]*control|n[uú]mero(?:\s+de\s+)?[\s_-]*control|telefono|tel[eé]fono|cupo|anio|a[nñ]o|semestre|monto|peso|porcentaje|precio|cantidad|matricula|matr[ií]cula|codigo|c[oó]digo|[0-9]+\s*d[ií]gitos)/i
const IDENTIFICADOR = /(usuario|user|contraseña|password|clave|numero|n[uú]mero|telefono|tel[eé]fono|codigo|c[oó]digo|control|matricula|matr[ií]cula|buscar|search|correo|email)/i

const avisos = new WeakMap<HTMLInputElement | HTMLTextAreaElement, HTMLElement>()

function textoRelacionado(campo: HTMLInputElement | HTMLTextAreaElement): string {
  const contenedor = campo.closest('.form-field, .form-group, .col-md-4, .col-md-3, .col-md-2, label') as HTMLElement | null
  const etiqueta = contenedor?.querySelector('label')?.textContent || ''
  return [campo.name, campo.id, campo.placeholder, campo.getAttribute('aria-label') || '', etiqueta].join(' ')
}

function esNumerico(campo: HTMLInputElement): boolean {
  if (campo.type === 'search' || campo.dataset.numerico === 'false') return false
  if (/nombre.*(?:control|matr[ií]cula)|(?:buscar|b[uú]squeda|search)/i.test(textoRelacionado(campo))) return false
  if (campo.type === 'number') return true
  if (campo.getAttribute('inputmode') === 'numeric' || campo.getAttribute('inputmode') === 'decimal') return true
  return NUMERICO.test(textoRelacionado(campo))
}

function crearAviso(campo: HTMLInputElement | HTMLTextAreaElement, clase: string): HTMLElement {
  const anterior = avisos.get(campo)
  if (anterior && anterior.classList.contains(clase)) return anterior

  const aviso = document.createElement('div')
  aviso.className = clase
  const entrada = campo.closest('.entrada')
  if (entrada) entrada.insertAdjacentElement('afterend', aviso)
  else campo.insertAdjacentElement('afterend', aviso)
  avisos.set(campo, aviso)
  return aviso
}

function quitarAviso(campo: HTMLInputElement | HTMLTextAreaElement): void {
  avisos.get(campo)?.remove()
  avisos.delete(campo)
  campo.classList.remove('campo-numerico-alerta', 'campo-ortografia-alerta')
  campo.removeAttribute('aria-invalid')
}

function validarNumerico(campo: HTMLInputElement): void {
  const valor = campo.value || ''

  /* La alerta aparece únicamente cuando se escribe una letra. */
  if (!/\p{L}/u.test(valor)) {
    quitarAviso(campo)
    return
  }

  const aviso = crearAviso(campo, 'numeric-hint')
  aviso.hidden = false
  aviso.classList.add('visible')
  if (aviso.textContent !== MENSAJE_NUMERICO) aviso.textContent = MENSAJE_NUMERICO
  campo.classList.add('campo-numerico-alerta')
  campo.setAttribute('aria-invalid', 'true')
}

function reemplazarPalabra(campo: HTMLInputElement | HTMLTextAreaElement, original: string, reemplazo: string): void {
  campo.value = (campo.value || '').replace(/[\p{L}]+/gu, token =>
    normalizar(token) === normalizar(original) ? conservarMayuscula(token, reemplazo) : token
  )
  campo.dispatchEvent(new Event('input', { bubbles: true }))
  campo.focus()
  analizarTexto(campo)
}

function mostrarOrtografia(campo: HTMLInputElement | HTMLTextAreaElement, diagnostico: Diagnostico): void {
  const aviso = crearAviso(campo, 'ortografia-alerta')
  const clave = `${diagnostico.tipo}:${normalizar(diagnostico.palabra)}`
  if (aviso.dataset.diagnostico === clave) return

  aviso.dataset.diagnostico = clave
  aviso.textContent = ''

  const etiqueta = document.createElement('span')
  etiqueta.className = 'etiqueta'
  etiqueta.textContent = diagnostico.tipo === 'acento' ? 'Tilde faltante o incorrecta: ' : 'Palabra no reconocida: '
  aviso.appendChild(etiqueta)

  const resaltada = document.createElement('span')
  resaltada.className = 'palabra'
  resaltada.textContent = `“${diagnostico.palabra}”`
  aviso.appendChild(resaltada)

  if (diagnostico.propuestas.length) {
    const texto = document.createElement('span')
    texto.textContent = 'Corregir:'
    aviso.appendChild(texto)
    diagnostico.propuestas.forEach(propuesta => {
      const boton = document.createElement('button')
      boton.type = 'button'
      const etiquetaCorreccion = conservarMayuscula(diagnostico.palabra, propuesta)
      boton.textContent = etiquetaCorreccion
      boton.title = `Reemplazar “${diagnostico.palabra}” por “${etiquetaCorreccion}”`
      boton.addEventListener('click', () => reemplazarPalabra(campo, diagnostico.palabra, propuesta))
      aviso.appendChild(boton)
    })
  }

  campo.classList.add('campo-ortografia-alerta')
  campo.setAttribute('aria-invalid', 'true')
}

function analizarTexto(campo: HTMLInputElement | HTMLTextAreaElement): void {
  if (IDENTIFICADOR.test(textoRelacionado(campo))) {
    quitarAviso(campo)
    return
  }

  const palabras = Array.from((campo.value || '').matchAll(/[\p{L}]+/gu), m => m[0])
  const diagnostico = palabras.map(diagnosticar).find(Boolean)

  if (!diagnostico) {
    quitarAviso(campo)
    return
  }

  mostrarOrtografia(campo, diagnostico)
}

function aplicarAtributos(campo: HTMLInputElement | HTMLTextAreaElement, numerico: boolean, inputmode?: string): void {
  const atributos: Record<string, string> = {
    autocomplete: 'off',
    autocorrect: 'off',
    'data-lpignore': 'true',
    'data-1p-ignore': 'true',
    'data-form-type': 'other'
  }

  if (numerico) {
    atributos.spellcheck = 'false'
    if (inputmode) atributos.inputmode = inputmode
    if (campo.getAttribute('title') === MENSAJE_NUMERICO) campo.removeAttribute('title')
  } else {
    atributos.spellcheck = 'true'
    atributos.lang = 'es-MX'
    atributos.autocapitalize = 'sentences'
  }

  for (const [clave, valor] of Object.entries(atributos)) {
    if (campo.getAttribute(clave) !== valor) campo.setAttribute(clave, valor)
  }
}

function procesarCampo(nodo: Node): void {
  if (!(nodo instanceof HTMLInputElement) && !(nodo instanceof HTMLTextAreaElement)) return
  const campo = nodo
  if (campo instanceof HTMLInputElement && TIPOS_IGNORADOS.has(campo.type)) return
  if (campo.dataset.campoProcesado === 'true') return

  campo.dataset.campoProcesado = 'true'

  if (campo instanceof HTMLInputElement && esNumerico(campo)) {
    const decimal = campo.step === 'any' || /^\d+\.\d+$/.test(campo.step || '')
    const modo = decimal ? 'decimal' : 'numeric'
    campo.dataset.numerico = 'true'
    campo.dataset.decimal = decimal ? 'true' : 'false'
    aplicarAtributos(campo, true, modo)

    const aviso = crearAviso(campo, 'numeric-hint')
    aviso.hidden = true
    aviso.classList.remove('visible')
    aviso.textContent = MENSAJE_NUMERICO

    campo.addEventListener('input', () => validarNumerico(campo))
    campo.addEventListener('change', () => validarNumerico(campo))
    return
  }

  aplicarAtributos(campo, false)
  campo.addEventListener('input', () => analizarTexto(campo))
  campo.addEventListener('blur', () => analizarTexto(campo))
}

function reforzarCampo(nodo: Node): void {
  if (!(nodo instanceof HTMLInputElement) && !(nodo instanceof HTMLTextAreaElement)) return
  if (nodo instanceof HTMLInputElement && TIPOS_IGNORADOS.has(nodo.type)) return

  if (nodo.dataset.campoProcesado !== 'true') {
    procesarCampo(nodo)
    return
  }

  const numerico = nodo.dataset.numerico === 'true'
  const modo = nodo.dataset.decimal === 'true' ? 'decimal' : 'numeric'
  aplicarAtributos(nodo, numerico, modo)
}

function procesarTodo(raiz: ParentNode = document): void {
  if (raiz instanceof HTMLFormElement && raiz.getAttribute('autocomplete') !== 'off') {
    raiz.setAttribute('autocomplete', 'off')
  }
  raiz.querySelectorAll('form').forEach(formulario => {
    if (formulario.getAttribute('autocomplete') !== 'off') formulario.setAttribute('autocomplete', 'off')
  })
  raiz.querySelectorAll('input, textarea').forEach(procesarCampo)
}

export default defineNuxtPlugin(nuxtApp => {
  if (typeof document === 'undefined') return

  nuxtApp.hook('app:mounted', () => {
    document.documentElement.lang = 'es-MX'
    procesarTodo()

    const observador = new MutationObserver(cambios => {
      for (const cambio of cambios) {
        if (cambio.type === 'attributes') {
          if (cambio.target instanceof Element && cambio.target.matches('input, textarea')) {
            reforzarCampo(cambio.target)
          }
          continue
        }

        cambio.addedNodes.forEach(nodo => {
          if (!(nodo instanceof Element)) return
          if (nodo.matches('form')) procesarTodo(nodo)
          if (nodo.matches('input, textarea')) reforzarCampo(nodo)
          procesarTodo(nodo)
        })
      }
    })

    observador.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['type', 'autocomplete', 'spellcheck', 'lang', 'autocorrect']
    })
  })
})
