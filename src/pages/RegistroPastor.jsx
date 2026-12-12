import { useState, useEffect } from 'react';
import {
  User,
  MapPin,
  Church,
  Shield,
  UserPlus,
  Users,
  Edit2,
  ToggleLeft,
  ToggleRight,
  Smartphone,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Award,
  X,
  Save,
  Scale,
  Building2,
  Search,
  Calendar,
  Clock,
  ExternalLink,
  Info,
  PhoneCall,
  KeyRound,
  Plus,
  Trash2,
  LayoutGrid,
  Table2,
  Megaphone,
} from 'lucide-react';
import { api } from '../apiClient';
import { useAuth } from '../context/AuthContext';

// Icono oficial de WhatsApp estilizado
const IconWhatsApp = ({ size = 18, className = '' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    width={size}
    height={size}
    className={className}
  >
    <path d="M12.012 2c-5.506 0-9.989 4.478-9.99 9.984a9.96 9.96 0 0 0 1.335 4.975L2 22l5.133-1.347a9.936 9.936 0 0 0 4.873 1.277h.005c5.505 0 9.988-4.478 9.99-9.985A9.983 9.983 0 0 0 12.012 2zm4.957 14.135c-.272.766-1.583 1.401-2.176 1.488-.521.077-1.205.137-3.415-.774-2.825-1.165-4.636-4.041-4.777-4.228-.141-.188-1.125-1.493-1.125-2.85 0-1.356.705-2.02.959-2.288.254-.268.55-.335.733-.335.183 0 .366.002.522.01.161.008.375-.062.585.441.216.518.737 1.796.8 1.926.063.13.106.28.021.451-.085.17-.127.276-.254.424-.127.148-.267.33-.38.443-.127.127-.26.266-.112.518.148.252.658 1.084 1.411 1.755.97.865 1.787 1.133 2.04 1.26.254.127.401.106.55-.064.148-.17.635-.738.804-.99.169-.253.338-.211.564-.127.226.084 1.438.677 1.685.804.247.127.412.19.475.3.063.11.063.636-.21 1.402z" />
  </svg>
);

const NOMBRES_FICTICIOS_EXCLUIDOS = [
  'wilson mosquera palacios',
  'wilson mosquera',
  'carlos arturo ramírez',
  'carlos arturo ramirez',
  'fernando morales echeverry',
  'héctor fabio caicedo',
  'hector fabio caicedo',
  'andrés ruiz',
  'manuel ortiz',
  'david echeverri',
  'pastor daniel estudiante',
  'pastor carlos gómez',
];

const DIRECTORIO_INICIAL = [
  {
    id: 'mp-5',
    nombre_completo: 'José Orlando Arcila',
    rol: 'Pastor',
    telefono: '+57 311 387 0976',
    activo: true,
    sedes: {
      id: 'sede-roldanillo',
      nombre: 'Sede Central Roldanillo',
      ciudad: 'Roldanillo',
      departamento: 'Valle del Cauca',
      direccion: 'Calle 17 # 6 - 22, Barrio Los Pinos',
      telefono_contacto: '+57 311 387 0976',
      zona: 'Zona Sur-Occidente (Distrito Valle)',
      horarios: [
        { dia: 'Domingo', hora: '09:00 AM - 10:30 AM', culto: 'Escuela Dominical y Discipulado de Familias', tipo: 'Culto Principal' },
        { dia: 'Domingo', hora: '06:00 PM - 08:00 PM', culto: 'Culto General de Alabanza, Adoración y Palabra', tipo: 'Culto Principal' },
        { dia: 'Miércoles', hora: '07:00 PM - 08:30 PM', culto: 'Culto de Doctrina y Estudio Bíblico Sistemático', tipo: 'Enseñanza' },
        { dia: 'Viernes', hora: '09:00 AM - 11:30 AM', culto: 'Ayuno Congregacional y Clamor de Intercesión', tipo: 'Oración' },
        { dia: 'Sábado', hora: '06:30 PM - 08:00 PM', culto: 'Reunión de Jóvenes, Damas Dorcas y Caballeros', tipo: 'Ministerios' },
        { dia: 'Lunes', hora: 'Todo el día', culto: 'Descanso Ministerial Pastoral (Institucional IPO)', tipo: 'Descanso' },
      ],
    },
  },
  {
    id: 'mp-2',
    nombre_completo: 'Gabriel González',
    rol: 'Presbitero',
    telefono: '+57 310 857 0176',
    activo: true,
    sedes: {
      id: 'sede-pereira',
      nombre: 'Presbiterio Central Pereira',
      ciudad: 'Pereira',
      departamento: 'Risaralda',
      direccion: 'Carrera 7 # 36 - 24 (Parque de las banderas)',
      telefono_contacto: '+57 310 857 0176',
      zona: 'Zona Sur-Occidente (Risaralda y Junta)',
      horarios: [
        { dia: 'Domingo', hora: '09:00 AM - 11:00 AM', culto: 'Culto Central de Adoración y Santa Cena', tipo: 'Culto Principal' },
        { dia: 'Domingo', hora: '06:00 PM - 07:45 PM', culto: 'Culto Evangelístico y Edificación de Familias', tipo: 'Culto Principal' },
        { dia: 'Miércoles', hora: '07:00 PM - 08:30 PM', culto: 'Escuela Bíblica de Liderazgo y Teología Práctica', tipo: 'Enseñanza' },
        { dia: 'Viernes', hora: '09:00 AM - 12:00 PM', culto: 'Vigilia de Ayuno e Intercesión por Pastores Zonales', tipo: 'Oración' },
        { dia: 'Sábado', hora: '06:00 PM - 08:00 PM', culto: 'Culto Juvenil Panamericano', tipo: 'Ministerios' },
        { dia: 'Lunes', hora: 'Todo el día', culto: 'Descanso Ministerial Pastoral (Institucional IPO)', tipo: 'Descanso' },
      ],
    },
  },
  {
    id: 'mp-3',
    nombre_completo: 'Nancy García',
    rol: 'Administracion',
    telefono: '+57 310 427 8831',
    activo: true,
    sedes: {
      id: 'sede-admin',
      nombre: 'Administración Zonal Sur-Occidente',
      ciudad: 'Pereira',
      departamento: 'Risaralda',
      direccion: 'Carrera 7 # 36 - 24 (Parque de las banderas)',
      telefono_contacto: '+57 310 427 8831',
      zona: 'Sede Administrativa y Financiera (Zona Sur-Occidente)',
      horarios: [
        { dia: 'Lunes a Viernes', hora: '08:00 AM - 05:00 PM', culto: 'Atención Administrativa, Contable y Auditoría', tipo: 'Administración' },
        { dia: 'Sábados', hora: '08:30 AM - 12:30 PM', culto: 'Recepción de Soportes y Conciliaciones Pastorales', tipo: 'Administración' },
      ],
    },
  },
  {
    id: 'mp-4',
    nombre_completo: 'Dra. Elizabeth Nieto',
    rol: 'Abogado',
    telefono: '+57 312 747 6470',
    activo: true,
    sedes: {
      id: 'sede-juridica',
      nombre: 'Asesoría Jurídica y Notarial',
      ciudad: 'Pereira',
      departamento: 'Risaralda',
      direccion: 'Cra 7 # 19-28 Edificio Banco Ganadero Of. 504',
      telefono_contacto: '+57 312 747 6470',
      zona: 'Sede Jurídica Territorial y Nacional',
      horarios: [
        { dia: 'Lunes a Jueves', hora: '08:00 AM - 04:00 PM', culto: 'Consultoría Estatutaria, Personerías y Notarial', tipo: 'Jurídica' },
      ],
    },
  },
  {
    id: 'mp-1',
    nombre_completo: 'Armando Arboleda',
    rol: 'Presidente Nacional',
    telefono: '+57 321 643 3191',
    activo: true,
    sedes: {
      id: 'sede-nacional',
      nombre: 'Sede Nacional Misión Panamericana',
      ciudad: 'Bogotá D.C.',
      departamento: 'Cundinamarca',
      direccion: 'Carrera 13 # 63-39 Chapinero',
      telefono_contacto: '+57 321 643 3191',
      zona: 'Dirección Nacional (Misión Panamericana de Colombia)',
      horarios: [
        { dia: 'Domingo', hora: '10:00 AM - 12:30 PM', culto: 'Culto Solemne Nacional de Alabanza y Adoración', tipo: 'Culto Principal' },
        { dia: 'Martes a Viernes', hora: '08:00 AM - 05:00 PM', culto: 'Despacho de Presidencia y Junta Directiva General', tipo: 'Gobierno' },
      ],
    },
  },
];

export default function RegistroPastor() {
  const { perfil } = useAuth();
  const [pestanaActiva, setPestanaActiva] = useState('lista');
  const [vistaLista, setVistaLista] = useState('tarjetas');
  const [usuarios, setUsuarios] = useState(DIRECTORIO_INICIAL);
  const [eventosAgenda, setEventosAgenda] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState(false);

  // Estados de Búsqueda y Filtros
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [filtroDepartamento, setFiltroDepartamento] = useState('Todos');
  const [filtroRol, setFiltroRol] = useState('Todos');

  // Estados para Modal de Ficha Ministerial, Horarios y Eventos
  const [pastorFicha, setPastorFicha] = useState(null);

  // Estados del formulario de nuevo registro
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [telefono, setTelefono] = useState('');
  const [pinInicial, setPinInicial] = useState('');
  const [rolSeleccionado, setRolSeleccionado] = useState('Pastor');
  const [sedeSeleccionada, setSedeSeleccionada] = useState('');
  const [departamento, setDepartamento] = useState('Valle del Cauca');
  const [direccionNueva, setDireccionNueva] = useState('');

  // Estados para el Modal de Edición
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [editNombre, setEditNombre] = useState('');
  const [editTelefono, setEditTelefono] = useState('');
  const [editPin, setEditPin] = useState('');
  const [editRol, setEditRol] = useState('Pastor');
  const [editDireccion, setEditDireccion] = useState('');
  const [editActivo, setEditActivo] = useState(true);
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [editHorarios, setEditHorarios] = useState([]);

  const cargarSedes = async () => {
    try {
      const respuesta = await api('/sedes');
      const datos = respuesta.data || [];
      if (datos.length > 0 && !sedeSeleccionada) {
        setSedeSeleccionada(datos[0].id);
      }
    } catch (error) {
      console.warn('No se pudo cargar el listado de sedes:', error.message);
    }
  };

  const cargarEventos = async () => {
    try {
      const respuesta = await api('/agenda');
      setEventosAgenda(respuesta.data || []);
    } catch (error) {
      console.warn('No se pudieron cargar eventos para el directorio:', error.message);
    }
  };

  const cargarDirectorio = async () => {
    const baseInicial = DIRECTORIO_INICIAL;
    try {
      setCargando(true);
      const respuesta = await api('/usuarios');
      const datos = respuesta.data || [];

      const reales = datos.filter(
        (u) => !NOMBRES_FICTICIOS_EXCLUIDOS.includes((u.nombre_completo || '').toLowerCase().trim()),
      );

      if (reales.length > 0) {
        const datosCompletos = reales.map((u) => {
          const plantillaFallback =
            DIRECTORIO_INICIAL.find(
              (p) => p.nombre_completo.toLowerCase() === u.nombre_completo.toLowerCase(),
            ) || DIRECTORIO_INICIAL[0];
          const horariosBD = Array.isArray(u.sedes?.horarios) && u.sedes.horarios.length > 0 ? u.sedes.horarios : null;
          return {
            ...u,
            sedes: {
              ...plantillaFallback.sedes,
              ...(u.sedes || {}),
              direccion: u.sedes?.direccion || plantillaFallback.sedes?.direccion || 'Calle Principal Centro',
              horarios: horariosBD || plantillaFallback.sedes?.horarios || [],
            },
          };
        });
        setUsuarios(datosCompletos);
      } else {
        setUsuarios(baseInicial);
      }
    } catch (error) {
      console.warn('Usando directorio institucional de referencia:', error.message);
      setUsuarios(baseInicial);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    // Carga inicial del directorio, catálogo de sedes y eventos visibles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargarDirectorio();
    cargarSedes();
    cargarEventos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pastoresFiltrados = usuarios.filter((u) => {
    const q = terminoBusqueda.toLowerCase().trim();
    const coincideTexto =
      !q ||
      u.nombre_completo?.toLowerCase().includes(q) ||
      u.telefono?.toLowerCase().includes(q) ||
      u.sedes?.nombre?.toLowerCase().includes(q) ||
      u.sedes?.ciudad?.toLowerCase().includes(q) ||
      u.sedes?.departamento?.toLowerCase().includes(q) ||
      u.sedes?.direccion?.toLowerCase().includes(q);

    const coincideDepto =
      filtroDepartamento === 'Todos' ||
      u.sedes?.departamento?.toLowerCase().includes(filtroDepartamento.toLowerCase());

    const coincideRol =
      filtroRol === 'Todos' ||
      (filtroRol === 'Pastor' && u.rol === 'Pastor') ||
      (filtroRol === 'Presbitero' && u.rol === 'Presbitero') ||
      (filtroRol === 'Directiva' &&
        (u.rol === 'Administracion' || u.rol === 'Abogado' || u.rol === 'Presidente Nacional'));

    return coincideTexto && coincideDepto && coincideRol;
  });

  const abrirEdicion = (u) => {
    setUsuarioEditando(u);
    setEditNombre(u.nombre_completo);
    setEditTelefono(u.telefono || '');
    setEditPin('');
    setEditRol(u.rol);
    setEditDireccion(u.sedes?.direccion || '');
    setEditActivo(u.activo);
    const horariosActuales =
      u.sedes?.horarios && u.sedes.horarios.length > 0
        ? JSON.parse(JSON.stringify(u.sedes.horarios))
        : [
            { dia: 'Domingo', hora: '09:00 AM - 10:30 AM', culto: 'Escuela Dominical y Discipulado', tipo: 'Culto Principal' },
            { dia: 'Domingo', hora: '06:00 PM - 08:00 PM', culto: 'Culto General de Alabanza y Palabra', tipo: 'Culto Principal' },
            { dia: 'Miércoles', hora: '07:00 PM - 08:30 PM', culto: 'Culto de Doctrina y Estudio Bíblico', tipo: 'Enseñanza' },
            { dia: 'Viernes', hora: '09:00 AM - 11:30 AM', culto: 'Ayuno Congregacional y Clamor', tipo: 'Oración' },
            { dia: 'Sábado', hora: '06:30 PM - 08:00 PM', culto: 'Reunión de Jóvenes y Familias', tipo: 'Ministerios' },
            { dia: 'Lunes', hora: 'Todo el día', culto: 'Descanso Ministerial Pastoral (Institucional IPO)', tipo: 'Descanso' },
          ];
    setEditHorarios(horariosActuales);
  };

  const actualizarHorario = (index, campo, valor) => {
    setEditHorarios((prev) => {
      const copia = [...prev];
      copia[index] = { ...copia[index], [campo]: valor };
      return copia;
    });
  };

  const agregarCulto = () => {
    setEditHorarios((prev) => [
      ...prev,
      { dia: 'Jueves', hora: '07:00 PM - 08:30 PM', culto: 'Servicio de Oración y Familias', tipo: 'Oración' },
    ]);
  };

  const eliminarCulto = (index) => {
    setEditHorarios((prev) => prev.filter((_, i) => i !== index));
  };

  const guardarEdicion = async (e) => {
    e.preventDefault();
    if (!usuarioEditando) return;

    setGuardandoEdicion(true);
    try {
      const numNormalizado = editTelefono.startsWith('+')
        ? editTelefono
        : `+57 ${editTelefono.replace(/\D/g, '')}`;
      const pinLimpio = editPin.replace(/\D/g, '').slice(0, 6);
      const esRegistroReal = !['mp-', 'usr-'].some((prefix) => usuarioEditando.id.startsWith(prefix));

      if (esRegistroReal) {
        const cuerpo = {
          nombreCompleto: editNombre,
          telefono: numNormalizado,
          activo: editActivo,
        };
        if (perfil?.esDominioGlobal) cuerpo.rol = editRol;
        await api(`/usuarios/${usuarioEditando.id}`, { metodo: 'PUT', cuerpo });

        if (/^\d{6}$/.test(pinLimpio)) {
          await api(`/usuarios/${usuarioEditando.id}`, {
            metodo: 'PATCH',
            cuerpo: { pinNuevo: pinLimpio },
          });
        }

        if (usuarioEditando.sede_id) {
          await api(`/sedes/${usuarioEditando.sede_id}`, {
            metodo: 'PUT',
            cuerpo: { direccion: editDireccion, horarios: editHorarios },
          });
        }
      }

      const rolFinal = perfil?.esDominioGlobal ? editRol : usuarioEditando.rol;
      setUsuarios((prev) =>
        prev.map((u) =>
          u.id === usuarioEditando.id
            ? {
                ...u,
                nombre_completo: editNombre,
                telefono: numNormalizado,
                rol: rolFinal,
                activo: editActivo,
                sedes: {
                  ...(u.sedes || {}),
                  direccion: editDireccion || u.sedes?.direccion,
                  horarios: editHorarios,
                },
              }
            : u,
        ),
      );

      if (pastorFicha && pastorFicha.id === usuarioEditando.id) {
        setPastorFicha((prev) => ({
          ...prev,
          nombre_completo: editNombre,
          telefono: numNormalizado,
          rol: rolFinal,
          sedes: {
            ...(prev.sedes || {}),
            direccion: editDireccion || prev.sedes?.direccion,
            horarios: editHorarios,
          },
        }));
      }

      const msgPin = /^\d{6}$/.test(pinLimpio)
        ? '\nPIN actualizado. Entrégalo al pastor por un canal privado.'
        : '';
      alert(`Datos de ${editNombre} actualizados.\nLínea autorizada: ${numNormalizado}${msgPin}`);
      setUsuarioEditando(null);
    } catch (error) {
      alert('Error actualizando datos: ' + error.message);
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const alternarEstado = async (id, estadoActual) => {
    try {
      if (!['mp-', 'usr-'].some((prefix) => id.startsWith(prefix))) {
        await api(`/usuarios/${id}`, {
          metodo: 'PUT',
          cuerpo: { activo: !estadoActual },
        });
      }
      setUsuarios((prev) => prev.map((u) => (u.id === id ? { ...u, activo: !estadoActual } : u)));
    } catch (error) {
      alert('Error cambiando estado: ' + error.message);
    }
  };

  const registrarMiembro = async (e) => {
    e.preventDefault();
    if (!nombreCompleto || !telefono) return;

    setGuardando(true);
    try {
      const numeroFormateado = telefono.startsWith('+')
        ? telefono
        : `+57 ${telefono.replace(/\D/g, '')}`;
      const pinSolicitado = pinInicial.replace(/\D/g, '');

      const respuesta = await api('/usuarios', {
        metodo: 'POST',
        cuerpo: {
          nombreCompleto,
          telefono: numeroFormateado,
          rol: rolSeleccionado,
          pin: /^\d{4,8}$/.test(pinSolicitado) ? pinSolicitado : undefined,
        },
      });

      const perfilCreado = respuesta.data?.perfil;
      const pinTemporal = respuesta.data?.pinTemporal;

      const nuevoUsuario = {
        ...perfilCreado,
        id: perfilCreado?.id || `usr-${Date.now()}`,
        nombre_completo: nombreCompleto,
        telefono: numeroFormateado,
        rol: rolSeleccionado,
        activo: true,
        sedes: {
          id: perfilCreado?.sede_id || `sede-${Date.now()}`,
          nombre: `Iglesia Panamericana ${departamento}`,
          ciudad:
            departamento === 'Valle del Cauca'
              ? 'Cali'
              : departamento === 'Risaralda'
                ? 'Pereira'
                : 'Sede Municipal',
          departamento,
          direccion: direccionNueva || 'Carrera Principal # 10-20',
          telefono_contacto: numeroFormateado,
          zona: `Zona Sur-Occidente (${departamento})`,
          horarios: [
            { dia: 'Domingo', hora: '09:00 AM - 10:30 AM', culto: 'Escuela Dominical y Familias', tipo: 'Culto Principal' },
            { dia: 'Domingo', hora: '06:00 PM - 07:45 PM', culto: 'Culto General de Adoración y Alabanza', tipo: 'Culto Principal' },
            { dia: 'Miércoles', hora: '07:00 PM - 08:30 PM', culto: 'Culto de Doctrina Bíblica', tipo: 'Enseñanza' },
            { dia: 'Viernes', hora: '09:00 AM - 11:30 AM', culto: 'Ayuno Zonal y Clamor', tipo: 'Oración' },
            { dia: 'Sábado', hora: '06:30 PM - 08:00 PM', culto: 'Culto de Jóvenes y Familias', tipo: 'Ministerios' },
            { dia: 'Lunes', hora: 'Todo el día', culto: 'Descanso Ministerial Pastoral (Institucional IPO)', tipo: 'Descanso' },
          ],
        },
      };

      setUsuarios((prev) => [nuevoUsuario, ...prev]);
      setMensajeExito(true);
      setNombreCompleto('');
      setTelefono('');
      setPinInicial('');
      setDireccionNueva('');

      if (pinTemporal) {
        alert(
          `Iglesia y pastor registrados. PIN temporal: ${pinTemporal}. Entrégalo de forma privada: deberá cambiarlo al ingresar.`,
        );
      }

      setTimeout(() => {
        setMensajeExito(false);
        setPestanaActiva('lista');
      }, 1000);
    } catch (error) {
      alert('Error al registrar: ' + error.message);
    } finally {
      setGuardando(false);
    }
  };

  const obtenerBadgeRol = (rol) => {
    const estilos = {
      'Presidente Nacional': 'bg-purple-100 text-purple-900 border-purple-300 font-bold',
      Presbitero: 'bg-blue-100 text-blue-900 border-blue-300 font-bold',
      Pastor: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-semibold',
      Administracion: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
      Abogado: 'bg-slate-100 text-slate-800 border-slate-300 font-bold',
    };
    return `px-2.5 py-0.5 rounded-full text-[11px] border ${estilos[rol] || 'bg-slate-50 text-slate-700'}`;
  };

  const obtenerLinkWhatsApp = (telefonoPastor, nombrePastor) => {
    const soloNumeros = (telefonoPastor || '').replace(/\D/g, '');
    const numFinal = soloNumeros.startsWith('57') ? soloNumeros : `57${soloNumeros}`;
    const mensaje = `Paz de Cristo ${nombrePastor}. Le saludo desde IPO Gestión (Misión Panamericana de Colombia).`;
    return `https://wa.me/${numFinal}?text=${encodeURIComponent(mensaje)}`;
  };

  const obtenerLinkMapa = (sede) => {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${sede?.nombre || ''} ${sede?.direccion || ''} ${sede?.ciudad || ''}`,
    )}`;
  };

  const obtenerEventosFicha = (ficha) => {
    if (!ficha) return [];
    const sedeIdFicha = ficha.sede_id || ficha.sedes?.id;
    return eventosAgenda
      .filter((ev) => {
        if (ev.tipo_alcance === 'Zonal' || ev.tipo_alcance === 'Nacional_IPO') return true;
        if (ev.tipo_alcance === 'Local' && sedeIdFicha && ev.sede_id === sedeIdFicha) return true;
        return false;
      })
      .sort((a, b) => new Date(a.fecha_inicio) - new Date(b.fecha_inicio))
      .slice(0, 6);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 pt-1 pb-12">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Directorio de Iglesias y Pastores</h3>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Encuentra iglesias, direcciones físicas, números de contacto, horarios de culto y próximos eventos.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => {
              cargarDirectorio();
              cargarEventos();
            }}
            className="p-2.5 text-slate-500 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors shadow-xs cursor-pointer"
            title="Actualizar directorio"
          >
            <RefreshCw size={17} className={cargando ? 'animate-spin text-blue-600' : ''} />
          </button>

          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => setPestanaActiva('lista')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                pestanaActiva === 'lista'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users size={15} />
              <span>Iglesias ({usuarios.length})</span>
            </button>
            {perfil?.esDominioGlobal && (
              <button
                type="button"
                onClick={() => setPestanaActiva('registro')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  pestanaActiva === 'registro'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus size={15} />
                <span>+ Agregar Iglesia / Pastor</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          VISTA 1: DIRECTORIO EN TARJETAS O TABLA
      ========================================================================= */}
      {pestanaActiva === 'lista' && (
        <div className="space-y-4">
          {/* Buscador y Filtros */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-7 relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar por iglesia, pastor, municipio o departamento (ej. Roldanillo, Pereira, Bogotá)..."
                  value={terminoBusqueda}
                  onChange={(e) => setTerminoBusqueda(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm font-medium outline-none transition-all"
                />
                {terminoBusqueda && (
                  <button
                    type="button"
                    onClick={() => setTerminoBusqueda('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <div className="md:col-span-3">
                <select
                  value={filtroRol}
                  onChange={(e) => setFiltroRol(e.target.value)}
                  className="w-full py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-xs font-bold text-slate-700 outline-none"
                >
                  <option value="Todos">Todos los Cargos</option>
                  <option value="Pastor">Pastores Titulares</option>
                  <option value="Presbitero">Presbiterio Zonal</option>
                  <option value="Directiva">Junta y Administración</option>
                </select>
              </div>

              <div className="md:col-span-2 flex bg-slate-100 p-1 rounded-xl border border-slate-200 justify-center">
                <button
                  type="button"
                  onClick={() => setVistaLista('tarjetas')}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    vistaLista === 'tarjetas' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                  title="Vista en tarjetas"
                >
                  <LayoutGrid size={14} />
                  <span>Tarjetas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVistaLista('tabla')}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    vistaLista === 'tabla' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                  title="Vista en tabla"
                >
                  <Table2 size={14} />
                  <span>Tabla</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-1 scrollbar-none text-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1 shrink-0">Zona:</span>
              {['Todos', 'Valle del Cauca', 'Risaralda', 'Quindío', 'Caldas', 'Chocó'].map((depto) => (
                <button
                  key={depto}
                  type="button"
                  onClick={() => setFiltroDepartamento(depto)}
                  className={`px-3 py-1 rounded-full font-bold transition-all shrink-0 cursor-pointer ${
                    filtroDepartamento === depto
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {depto}
                </button>
              ))}
              <span className="ml-auto text-xs font-semibold text-slate-500 shrink-0">
                {pastoresFiltrados.length} {pastoresFiltrados.length === 1 ? 'resultado' : 'resultados'}
              </span>
            </div>
          </div>

          {pastoresFiltrados.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400">
              <Users size={36} className="mx-auto mb-2 opacity-40" />
              <p className="font-bold text-slate-700">No se encontraron iglesias ni pastores con esa búsqueda.</p>
              <p className="text-xs mt-1">Prueba seleccionando otro departamento o borrando el texto buscado.</p>
            </div>
          ) : vistaLista === 'tarjetas' ? (
            /* VISTA TARJETAS */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pastoresFiltrados.map((usuario) => (
                <div
                  key={usuario.id}
                  className="bg-white rounded-3xl border border-slate-200 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    {/* Iglesia y estado */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                          <Church size={20} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-black text-slate-900 text-base leading-snug">
                            {usuario.sedes?.nombre || 'Sede Central'}
                          </h4>
                          <p className="text-xs text-slate-500 font-medium">
                            {usuario.sedes?.ciudad}, {usuario.sedes?.departamento}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          usuario.activo
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {usuario.activo ? 'Activo' : 'Suspendido'}
                      </span>
                    </div>

                    {/* Dirección + Ver en Mapa */}
                    <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5">
                      <div className="flex items-start gap-2 text-xs text-slate-700 font-medium">
                        <MapPin size={14} className="text-rose-500 shrink-0 mt-0.5" />
                        <span>{usuario.sedes?.direccion || 'Calle Principal Centro'}</span>
                      </div>
                      <a
                        href={obtenerLinkMapa(usuario.sedes)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 pl-5"
                      >
                        <span>Ver en Mapa</span>
                        <ExternalLink size={11} />
                      </a>
                    </div>

                    {/* Pastor / Encargado */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                          {usuario.rol === 'Presidente Nacional' && <Award size={15} className="text-purple-600 shrink-0" />}
                          {usuario.rol === 'Abogado' && <Scale size={14} className="text-purple-600 shrink-0" />}
                          {usuario.rol === 'Administracion' && <Building2 size={14} className="text-amber-600 shrink-0" />}
                          <span>{usuario.nombre_completo}</span>
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Smartphone size={12} />
                          <span>{usuario.telefono}</span>
                        </p>
                      </div>
                      <span className={obtenerBadgeRol(usuario.rol)}>
                        {usuario.rol === 'Administracion' ? 'Administración' : usuario.rol}
                      </span>
                    </div>
                  </div>

                  {/* Acciones de la tarjeta */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={obtenerLinkWhatsApp(usuario.telefono, usuario.nombre_completo)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold transition-colors"
                      >
                        <IconWhatsApp size={14} />
                        <span>WhatsApp</span>
                      </a>
                      <a
                        href={`tel:${usuario.telefono?.replace(/\s+/g, '')}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold transition-colors"
                      >
                        <PhoneCall size={13} />
                        <span>Llamar</span>
                      </a>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPastorFicha(usuario)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Calendar size={14} />
                        <span>Horarios y Eventos</span>
                      </button>

                      {perfil?.esDominioGlobal && (
                        <>
                          <button
                            type="button"
                            onClick={() => abrirEdicion(usuario)}
                            className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                            title="Editar datos de iglesia y horarios"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => alternarEstado(usuario.id, usuario.activo)}
                            className="p-2 text-slate-500 hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                            title={usuario.activo ? 'Suspender acceso' : 'Reactivar acceso'}
                          >
                            {usuario.activo ? (
                              <ToggleRight size={18} className="text-emerald-500" />
                            ) : (
                              <ToggleLeft size={18} />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* VISTA TABLA */
            <div className="bg-white rounded-3xl shadow-xs border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white text-[11px] uppercase tracking-wider font-bold">
                      <th className="p-4 pl-6">Pastor / Encargado</th>
                      <th className="p-4">Cargo</th>
                      <th className="p-4">Iglesia y Dirección</th>
                      <th className="p-4">Contacto Directo</th>
                      <th className="p-4 text-center">Horarios y Eventos</th>
                      {perfil?.esDominioGlobal && <th className="p-4 text-right pr-6">Acciones</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                    {pastoresFiltrados.map((usuario) => (
                      <tr key={usuario.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="p-4 pl-6">
                          <div className="font-bold text-slate-900">{usuario.nombre_completo}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className={`inline-flex items-center px-2 py-0.2 rounded-full text-[10px] font-bold ${
                                usuario.activo
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                              }`}
                            >
                              {usuario.activo ? 'Activo' : 'Suspendido'}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {usuario.sedes?.ciudad || 'Zona Sur-Occidente'}
                            </span>
                          </div>
                        </td>

                        <td className="p-4">
                          <span className={obtenerBadgeRol(usuario.rol)}>
                            {usuario.rol === 'Administracion' ? 'Administración' : usuario.rol}
                          </span>
                        </td>

                        <td className="p-4 max-w-xs">
                          <div className="font-bold text-slate-900 text-xs">{usuario.sedes?.nombre}</div>
                          <div className="text-xs text-slate-600 mt-0.5">{usuario.sedes?.direccion}</div>
                          <a
                            href={obtenerLinkMapa(usuario.sedes)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:underline mt-0.5"
                          >
                            Ver en Mapa <ExternalLink size={10} />
                          </a>
                        </td>

                        <td className="p-4">
                          <div className="font-bold text-slate-900 text-xs mb-1.5">{usuario.telefono}</div>
                          <div className="flex items-center gap-1.5">
                            <a
                              href={obtenerLinkWhatsApp(usuario.telefono, usuario.nombre_completo)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-[11px] font-bold"
                            >
                              <IconWhatsApp size={12} />
                              <span>WhatsApp</span>
                            </a>
                            <a
                              href={`tel:${usuario.telefono?.replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-[11px] font-bold"
                            >
                              <PhoneCall size={12} />
                              <span>Llamar</span>
                            </a>
                          </div>
                        </td>

                        <td className="p-4 text-center">
                          <button
                            type="button"
                            onClick={() => setPastorFicha(usuario)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                          >
                            <Calendar size={13} />
                            <span>Horarios y Eventos</span>
                          </button>
                        </td>

                        {perfil?.esDominioGlobal && (
                          <td className="p-4 text-right pr-6 space-x-1">
                            <button
                              type="button"
                              onClick={() => abrirEdicion(usuario)}
                              className="inline-flex p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                              title="Editar"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => alternarEstado(usuario.id, usuario.activo)}
                              className="inline-flex p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                              title={usuario.activo ? 'Suspender acceso' : 'Reactivar acceso'}
                            >
                              {usuario.activo ? (
                                <ToggleRight size={22} className="text-emerald-500" />
                              ) : (
                                <ToggleLeft size={22} />
                              )}
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VISTA 2: AGREGAR NUEVA IGLESIA / PASTOR (SOLO DIRECTIVA)
      ========================================================================= */}
      {pestanaActiva === 'registro' && perfil?.esDominioGlobal && (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden max-w-2xl mx-auto">
          <div className="bg-slate-900 p-6 text-center border-b-4 border-emerald-500 text-white">
            <h4 className="text-lg font-bold">Registrar Nueva Iglesia y Pastor</h4>
            <p className="text-slate-400 text-xs mt-1">
              Los pastores registrados aquí quedarán autorizados para ingresar al sistema con su número de celular.
            </p>
          </div>

          <form onSubmit={registrarMiembro} className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold text-slate-600 uppercase">Nombre Completo del Pastor o Ministro</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <User size={16} />
                  </div>
                  <input
                    type="text"
                    required
                    value={nombreCompleto}
                    onChange={(e) => setNombreCompleto(e.target.value)}
                    placeholder="Ej. Pastor Juan Carlos Valencia"
                    className="pl-9 w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 text-sm font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 uppercase">Departamento</label>
                <select
                  value={departamento}
                  onChange={(e) => setDepartamento(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 text-sm bg-white font-medium"
                >
                  <option value="Valle del Cauca">Valle del Cauca</option>
                  <option value="Risaralda">Risaralda</option>
                  <option value="Quindío">Quindío</option>
                  <option value="Caldas">Caldas</option>
                  <option value="Chocó">Chocó</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                  <Smartphone size={14} className="text-emerald-600" />
                  Celular Autorizado (WhatsApp)
                </label>
                <input
                  type="tel"
                  required
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="Ej. 311 387 0976"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 text-sm font-bold text-slate-800"
                />
              </div>

              <div className="space-y-1 md:col-span-2">
                <label className="text-xs font-bold text-slate-600 uppercase">Dirección Física de la Iglesia</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <MapPin size={16} />
                  </div>
                  <input
                    type="text"
                    value={direccionNueva}
                    onChange={(e) => setDireccionNueva(e.target.value)}
                    placeholder="Ej. Carrera 5 # 12-34 Barrio El Poblado"
                    className="pl-9 w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 uppercase">Cargo / Rol</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Shield size={16} />
                  </div>
                  <select
                    value={rolSeleccionado}
                    onChange={(e) => setRolSeleccionado(e.target.value)}
                    className="pl-9 w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 text-sm bg-white font-medium"
                  >
                    <option value="Pastor">Pastor Local (Congregación)</option>
                    <option value="Presbitero">Presbítero Zonal (Junta Directiva)</option>
                    <option value="Administracion">Administración y Finanzas</option>
                    <option value="Abogado">Asesoría Jurídica</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 uppercase flex items-center gap-1">
                  <KeyRound size={14} className="text-blue-600" />
                  PIN Inicial (6 dígitos)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInicial}
                  onChange={(e) => setPinInicial(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Se genera uno temporal si se deja vacío"
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 text-sm font-bold text-slate-800"
                />
                <p className="text-[10px] text-slate-400">
                  Si lo dejas vacío, se generará un PIN temporal seguro de un solo uso.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                type="submit"
                disabled={guardando}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold py-3.5 px-4 rounded-xl transition-all shadow-md text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                {guardando ? <Loader2 size={16} className="animate-spin" /> : <UserPlus size={16} />}
                Guardar Registro en el Directorio
              </button>
            </div>

            {mensajeExito && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold text-center border border-emerald-200 flex items-center justify-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-600" />
                ¡Registro guardado! El pastor ya puede ingresar con su celular.
              </div>
            )}
          </form>
        </div>
      )}

      {/* =========================================================================
          MODAL DETALLADO: HORARIOS, DIRECCIÓN Y PRÓXIMOS EVENTOS DE LA IGLESIA
      ========================================================================= */}
      {pastorFicha && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8">
            {/* Header */}
            <div className="bg-slate-900 p-6 text-white relative">
              <button
                type="button"
                onClick={() => setPastorFicha(null)}
                className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-xl bg-slate-800/60 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>

              <div className="flex items-center gap-2 mb-2">
                <span className="text-[11px] font-bold text-blue-300 bg-blue-900/60 px-2.5 py-0.5 rounded-full border border-blue-700/60">
                  {pastorFicha.sedes?.zona || 'Zona Sur-Occidente'}
                </span>
                <span className="text-[11px] font-bold text-emerald-300 bg-emerald-950/80 px-2 py-0.5 rounded-full border border-emerald-700/50">
                  Iglesia Activa
                </span>
              </div>

              <h3 className="text-2xl font-black text-white">{pastorFicha.sedes?.nombre}</h3>
              <p className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                <Shield size={13} className="text-blue-400" /> {pastorFicha.nombre_completo} · {pastorFicha.rol}
              </p>
            </div>

            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* 1. Contacto Directo */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    Teléfono de Contacto
                  </span>
                  <div className="text-lg font-black text-slate-900 flex items-center gap-1.5 mt-0.5">
                    <Smartphone size={18} className="text-emerald-600" />
                    <span>{pastorFicha.telefono}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={obtenerLinkWhatsApp(pastorFicha.telefono, pastorFicha.nombre_completo)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm"
                  >
                    <IconWhatsApp size={16} />
                    <span>WhatsApp</span>
                  </a>

                  <a
                    href={`tel:${pastorFicha.telefono?.replace(/\s+/g, '')}`}
                    className="flex items-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold transition-all shadow-xs"
                  >
                    <PhoneCall size={14} className="text-blue-600" />
                    <span>Llamar</span>
                  </a>
                </div>
              </div>

              {/* 2. Ubicación y Dirección */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin size={14} className="text-rose-500" />
                    Dirección de la Iglesia
                  </h4>
                  <div className="flex items-center gap-2">
                    {perfil?.esDominioGlobal && (
                      <button
                        type="button"
                        onClick={() => {
                          const usuarioParaEditar = pastorFicha;
                          setPastorFicha(null);
                          abrirEdicion(usuarioParaEditar);
                        }}
                        className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition-colors cursor-pointer"
                      >
                        <Edit2 size={12} />
                        <span>Corregir Dirección</span>
                      </button>
                    )}
                    <a
                      href={obtenerLinkMapa(pastorFicha.sedes)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-slate-600 hover:text-slate-900 font-bold flex items-center gap-1 hover:underline"
                    >
                      <span>Ver en Mapa</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>

                <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-1 text-xs">
                  <p className="text-slate-800 font-bold">{pastorFicha.sedes?.direccion || 'Calle Principal Centro'}</p>
                  <p className="text-slate-500">
                    {pastorFicha.sedes?.ciudad}, {pastorFicha.sedes?.departamento}
                  </p>
                </div>
              </div>

              {/* 3. Horarios de Cultos */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar size={14} className="text-blue-600" />
                    Horarios de Reuniones y Cultos
                  </h4>
                  {perfil?.esDominioGlobal && (
                    <button
                      type="button"
                      onClick={() => {
                        const usuarioParaEditar = pastorFicha;
                        setPastorFicha(null);
                        abrirEdicion(usuarioParaEditar);
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded-lg border border-blue-200 transition-colors cursor-pointer"
                    >
                      <Edit2 size={12} />
                      <span>Modificar Horarios</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {(pastorFicha.sedes?.horarios || []).map((h, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl border text-xs flex items-center justify-between transition-colors ${
                        h.tipo === 'Descanso'
                          ? 'bg-amber-50/70 border-amber-200/80 text-amber-950'
                          : h.tipo === 'Culto Principal'
                            ? 'bg-blue-50/60 border-blue-200 text-slate-900'
                            : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                              h.dia === 'Domingo'
                                ? 'bg-blue-600 text-white'
                                : h.dia === 'Lunes'
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {h.dia}
                          </span>
                          <span className="font-bold text-slate-900">{h.culto}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 pl-1">
                          <Clock size={11} /> {h.hora}
                        </p>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          h.tipo === 'Descanso'
                            ? 'bg-amber-200 text-amber-900'
                            : h.tipo === 'Culto Principal'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-slate-200/80 text-slate-700'
                        }`}
                      >
                        {h.tipo}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 flex items-start gap-2">
                  <Info size={15} className="text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Lunes de Descanso Pastoral:</strong> Por política de la Misión Panamericana, el lunes se reserva para descanso familiar del pastor.
                  </span>
                </div>
              </div>

              {/* 4. Próximos Eventos (Iglesia y Directiva) */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Megaphone size={14} className="text-rose-600" />
                  Próximos Eventos (Iglesia y Directiva)
                </h4>

                {obtenerEventosFicha(pastorFicha).length === 0 ? (
                  <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    No hay eventos especiales programados para esta sede o de la directiva por el momento.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {obtenerEventosFicha(pastorFicha).map((ev) => {
                      const esDirectiva = ev.tipo_alcance === 'Zonal' || ev.tipo_alcance === 'Nacional_IPO';
                      return (
                        <div
                          key={ev.id}
                          className={`p-3 rounded-2xl border text-xs flex items-center justify-between gap-2 ${
                            esDirectiva ? 'bg-rose-50/50 border-rose-200' : 'bg-blue-50/40 border-blue-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{ev.titulo}</p>
                            <p className="text-[11px] text-slate-600 capitalize mt-0.5">
                              {new Date(ev.fecha_inicio).toLocaleDateString('es-CO', {
                                weekday: 'long',
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                              esDirectiva
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : 'bg-blue-100 text-blue-800 border border-blue-200'
                            }`}
                          >
                            {esDirectiva ? 'Directiva IPO' : 'Evento Iglesia'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Modal */}
            <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-between items-center">
              {perfil?.esDominioGlobal && (
                <button
                  type="button"
                  onClick={() => {
                    const usuarioParaEditar = pastorFicha;
                    setPastorFicha(null);
                    abrirEdicion(usuarioParaEditar);
                  }}
                  className="px-4 py-2 bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 hover:border-blue-300 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Edit2 size={13} />
                  <span>Editar Iglesia o Celular</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPastorFicha(null)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer ml-auto"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL DE EDICIÓN (SOLO DIRECTIVA / DOMINIO GLOBAL)
      ========================================================================= */}
      {usuarioEditando && perfil?.esDominioGlobal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-950 p-5 sm:p-6 flex justify-between items-center text-white border-b border-slate-800 shrink-0">
              <div>
                <h4 className="font-bold text-lg">Actualizar Iglesia y Pastor</h4>
                <p className="text-xs text-blue-300">Teléfono, dirección física y horarios de reuniones/cultos</p>
              </div>
              <button
                type="button"
                onClick={() => setUsuarioEditando(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarEdicion} className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Nombre Completo del Pastor</label>
                <input
                  type="text"
                  required
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
                />
              </div>

              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl space-y-1.5">
                <label className="block text-xs font-bold text-amber-900 uppercase flex items-center gap-1.5">
                  <Smartphone size={15} className="text-amber-700" />
                  Teléfono Autorizado (WhatsApp)
                </label>
                <input
                  type="tel"
                  required
                  value={editTelefono}
                  onChange={(e) => setEditTelefono(e.target.value)}
                  className="w-full px-3 py-2 border border-amber-300 rounded-xl focus:ring-2 focus:ring-amber-500 text-sm font-bold text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Dirección Física de la Iglesia</label>
                <input
                  type="text"
                  value={editDireccion}
                  onChange={(e) => setEditDireccion(e.target.value)}
                  placeholder="Ej. Calle 17 # 6 - 22 Barrio Los Pinos"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm font-medium"
                />
              </div>

              {/* Días y horarios de cultos */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1.5">
                    <Calendar size={15} className="text-blue-600" />
                    Días y Horarios de Reuniones (Cultos)
                  </label>
                  <button
                    type="button"
                    onClick={agregarCulto}
                    className="text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={12} /> Agregar Servicio
                  </button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {(editHorarios || []).map((h, idx) => (
                    <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 shadow-2xs">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-4">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Día</label>
                          <select
                            value={h.dia || 'Domingo'}
                            onChange={(e) => actualizarHorario(idx, 'dia', e.target.value)}
                            className="w-full text-xs font-bold p-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="Domingo">Domingo</option>
                            <option value="Lunes">Lunes</option>
                            <option value="Martes">Martes</option>
                            <option value="Miércoles">Miércoles</option>
                            <option value="Jueves">Jueves</option>
                            <option value="Viernes">Viernes</option>
                            <option value="Sábado">Sábado</option>
                          </select>
                        </div>
                        <div className="col-span-7">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Horario</label>
                          <input
                            type="text"
                            value={h.hora || ''}
                            onChange={(e) => actualizarHorario(idx, 'hora', e.target.value)}
                            placeholder="Ej. 07:00 PM - 08:30 PM"
                            className="w-full text-xs p-1.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 font-semibold"
                          />
                        </div>
                        <div className="col-span-1 text-right pt-4">
                          {h.tipo !== 'Descanso' ? (
                            <button
                              type="button"
                              onClick={() => eliminarCulto(idx)}
                              className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors cursor-pointer"
                              title="Eliminar este servicio"
                            >
                              <Trash2 size={14} />
                            </button>
                          ) : (
                            <span className="text-[10px] text-amber-500 font-bold" title="Día estatutario de descanso">
                              ★
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-12 gap-2 items-center">
                        <div className="col-span-8">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Nombre del Culto</label>
                          <input
                            type="text"
                            value={h.culto || ''}
                            onChange={(e) => actualizarHorario(idx, 'culto', e.target.value)}
                            placeholder="Ej. Escuela Dominical, Ayuno, Doctrina"
                            className="w-full text-xs p-1.5 border border-slate-200 rounded-lg focus:ring-1 focus:ring-blue-500 font-medium"
                          />
                        </div>
                        <div className="col-span-4">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase">Tipo</label>
                          <select
                            value={h.tipo || 'Culto Principal'}
                            onChange={(e) => actualizarHorario(idx, 'tipo', e.target.value)}
                            className="w-full text-[11px] font-semibold p-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="Culto Principal">Culto Principal</option>
                            <option value="Enseñanza">Enseñanza</option>
                            <option value="Oración">Oración</option>
                            <option value="Ministerios">Ministerios</option>
                            <option value="Administración">Administración</option>
                            <option value="Descanso">Descanso</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-blue-950 uppercase flex items-center gap-1.5">
                    <KeyRound size={14} className="text-blue-700" />
                    Restablecer PIN de Acceso (Opcional)
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditPin('')}
                    className="text-[10px] font-bold bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  >
                    Dejar igual
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={editPin}
                  onChange={(e) => setEditPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Dejar en blanco para conservar el PIN actual"
                  className="w-full px-3 py-2 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm font-bold text-slate-900 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Rol / Cargo</label>
                  <select
                    value={editRol}
                    onChange={(e) => setEditRol(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm bg-white"
                  >
                    <option value="Pastor">Pastor Local</option>
                    <option value="Presbitero">Presbítero Zonal</option>
                    <option value="Administracion">Administración y Finanzas</option>
                    <option value="Abogado">Asesoría Jurídica</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Estado</label>
                  <select
                    value={editActivo ? 'true' : 'false'}
                    onChange={(e) => setEditActivo(e.target.value === 'true')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm bg-white font-semibold"
                  >
                    <option value="true">Activo</option>
                    <option value="false">Suspendido</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex gap-2">
                <button
                  type="button"
                  onClick={() => setUsuarioEditando(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoEdicion}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  {guardandoEdicion ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
