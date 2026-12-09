const supabase = require('../config/supabase');
const AppError = require('../utils/AppError');
const { ok } = require('../utils/respuesta');

const CAMPOS = 'id, nombre_completo, email, activo, creado_en, rol_id, roles(nombre)';

const texto = (v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

// Aplana el rol para que la respuesta sea más simple: { ..., rol: 'vendedor' }
function formatear(u) {
  const { roles, ...resto } = u;
  return { ...resto, rol: roles ? roles.nombre : null };
}

// Acepta "rol" (nombre, ej. 'vendedor') o "rol_id" (número) y devuelve el id del rol
async function resolverRol(body) {
  let consulta = supabase.from('roles').select('id, nombre');
  if (body.rol_id !== undefined && body.rol_id !== null && body.rol_id !== '') {
    consulta = consulta.eq('id', Number(body.rol_id));
  } else if (texto(body.rol)) {
    consulta = consulta.eq('nombre', texto(body.rol).toLowerCase());
  } else {
    return null;
  }
  const { data, error } = await consulta.maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(400, 'DATOS_INVALIDOS', 'El rol indicado no existe.');
  return data;
}

async function buscarPorId(id) {
  const { data, error } = await supabase
    .from('usuarios').select(CAMPOS).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  return data;
}

// GET /usuarios?buscar=texto&rol=vendedor&activo=true
async function listar(req, res) {
  const { buscar, rol, activo } = req.query;
  let consulta = supabase
    .from('usuarios')
    .select(rol ? CAMPOS.replace('roles(nombre)', 'roles!inner(nombre)') : CAMPOS)
    .order('nombre_completo');
  if (buscar) consulta = consulta.or(`nombre_completo.ilike.%${buscar}%,email.ilike.%${buscar}%`);
  if (rol) consulta = consulta.eq('roles.nombre', rol);
  if (activo === 'true' || activo === 'false') consulta = consulta.eq('activo', activo === 'true');

  const { data, error } = await consulta;
  if (error) throw error;
  ok(res, data.map(formatear));
}

// GET /usuarios/:id
async function obtener(req, res) {
  ok(res, formatear(await buscarPorId(req.params.id)));
}

// POST /usuarios  { nombre_completo, email, password, rol | rol_id }
async function crear(req, res) {
  const nombre = texto(req.body.nombre_completo);
  const email = texto(req.body.email)?.toLowerCase() || null;
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!nombre || !email) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El nombre completo y el email son obligatorios.');
  }
  if (password.length < 6) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'La contraseña debe tener al menos 6 caracteres.');
  }
  const rol = await resolverRol(req.body);
  if (!rol) throw new AppError(400, 'DATOS_INVALIDOS', 'El rol es obligatorio.');

  // 1. Crear el usuario en Supabase Auth
  const { data: auth, error: errorAuth } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (errorAuth) {
    if (errorAuth.status === 422 || /already/i.test(errorAuth.message)) {
      throw new AppError(409, 'DUPLICADO', 'Ya existe un usuario con ese email.');
    }
    throw new AppError(400, 'DATOS_INVALIDOS', errorAuth.message);
  }

  // 2. Crear su perfil; si falla, se borra el usuario de Auth para no dejarlo huérfano
  const { data, error } = await supabase
    .from('usuarios')
    .insert({ id: auth.user.id, nombre_completo: nombre, email, rol_id: rol.id })
    .select(CAMPOS)
    .single();
  if (error) {
    await supabase.auth.admin.deleteUser(auth.user.id);
    if (error.code === '23505') {
      throw new AppError(409, 'DUPLICADO', 'Ya existe un usuario con ese email.');
    }
    throw error;
  }

  res.status(201);
  ok(res, formatear(data));
}

// PATCH /usuarios/:id  { nombre_completo?, rol? | rol_id? }
async function actualizar(req, res) {
  const cambios = {};
  if (req.body.nombre_completo !== undefined) {
    const nombre = texto(req.body.nombre_completo);
    if (!nombre) throw new AppError(400, 'DATOS_INVALIDOS', 'El nombre completo no puede estar vacío.');
    cambios.nombre_completo = nombre;
  }
  const rol = await resolverRol(req.body);
  if (rol) {
    if (req.params.id === req.usuario.id && rol.nombre !== 'administrador') {
      throw new AppError(400, 'OPERACION_INVALIDA', 'No puedes quitarte tu propio rol de administrador.');
    }
    cambios.rol_id = rol.id;
  }
  if (Object.keys(cambios).length === 0) {
    throw new AppError(400, 'DATOS_INVALIDOS', 'Envía nombre_completo o rol para actualizar.');
  }

  const { data, error } = await supabase
    .from('usuarios').update(cambios).eq('id', req.params.id).select(CAMPOS).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  ok(res, formatear(data));
}

// PATCH /usuarios/:id/estado  { activo: true | false }
async function cambiarEstado(req, res) {
  if (typeof req.body.activo !== 'boolean') {
    throw new AppError(400, 'DATOS_INVALIDOS', 'El campo "activo" debe ser true o false.');
  }
  if (req.params.id === req.usuario.id && req.body.activo === false) {
    throw new AppError(400, 'OPERACION_INVALIDA', 'No puedes desactivar tu propio usuario.');
  }

  const { data, error } = await supabase
    .from('usuarios').update({ activo: req.body.activo }).eq('id', req.params.id)
    .select(CAMPOS).maybeSingle();
  if (error) throw error;
  if (!data) throw new AppError(404, 'NO_ENCONTRADO', 'Usuario no encontrado.');
  ok(res, formatear(data));
}

module.exports = { listar, obtener, crear, actualizar, cambiarEstado };
