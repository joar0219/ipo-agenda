import { useEffect, useState } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Calendar as CalendarIcon,
  X,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Filter,
  Plus,
  List,
  Megaphone,
  Clock,
} from 'lucide-react';
import { api } from '../apiClient';
import { useAuth } from '../context/AuthContext';
import { esEventoGlobal, puedeEliminarEvento } from '../permisosAgenda';

import 'react-big-calendar/lib/css/react-big-calendar.css';

const locales = { es: es };
const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales,
});

function aFechaInput(fecha) {
  const f = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(f.getTime())) return '';
  const anio = f.getFullYear();
  const mes = String(f.getMonth() + 1).padStart(2, '0');
  const dia = String(f.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function parsearFechaLocal(fechaStr) {
  if (!fechaStr) return null;
  const [anio, mes, dia] = fechaStr.split('-').map(Number);
  if (!anio || !mes || !dia) return null;
  return new Date(anio, mes - 1, dia);
}

export default function MiAgenda() {
  const { user, perfil } = useAuth();
  const [eventos, setEventos] = useState([]);
  const [filtroAlcance, setFiltroAlcance] = useState('Todos');
  const [modoVista, setModoVista] = useState('calendario');

  // Estados para el Modal de Nuevo Evento
  const [modalAbierto, setModalAbierto] = useState(false);
  const [eventoDetalle, setEventoDetalle] = useState(null);
  const [fechaInput, setFechaInput] = useState(() => aFechaInput(new Date()));
  const [horaInicio, setHoraInicio] = useState('09:00');
  const [horaFin, setHoraFin] = useState('11:00');
  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [nuevaDescripcion, setNuevaDescripcion] = useState('');
  const [nuevoAlcance, setNuevoAlcance] = useState('Local');
  const [esObligatorio, setEsObligatorio] = useState(false);

  const cargarAgenda = async () => {
    try {
      const respuesta = await api('/agenda');
      const eventosFormateados = (respuesta.data || []).map((evento) => ({
        id: evento.id,
        title: evento.titulo,
        descripcion: evento.descripcion || '',
        start: new Date(evento.fecha_inicio),
        end: new Date(evento.fecha_fin),
        tipo_alcance: evento.tipo_alcance,
        es_obligatorio: evento.es_obligatorio,
        usuario_id: evento.usuario_id,
        sede_id: evento.sede_id,
      }));

      setEventos(eventosFormateados);
    } catch (error) {
      console.error('Error al descargar la agenda:', error.message);
    }
  };

  useEffect(() => {
    // La API es la fuente de verdad; el filtro de dominio se aplica en servidor.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargarAgenda();
  }, [user, perfil]);

  const abrirModalParaFecha = (fechaBase) => {
    const fecha = fechaBase instanceof Date ? fechaBase : new Date();
    const valorFecha = aFechaInput(fecha);
    const esLunes = fecha.getDay() === 1;

    setFechaInput(valorFecha);
    setNuevoAlcance(esLunes ? 'Personal' : 'Local');
    setModalAbierto(true);
  };

  const handleSelectSlot = (slotInfo) => {
    abrirModalParaFecha(slotInfo.start);
  };

  const fechaModalObj = parsearFechaLocal(fechaInput);
  const esLunesSeleccionado = fechaModalObj ? fechaModalObj.getDay() === 1 : false;

  const manejarCambioFechaInput = (valor) => {
    setFechaInput(valor);
    const f = parsearFechaLocal(valor);
    if (f && f.getDay() === 1) {
      setNuevoAlcance('Personal');
    }
  };

  // --- GUARDAR ACTIVIDAD EN SUPABASE ---
  const guardarEvento = async (e) => {
    e.preventDefault();
    const baseFecha = parsearFechaLocal(fechaInput);
    if (!nuevoTitulo || !baseFecha) return;

    if (!perfil?.esDominioGlobal && (nuevoAlcance === 'Nacional_IPO' || nuevoAlcance === 'Zonal')) {
      alert('Solo la Directiva o Administración puede publicar reuniones de nivel Directiva IPO.');
      return;
    }

    if (baseFecha.getDay() === 1 && nuevoAlcance !== 'Personal' && nuevoAlcance !== 'Descanso') {
      const confirmarLunes = window.confirm(
        'Recuerda que los lunes están reservados para el descanso pastoral y familiar. ¿Deseas guardar esta actividad de todos modos?'
      );
      if (!confirmarLunes) return;
    }

    const [hI, mI] = (horaInicio || '09:00').split(':').map(Number);
    const [hF, mF] = (horaFin || '11:00').split(':').map(Number);

    const fechaInicio = new Date(baseFecha);
    fechaInicio.setHours(Number.isFinite(hI) ? hI : 9, Number.isFinite(mI) ? mI : 0, 0, 0);

    const fechaFin = new Date(baseFecha);
    fechaFin.setHours(Number.isFinite(hF) ? hF : 11, Number.isFinite(mF) ? mF : 0, 0, 0);
    if (fechaFin <= fechaInicio) {
      fechaFin.setTime(fechaInicio.getTime() + 2 * 60 * 60 * 1000);
    }

    try {
      const respuesta = await api('/agenda', {
        metodo: 'POST',
        cuerpo: {
          titulo: nuevoTitulo,
          descripcion: nuevaDescripcion,
          fechaInicio: fechaInicio.toISOString(),
          fechaFin: fechaFin.toISOString(),
          tipoAlcance: nuevoAlcance,
          esObligatorio,
        },
      });
      const guardado = respuesta.data;

      setEventos(prev => [
        ...prev,
        {
          id: guardado.id,
          title: guardado.titulo,
          descripcion: guardado.descripcion || '',
          start: new Date(guardado.fecha_inicio),
          end: new Date(guardado.fecha_fin),
          tipo_alcance: guardado.tipo_alcance,
          es_obligatorio: guardado.es_obligatorio,
          usuario_id: guardado.usuario_id,
          sede_id: guardado.sede_id,
        }
      ]);

      setModalAbierto(false);
      setNuevoTitulo('');
      setNuevaDescripcion('');
      setNuevoAlcance('Local');
      setEsObligatorio(false);
    } catch (error) {
      console.error('Error al insertar en base de datos:', error.message);
      alert('No se pudo registrar la actividad: ' + error.message);
    }
  };

  const eliminarEvento = async (evento) => {
    if (esEventoGlobal(evento) && !perfil?.esDominioGlobal) {
      alert('Esta es una reunión de la Directiva IPO. Solo la Directiva o Administración puede eliminarla.');
      return;
    }
    if (!puedeEliminarEvento(evento, perfil, user)) {
      alert('Solo el creador de la actividad o la directiva puede eliminarla.');
      return;
    }

    const confirmar = window.confirm(`¿Deseas eliminar la actividad "${evento.title}" de la agenda?`);
    if (!confirmar) return;

    try {
      await api(`/agenda/${evento.id}`, { metodo: 'DELETE' });
      setEventos(prev => prev.filter(ev => ev.id !== evento.id));
      setEventoDetalle(null);
    } catch (error) {
      alert('Error al eliminar evento: ' + error.message);
    }
  };

  const eventosFiltrados = eventos.filter(ev => {
    if (filtroAlcance === 'Todos') return true;
    if (filtroAlcance === 'Personal') return ev.tipo_alcance === 'Personal' || ev.tipo_alcance === 'Descanso';
    if (filtroAlcance === 'Local') return ev.tipo_alcance === 'Local';
    if (filtroAlcance === 'IPO') return ev.tipo_alcance === 'Nacional_IPO' || ev.tipo_alcance === 'Zonal';
    return true;
  });

  const eventosOrdenados = [...eventosFiltrados].sort((a, b) => a.start - b.start);

  const reunionesDirectiva = eventos
    .filter(ev => ev.tipo_alcance === 'Zonal' || ev.tipo_alcance === 'Nacional_IPO')
    .sort((a, b) => a.start - b.start)
    .slice(0, 4);

  const eventStyleGetter = (evento) => {
    let backgroundColor = '#2563eb'; // Azul: Mi Iglesia
    if (evento.tipo_alcance === 'Personal' || evento.tipo_alcance === 'Descanso') {
      backgroundColor = '#059669'; // Verde: Personal
    } else if (evento.tipo_alcance === 'Zonal' || evento.tipo_alcance === 'Nacional_IPO') {
      backgroundColor = '#dc2626'; // Rojo: Directiva IPO
    }
    return {
      style: {
        backgroundColor,
        borderRadius: '8px',
        opacity: 0.95,
        color: 'white',
        border: 'none',
        display: 'block',
        fontSize: '0.8rem',
        fontWeight: '600',
        padding: '3px 7px',
      },
    };
  };

  const obtenerEtiquetaAlcance = (tipo) => {
    if (tipo === 'Personal' || tipo === 'Descanso') return 'Personal';
    if (tipo === 'Local') return 'Mi Iglesia';
    if (tipo === 'Zonal' || tipo === 'Nacional_IPO') return 'Directiva IPO';
    return tipo;
  };

  const obtenerBadgeClase = (tipo) => {
    if (tipo === 'Personal' || tipo === 'Descanso') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (tipo === 'Zonal' || tipo === 'Nacional_IPO') {
      return 'bg-rose-50 text-rose-700 border-rose-200';
    }
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500 h-full flex flex-col relative pb-8">
      {/* Cabecera de Mi Agenda con botón visible + Nueva Actividad */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-2xl font-black text-slate-900">Mi Agenda Pastoral</h3>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Organiza tus actividades personales, las de tu iglesia y consulta las reuniones importantes de la directiva.
            </p>
          </div>

          <button
            type="button"
            onClick={() => abrirModalParaFecha(new Date())}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
          >
            <Plus size={18} />
            <span>Nueva Actividad</span>
          </button>
        </div>

        {/* Barra de filtros + Alternador Calendario / Lista fácil */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase flex items-center gap-1 mr-1">
              <Filter size={13} /> Mostrar:
            </span>
            <button
              type="button"
              onClick={() => setFiltroAlcance('Todos')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filtroAlcance === 'Todos'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Todas ({eventos.length})
            </button>
            <button
              type="button"
              onClick={() => setFiltroAlcance('Personal')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                filtroAlcance === 'Personal'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              Personal
            </button>
            <button
              type="button"
              onClick={() => setFiltroAlcance('Local')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                filtroAlcance === 'Local'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50 text-blue-800 border border-blue-200 hover:bg-blue-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-400"></span>
              Mi Iglesia
            </button>
            <button
              type="button"
              onClick={() => setFiltroAlcance('IPO')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                filtroAlcance === 'IPO'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-red-50 text-red-800 border border-red-200 hover:bg-red-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-400"></span>
              Directiva IPO
            </button>
          </div>

          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setModoVista('calendario')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                modoVista === 'calendario'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarIcon size={14} />
              <span>Calendario</span>
            </button>
            <button
              type="button"
              onClick={() => setModoVista('lista')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                modoVista === 'lista'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List size={14} />
              <span>Lista fácil</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bloque superior: Reuniones Importantes de la Directiva */}
      <div className="bg-white rounded-3xl border border-rose-200 p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Megaphone size={18} className="text-rose-600 shrink-0" />
            <h4 className="font-bold text-slate-900 text-sm sm:text-base">
              Reuniones Importantes de la Directiva
            </h4>
          </div>
          <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
            {reunionesDirectiva.length} {reunionesDirectiva.length === 1 ? 'reunión' : 'reuniones'}
          </span>
        </div>

        {reunionesDirectiva.length === 0 ? (
          <p className="text-xs text-slate-500">
            No hay reuniones importantes de la directiva programadas por el momento.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {reunionesDirectiva.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setEventoDetalle(ev)}
                className="text-left p-3.5 rounded-2xl border border-rose-200 bg-rose-50/50 hover:bg-rose-50 transition-colors cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-rose-700 uppercase">Directiva IPO</span>
                  {ev.es_obligatorio && (
                    <span className="text-[10px] font-bold bg-rose-600 text-white px-1.5 py-0.5 rounded-full">
                      Obligatoria
                    </span>
                  )}
                </div>
                <p className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-1">{ev.title}</p>
                <p className="text-[11px] text-rose-800 font-medium flex items-center gap-1 capitalize">
                  <Clock size={12} />
                  <span>
                    {ev.start?.toLocaleDateString('es-CO', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Contenedor Principal: Vista Calendario o Lista Fácil */}
      {modoVista === 'calendario' ? (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-4 sm:p-6 flex-1 min-h-[600px]">
          <Calendar
            localizer={localizer}
            events={eventosFiltrados}
            startAccessor="start"
            endAccessor="end"
            style={{ height: '70vh', minHeight: '600px' }}
            culture="es"
            selectable={true}
            onSelectSlot={handleSelectSlot}
            onSelectEvent={(ev) => setEventoDetalle(ev)}
            messages={{
              next: 'Sig',
              previous: 'Ant',
              today: 'Hoy',
              month: 'Mes',
              week: 'Semana',
              day: 'Día',
              agenda: 'Lista',
              noEventsInRange: 'No hay actividades programadas en este rango.',
            }}
            eventPropGetter={eventStyleGetter}
          />
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          {eventosOrdenados.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <CalendarIcon size={36} className="text-slate-300 mx-auto" />
              <p className="font-bold text-slate-700">No hay actividades en esta vista.</p>
              <p className="text-xs text-slate-500">
                Haz clic en &quot;Nueva Actividad&quot; para agregar una reunión o recordatorio.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {eventosOrdenados.map((ev) => {
                const diaNumero = ev.start?.getDate();
                const mesCorto = ev.start?.toLocaleDateString('es-CO', { month: 'short' });
                const horaTexto = ev.start?.toLocaleTimeString('es-CO', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const diaSemana = ev.start?.toLocaleDateString('es-CO', { weekday: 'long' });

                return (
                  <div
                    key={ev.id}
                    onClick={() => setEventoDetalle(ev)}
                    className="p-4 sm:p-5 flex items-center gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex flex-col items-center justify-center shrink-0">
                      <span className="text-lg font-black text-slate-900 leading-none">{diaNumero}</span>
                      <span className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">{mesCorto}</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h5 className="font-bold text-slate-900 text-sm sm:text-base truncate">{ev.title}</h5>
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${obtenerBadgeClase(ev.tipo_alcance)}`}>
                          {obtenerEtiquetaAlcance(ev.tipo_alcance)}
                        </span>
                        {ev.es_obligatorio && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                            Obligatoria
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 capitalize mt-0.5">
                        {diaSemana} · {horaTexto}
                      </p>
                      {ev.descripcion && (
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ev.descripcion}</p>
                      )}
                    </div>

                    {puedeEliminarEvento(ev, perfil, user) && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          eliminarEvento(ev);
                        }}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors shrink-0 cursor-pointer"
                        title="Eliminar actividad"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- MODAL EMERGENTE PARA PROGRAMAR NUEVA ACTIVIDAD --- */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-slate-900 text-white">
              <h3 className="font-bold flex items-center gap-2">
                <CalendarIcon size={18} className="text-blue-400" />
                Nueva Actividad en Agenda
              </h3>
              <button
                type="button"
                onClick={() => setModalAbierto(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarEvento} className="p-5 space-y-4">
              {esLunesSeleccionado && (
                <div className="bg-amber-50 text-amber-900 text-xs p-3 rounded-xl border border-amber-200 flex gap-2 items-start">
                  <AlertCircle size={16} className="mt-0.5 shrink-0 text-amber-600" />
                  <p>
                    <strong>Lunes de Descanso Pastoral:</strong> Por política de la IPO se protege este día para descanso familiar. Se preseleccionó tu agenda <strong>Personal</strong>.
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Título de la Actividad</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={nuevoTitulo}
                  onChange={(e) => setNuevoTitulo(e.target.value)}
                  placeholder="Ej. Visita pastoral, Culto especial, Cita médica..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Fecha</label>
                <input
                  type="date"
                  required
                  value={fechaInput}
                  onChange={(e) => manejarCambioFechaInput(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase block mb-1">Hora Inicio</label>
                  <input
                    type="time"
                    value={horaInicio}
                    onChange={(e) => setHoraInicio(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase block mb-1">Hora Fin</label>
                  <input
                    type="time"
                    value={horaFin}
                    onChange={(e) => setHoraFin(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">¿Para quién es esta actividad?</label>
                <select
                  value={nuevoAlcance}
                  onChange={(e) => setNuevoAlcance(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm bg-white font-semibold text-slate-800"
                >
                  <option value="Personal">🟢 Personal — Solo visible para ti</option>
                  <option value="Local">🔵 Mi Iglesia — Cultos y eventos de tu congregación</option>
                  {perfil?.esDominioGlobal && (
                    <>
                      <option value="Zonal">🔴 Directiva IPO — Reuniones importantes de la directiva (Zonal)</option>
                      <option value="Nacional_IPO">🔴 Directiva IPO — Reunión Nacional</option>
                    </>
                  )}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 uppercase">Notas o Descripción (Opcional)</label>
                <textarea
                  rows={2}
                  value={nuevaDescripcion}
                  onChange={(e) => setNuevaDescripcion(e.target.value)}
                  placeholder="Detalles del lugar, predicador o recordatorios..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              {nuevoAlcance !== 'Personal' && (
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={esObligatorio}
                    onChange={(e) => setEsObligatorio(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Marcar como asistencia obligatoria</span>
                </label>
              )}

              <div className="pt-3 border-t border-slate-100 flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalAbierto(false)}
                  className="flex-1 py-2.5 px-4 border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 px-4 rounded-xl transition-colors shadow-sm text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 size={16} />
                  Guardar en Agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- MODAL DETALLE DE EVENTO --- */}
      {eventoDetalle && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 bg-slate-900 text-white flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-300">
                {obtenerEtiquetaAlcance(eventoDetalle.tipo_alcance)}
              </span>
              <button
                type="button"
                onClick={() => setEventoDetalle(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <h4 className="text-xl font-black text-slate-900">{eventoDetalle.title}</h4>
              {eventoDetalle.descripcion && (
                <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {eventoDetalle.descripcion}
                </p>
              )}
              <div className="text-xs text-slate-500 space-y-1">
                <p>
                  <strong>Inicio:</strong>{' '}
                  {eventoDetalle.start?.toLocaleString('es-CO', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <p>
                  <strong>Finalización:</strong>{' '}
                  {eventoDetalle.end?.toLocaleString('es-CO', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-between">
                {puedeEliminarEvento(eventoDetalle, perfil, user) && (
                  <button
                    type="button"
                    onClick={() => eliminarEvento(eventoDetalle)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Trash2 size={14} />
                    Eliminar Actividad
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEventoDetalle(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold cursor-pointer ml-auto"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
