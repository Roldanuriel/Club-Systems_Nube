import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { requireUser } from '../../utilidades/autenticacion';
import { transaction } from '../../utilidades/conexion';
import { audit } from '../../utilidades/auditoria';
import { textPattern, titleCase } from '../../utilidades/validacion';
const passwordRule = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8}$/;
const usernameRule = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8}$/;
// Los campos numéricos opcionales llegan como "" cuando el formulario no los usa
// (por ejemplo, carrera y semestre en un usuario de Oficina). Se tratan como ausentes.
const optionalId = z.preprocess(
  value => value === '' || value === null || value === undefined ? undefined : value,
  z.coerce.number().int().positive().optional()
);
const FIELD_LABELS: Record<string, string> = {
  nombre: 'Nombre(s)',
  apellidoP: 'Apellido paterno',
  apellidoM: 'Apellido materno',
  usuario: 'Usuario',
  password: 'Contraseña',
  tipo: 'Tipo de usuario',
  numeroControl: 'Número de control',
  telefono: 'Teléfono',
  carrera: 'Carrera',
  carrera_id: 'Carrera',
  semestre: 'Semestre',
  semestre_id: 'Semestre',
  club_asignado: 'Club asignado',
  foto: 'Foto'
};
const FIELD_MESSAGES: Record<string, string> = {
  nombre: 'Escribe el nombre (solo letras, máximo 50).',
  apellidoP: 'Escribe el apellido paterno (solo letras, máximo 50).',
  apellidoM: 'El apellido materno debe tener solo letras (máximo 50).',
  usuario: 'Debe tener exactamente 8 caracteres alfanuméricos, con letras y números.',
  password: 'Debe tener exactamente 8 caracteres, con mayúscula, minúscula, número y carácter especial.',
  tipo: 'Selecciona un tipo de usuario válido.',
  numeroControl: 'Debe tener exactamente 8 dígitos.',
  telefono: 'Debe tener entre 7 y 15 dígitos.',
  carrera: 'Selecciona una carrera válida.',
  carrera_id: 'Selecciona una carrera válida.',
  semestre: 'Selecciona un semestre válido.',
  semestre_id: 'Selecciona un semestre válido.',
  club_asignado: 'Selecciona un club válido.',
  foto: 'La ruta de la foto no es válida.'
};
const requestSchema = z.object({
  nombre: z.string().trim().min(1).max(50),
  apellidoP: z.string().trim().min(1).max(50),
  apellidoM: z.string().trim().max(50).default(''),
  usuario: z.string().regex(usernameRule),
  password: z.string().regex(passwordRule),
  tipo: z.enum(['OFICINA', 'MONITOR']),
  numeroControl: z.string().regex(/^\d{8}$/).nullish().or(z.literal('')),
  telefono: z.string().regex(/^\d{7,15}$/).nullish().or(z.literal('')),
  carrera: optionalId,
  carrera_id: optionalId,
  semestre: optionalId,
  semestre_id: optionalId,
  club_asignado: optionalId,
  foto: z.string().max(255).nullish()
}).superRefine((value, context) => {
  if (value.tipo === 'MONITOR' && (!value.numeroControl || !value.telefono || !(value.carrera_id || value.carrera) || !(value.semestre_id || value.semestre))) {
    context.addIssue({
      code: 'custom',
      message: 'Para MONITOR son obligatorios número de control, teléfono, carrera y semestre'
    });
  }
});
export default defineEventHandler(async event => {
  const creator = await requireUser(event, ['SUPERADMIN']);
  const validatedBody = requestSchema.safeParse(await readBody(event));
  if (!validatedBody.success) {
    const issues = validatedBody.error.issues.map(issue => {
      const campo = issue.path.length ? String(issue.path[0]) : 'general';
      return {
        campo,
        etiqueta: FIELD_LABELS[campo] || 'Datos generales',
        mensaje: issue.code === 'custom' ? issue.message : (FIELD_MESSAGES[campo] || 'Valor inválido.')
      };
    });
    const etiquetas = [...new Set(issues.map(issue => issue.etiqueta))];
    throw createError({
      statusCode: 422,
      statusMessage: `Revisa: ${etiquetas.join(', ')}`,
      data: { issues }
    });
  }
  const value = validatedBody.data;
  const names = [value.nombre, value.apellidoP, value.apellidoM].map(titleCase);
  const nameFields = ['nombre', 'apellidoP', 'apellidoM'] as const;
  const invalidNameField = nameFields.find((campo, index) => {
    const name = names[index];
    return Boolean(name && !textPattern.test(name));
  });
  if (invalidNameField) throw createError({
    statusCode: 422,
    statusMessage: `Revisa: ${FIELD_LABELS[invalidNameField]}`,
    data: {
      issues: [{
        campo: invalidNameField,
        etiqueta: FIELD_LABELS[invalidNameField],
        mensaje: 'Solo debe contener letras.'
      }]
    }
  });
  const role = value.tipo === 'OFICINA' ? 'ADMIN' : 'MONITOR';
  const password = await bcrypt.hash(value.password, 12);
  const [nombre = '', apellidoP = '', apellidoM = ''] = names;
  try {
    const id = await transaction(async connection => {
      const [result] = await connection.execute(`INSERT INTO usuarios (nombre, apellidoP, apellidoM, numeroControl, telefono, carrera_id, semestre_id, usuario, password, tipo, club_asignado, foto, rol_id, creado_por, cambio_password_requerido)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, (SELECT id FROM roles WHERE nombre = ? LIMIT 1), ?, 1)`, [nombre, apellidoP, apellidoM, value.numeroControl || null, value.telefono || null, value.carrera_id || value.carrera || null, value.semestre_id || value.semestre || null, value.usuario, password, value.tipo, value.club_asignado || null, value.foto || null, role, creator.id]);
      const userId = Number((result as {
        insertId: number;
      }).insertId);
      if (value.tipo === 'MONITOR' && value.club_asignado) await connection.execute('INSERT INTO usuario_club (usuario_id, club_id, fecha_asignacion, activo, asignado_por) VALUES (?, ?, CURDATE(), 1, ?)', [userId, value.club_asignado, creator.id]);
      return userId;
    });
    await audit(creator.id, 'USUARIO_CREADO', `Usuario ${id}: ${value.usuario}, rol ${role}`);
    setResponseStatus(event, 201);
    return {
      status: 'success',
      message: 'Usuario registrado exitosamente',
      id
    };
  } catch (error: any) {
    if (error?.code === 'ER_DUP_ENTRY') {
      const detalle = String(error?.detail || error?.message || '');
      const esControl = /numero_?control/i.test(detalle);
      const campo = esControl ? 'numeroControl' : 'usuario';
      throw createError({
        statusCode: 409,
        statusMessage: esControl ? 'Ese número de control ya está registrado' : 'Ese nombre de usuario ya está registrado',
        data: {
          issues: [{
            campo,
            etiqueta: FIELD_LABELS[campo],
            mensaje: esControl
              ? 'Ese número de control ya está registrado. Usa otro.'
              : 'Ese nombre de usuario ya está registrado. Elige otro.'
          }]
        }
      });
    }
    throw error;
  }
});
