import { createContext, useContext, useEffect, useState } from 'react';

import { api, borrarToken, guardarToken, leerToken } from '../apiClient';

const AuthContext = createContext(null);
const STORAGE_KEY_MODO_DEMO = import.meta.env.DEV ? 'ipo_modo_presentacion' : '';

/**
 * Perfiles de sustentación. Solo existen en builds de desarrollo y NO contienen
 * PINes: el token se obtiene del endpoint /api/auth/demo (bloqueado en producción).
 */
export const PERFILES_INSTITUCIONALES = import.meta.env.DEV
  ? [
      {
        id: 'demo-jose-arcila',
        nombre_completo: 'José Orlando Arcila',
        telefono: '+57 311 387 0976',
        rol: 'Pastor & Admin. Sistema',
      },
      {
        id: 'demo-nancy-garcia',
        nombre_completo: 'Nancy García',
        telefono: '+57 310 427 8831',
        rol: 'Administración y Contabilidad',
      },
      {
        id: 'demo-gabriel-gonzalez',
        nombre_completo: 'Gabriel González',
        telefono: '+57 310 857 0176',
        rol: 'Presbítero Principal',
      },
      {
        id: 'demo-elizabeth-nieto',
        nombre_completo: 'Dra. Elizabeth Nieto',
        telefono: '+57 312 747 6470',
        rol: 'Asesoría Jurídica',
      },
      {
        id: 'demo-armando-arboleda',
        nombre_completo: 'Armando Arboleda',
        telefono: '+57 321 643 3191',
        rol: 'Presidente Nacional',
      },
    ]
  : [];

/** Adapta la respuesta de la API a la forma que esperan las pantallas. */
export function normalizarPerfilInstitucional(data) {
  if (!data) return null;

  const rol = data.rol || 'Pastor';
  return {
    id: data.id,
    nombre_completo: data.nombre_completo || 'Ministro Autorizado',
    rol,
    rol_codigo: data.rol_codigo || data.rol || 'Pastor',
    cargo_detalle:
      data.cargo_detalle ||
      (data.esDominioGlobal
        ? 'Directiva y Administración Global IPO'
        : 'Pastor Titular de Congregación Local'),
    telefono: data.telefono || '',
    sede_id: data.sede_id || null,
    sede_nombre: data.sedes?.nombre || data.sede || 'Congregación Local IPO',
    ciudad: data.sedes?.ciudad || data.ciudad || '',
    departamento: data.sedes?.departamento || data.departamento || '',
    // Los privilegios los calcula el servidor desde el rol de BD.
    esAdministradora: Boolean(data.esAdministradora),
    esDominioGlobal: Boolean(data.esDominioGlobal),
    esSuperAdmin: Boolean(data.esSuperAdmin),
    activo: data.activo !== false,
    requiere_cambio_pin: Boolean(data.requiere_cambio_pin),
  };
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => leerToken());
  const [perfil, setPerfil] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [perfilSimuladoId, setPerfilSimuladoId] = useState(PERFILES_INSTITUCIONALES[0]?.id || '');
  const [modoPresentacion, setModoPresentacion] = useState(
    () => import.meta.env.DEV && localStorage.getItem(STORAGE_KEY_MODO_DEMO) === 'true',
  );

  const aplicarDatosSesion = (datos, recordar) => {
    const nuevoToken = datos.tokenAcceso;
    guardarToken(nuevoToken, recordar);
    setToken(nuevoToken);
    setPerfil(normalizarPerfilInstitucional(datos.usuario));
  };

  // Validación del token al cargar: la identidad siempre se recarga desde la BD.
  useEffect(() => {
    const controlador = new AbortController();

    const validar = async () => {
      if (!token) {
        setCargando(false);
        return;
      }
      try {
        const respuesta = await api('/auth/me', {
          token,
          senal: controlador.signal,
        });
        setPerfil(normalizarPerfilInstitucional(respuesta.data.usuario));
      } catch (error) {
        if (error.name !== 'AbortError') {
          borrarToken();
          setToken(null);
          setPerfil(null);
        }
      } finally {
        setCargando(false);
      }
    };

    validar();
    return () => controlador.abort();
  }, [token]);

  /** Login real: teléfono + PIN verificados en el servidor. */
  const iniciarSesion = async (telefono, codigo, recordarDispositivo = true) => {
    const respuesta = await api('/auth/login', {
      metodo: 'POST',
      cuerpo: { telefono, codigo },
      token: null,
    });
    aplicarDatosSesion(respuesta.data, recordarDispositivo);
    return respuesta.data.usuario;
  };

  const recargarPerfil = async () => {
    if (!token) return null;
    const respuesta = await api('/auth/me', { token });
    const normalizado = normalizarPerfilInstitucional(respuesta.data.usuario);
    setPerfil(normalizado);
    return normalizado;
  };

  const logout = async () => {
    borrarToken();
    setToken(null);
    setPerfil(null);
    try {
      localStorage.removeItem(STORAGE_KEY_MODO_DEMO);
    } catch {
      // Almacenamiento no disponible.
    }
    setModoPresentacion(false);
  };

  // ---- Funciones de sustentación: desactivadas en producción ----

  const iniciarSesionDemo = async (perfilId = PERFILES_INSTITUCIONALES[0]?.id) => {
    if (!import.meta.env.DEV) return null;
    const encontrado = PERFILES_INSTITUCIONALES.find((p) => p.id === perfilId);
    if (!encontrado) return null;

    const respuesta = await api('/auth/demo', {
      metodo: 'POST',
      cuerpo: { telefono: encontrado.telefono },
      token: null,
    });
    aplicarDatosSesion(respuesta.data, true);
    setPerfilSimuladoId(encontrado.id);
    return respuesta.data.usuario;
  };

  const cambiarPerfilSimulado = (nuevoId) => {
    setPerfilSimuladoId(nuevoId);
    if (import.meta.env.DEV) return iniciarSesionDemo(nuevoId);
    return null;
  };

  const iniciarSesionConPerfil = (datosPerfil) => {
    setPerfil(normalizarPerfilInstitucional(datosPerfil));
  };

  const alternarVistaPastorDesarrollador = () => {
    // El rol real siempre proviene del token; no se puede simular en el cliente.
  };

  const alternarModoPresentacion = (valor) => {
    if (!import.meta.env.DEV) return;
    const nuevo = valor !== undefined ? Boolean(valor) : !modoPresentacion;
    setModoPresentacion(nuevo);
    try {
      localStorage.setItem(STORAGE_KEY_MODO_DEMO, String(nuevo));
    } catch {
      // Almacenamiento no disponible.
    }
  };

  const usuarioAutenticado =
    token && perfil
      ? {
          id: perfil.id,
          phone: perfil.telefono,
          nombre_completo: perfil.nombre_completo,
          rol: perfil.rol,
        }
      : null;

  const valor = {
    session: usuarioAutenticado ? { user: usuarioAutenticado } : null,
    user: usuarioAutenticado,
    token,
    perfil,
    cargando,
    logout,
    iniciarSesion,
    iniciarSesionConPerfil,
    iniciarSesionDemo,
    alternarVistaPastorDesarrollador,
    sesionDemoActiva: Boolean(modoPresentacion && perfil),
    modoPresentacion,
    alternarModoPresentacion,
    perfilSimuladoId,
    cambiarPerfilSimulado,
    perfilesDisponibles: PERFILES_INSTITUCIONALES,
    recargarPerfil,
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
}
