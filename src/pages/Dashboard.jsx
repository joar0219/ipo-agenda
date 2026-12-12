import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  FileCheck2,
  Church,
  Megaphone,
  ArrowRight,
  Calendar,
  Trash2,
  CheckCircle2,
  Clock,
  Plus,
} from 'lucide-react';
import { api } from '../apiClient';
import { useAuth } from '../context/AuthContext';
import { puedeEliminarEvento } from '../permisosAgenda';

function formatearFechaLegible(fechaIso) {
  if (!fechaIso) return '';
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) return '';
  return fecha.toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatearFechaCorta(fechaStr) {
  if (!fechaStr) return 'Sin fecha límite';
  const partes = String(fechaStr).slice(0, 10).split('-');
  if (partes.length !== 3) return fechaStr;
  const fecha = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
  return fecha.toLocaleDateString('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function Dashboard() {
  const { user, perfil } = useAuth();
  const [eventos, setEventos] = useState([]);
  const [deberesLista, setDeberesLista] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [ahora] = useState(() => Date.now());

  const cargarInicio = async () => {
    try {
      setCargando(true);
      const [resAgenda, resDeberes] = await Promise.allSettled([
        api('/agenda'),
        api('/deberes'),
      ]);

      if (resAgenda.status === 'fulfilled') {
        setEventos(resAgenda.value.data || []);
      }

      if (resDeberes.status === 'fulfilled') {
        const { deberes = [], entregas = [] } = resDeberes.value.data || {};
        const idActual = user?.id || perfil?.id;
        const entregasPropias = {};
        entregas.forEach((entrega) => {
          if (!idActual || entrega.usuario_id === idActual) {
            entregasPropias[entrega.deber_id] = entrega;
          }
        });

        setDeberesLista(
          deberes.map((d) => ({
            id: d.id,
            titulo: d.titulo,
            fechaLimite: d.fecha_limite,
            prioridad: d.prioridad || 'MEDIA',
            entregado: entregasPropias[d.id]?.estado === 'completado',
          })),
        );
      }
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    // Carga inicial de datos desde las APIs seguras del servidor.
    cargarInicio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, perfil?.id]);

  const eliminarEvento = async (id) => {
    const confirmar = window.confirm('¿Deseas eliminar esta actividad de tu agenda?');
    if (!confirmar) return;

    try {
      await api(`/agenda/${id}`, { metodo: 'DELETE' });
      setEventos((prev) => prev.filter((ev) => ev.id !== id));
    } catch (error) {
      alert('No se pudo eliminar: ' + error.message);
    }
  };

  const ordenarPorProximidad = (lista) => {
    const futuros = lista
      .filter((ev) => new Date(ev.fecha_fin || ev.fecha_inicio).getTime() >= ahora - 86400000)
      .sort((a, b) => new Date(a.fecha_inicio) - new Date(b.fecha_inicio));
    if (futuros.length > 0) return futuros;
    return [...lista].sort((a, b) => new Date(b.fecha_inicio) - new Date(a.fecha_inicio));
  };

  const reunionesDirectiva = ordenarPorProximidad(
    eventos.filter((ev) => ev.tipo_alcance === 'Zonal' || ev.tipo_alcance === 'Nacional_IPO'),
  ).slice(0, 4);

  const misActividades = ordenarPorProximidad(
    eventos.filter((ev) => ev.tipo_alcance !== 'Zonal' && ev.tipo_alcance !== 'Nacional_IPO'),
  ).slice(0, 5);

  const deberesPendientes = deberesLista.filter((d) => !d.entregado).length;
  const deberesCompletados = deberesLista.filter((d) => d.entregado).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-8">
      {/* Bienvenida + 3 Accesos Rápidos Principales */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/logo-ipo.png"
              alt="Iglesia Panamericana de Occidente"
              className="w-16 h-16 rounded-2xl object-contain bg-white p-1 shadow-md border border-slate-200 shrink-0"
            />
            <div>
              <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                Misión Panamericana de Colombia · Zona Sur-Occidente
              </span>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Bienvenido, {perfil?.nombre_completo || 'Pastor'}
              </h3>
              <p className="text-slate-500 text-xs sm:text-sm">
                {perfil?.sede_nombre || 'Congregación Local IPO'} · Todo tu trabajo ministerial en un solo lugar.
              </p>
            </div>
          </div>
        </div>

        {/* 3 Tarjetas de Acceso Rápido */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            to="/agenda"
            className="group p-4 rounded-2xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 hover:border-blue-300 transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <CalendarDays size={22} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm sm:text-base">Mi Agenda</h4>
                <p className="text-xs text-slate-600">
                  Ver calendario y agendar actividades
                </p>
              </div>
            </div>
            <ArrowRight size={18} className="text-blue-600 group-hover:translate-x-1 transition-transform shrink-0" />
          </Link>

          <Link
            to="/deberes"
            className="group p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 hover:border-emerald-300 transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <FileCheck2 size={22} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base">Informes y Documentos</h4>
                  {deberesPendientes > 0 && (
                    <span className="text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded-full">
                      {deberesPendientes} pendiente{deberesPendientes === 1 ? '' : 's'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">
                  Subir documentos o revisar entregas
                </p>
              </div>
            </div>
            <ArrowRight size={18} className="text-emerald-600 group-hover:translate-x-1 transition-transform shrink-0" />
          </Link>

          <Link
            to="/registro"
            className="group p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100/80 hover:border-slate-300 transition-all flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm shrink-0">
                <Church size={22} />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm sm:text-base">Directorio de Iglesias</h4>
                <p className="text-xs text-slate-600">
                  Iglesias, direcciones, horarios y eventos
                </p>
              </div>
            </div>
            <ArrowRight size={18} className="text-slate-700 group-hover:translate-x-1 transition-transform shrink-0" />
          </Link>
        </div>
      </div>

      {/* Bloque Destacado: Reuniones Importantes de la Directiva (IPO) */}
      <div className="bg-white rounded-3xl border-2 border-rose-200 shadow-xs overflow-hidden">
        <div className="bg-rose-50/80 px-5 py-4 border-b border-rose-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Megaphone size={18} />
            </div>
            <div>
              <h4 className="text-base font-extrabold text-slate-900">
                Reuniones Importantes de la Directiva (IPO)
              </h4>
              <p className="text-xs text-rose-800 font-medium">
                Convocatorias zonales y nacionales visibles para todo el cuerpo ministerial
              </p>
            </div>
          </div>

          <Link
            to="/agenda"
            className="text-xs font-bold text-rose-700 hover:text-rose-900 inline-flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Ver toda la agenda</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="p-5">
          {cargando ? (
            <p className="text-sm text-slate-500">Cargando reuniones de la directiva...</p>
          ) : reunionesDirectiva.length === 0 ? (
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm text-slate-600">
              No hay reuniones importantes de la directiva programadas por ahora. Cuando la directiva publique una convocatoria aparecerá destacada aquí.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {reunionesDirectiva.map((ev) => (
                <div
                  key={ev.id}
                  className="p-4 rounded-2xl border border-rose-200 bg-rose-50/40 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h5 className="font-bold text-slate-900 text-sm leading-snug">{ev.titulo}</h5>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                        {ev.tipo_alcance === 'Nacional_IPO' ? 'Directiva Nacional' : 'Reunión Directiva'}
                      </span>
                      {ev.es_obligatorio && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                          Obligatoria
                        </span>
                      )}
                    </div>
                  </div>
                  {ev.descripcion && (
                    <p className="text-xs text-slate-600 line-clamp-2">{ev.descripcion}</p>
                  )}
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 capitalize pt-1">
                    <Clock size={13} />
                    <span>{formatearFechaLegible(ev.fecha_inicio)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Dos columnas limpias: Mis Próximas Actividades + Informes y Documentos Requeridos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Columna 1: Mis Próximas Actividades */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-blue-600" />
              <h4 className="font-bold text-slate-900 text-base">Mis Próximas Actividades</h4>
            </div>
            <Link
              to="/agenda"
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
            >
              <Plus size={14} />
              <span>Agendar en Mi Agenda</span>
            </Link>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {cargando ? (
              <div className="p-6 text-center text-sm text-slate-500">Cargando actividades...</div>
            ) : misActividades.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-700">Tu agenda personal y de iglesia está libre.</p>
                <p className="text-xs text-slate-500">
                  Puedes programar visitas, cultos o recordatorios personales desde Mi Agenda.
                </p>
              </div>
            ) : (
              misActividades.map((evento) => {
                const esPersonal = evento.tipo_alcance === 'Personal' || evento.tipo_alcance === 'Descanso';
                return (
                  <div key={evento.id} className="p-4 flex items-center gap-3 hover:bg-slate-50/70 transition-colors">
                    <div
                      className={`w-2 h-10 rounded-full shrink-0 ${
                        esPersonal ? 'bg-emerald-500' : 'bg-blue-600'
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h5 className="font-bold text-slate-900 text-sm truncate">{evento.titulo}</h5>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            esPersonal
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {esPersonal ? 'Personal' : 'Mi Iglesia'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 capitalize mt-0.5">
                        {formatearFechaLegible(evento.fecha_inicio)}
                      </p>
                    </div>
                    {puedeEliminarEvento(evento, perfil, user) && (
                      <button
                        onClick={() => eliminarEvento(evento.id)}
                        className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
                        title="Eliminar actividad"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Columna 2: Informes y Documentos Requeridos */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div className="flex items-center gap-2">
              <FileCheck2 size={18} className="text-emerald-600" />
              <div>
                <h4 className="font-bold text-slate-900 text-base">Informes y Documentos Requeridos</h4>
                <p className="text-[11px] text-slate-500 font-medium">
                  {deberesLista.length > 0
                    ? `${deberesCompletados} de ${deberesLista.length} entregados`
                    : 'Sin documentos solicitados por ahora'}
                </p>
              </div>
            </div>
            <Link
              to="/deberes"
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors"
            >
              <span>Gestionar Informes</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {cargando ? (
              <div className="p-6 text-center text-sm text-slate-500">Cargando documentos requeridos...</div>
            ) : deberesLista.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 size={28} className="text-emerald-500 mx-auto" />
                <p className="text-sm font-semibold text-slate-700">¡Estás al día!</p>
                <p className="text-xs text-slate-500">
                  No hay informes ni documentos pendientes en este momento.
                </p>
              </div>
            ) : (
              deberesLista.slice(0, 5).map((deber) => (
                <div key={deber.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
                  <div className="min-w-0">
                    <h5 className="font-bold text-slate-900 text-sm truncate">{deber.titulo}</h5>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Fecha límite: <span className="font-semibold text-slate-700">{formatearFechaCorta(deber.fechaLimite)}</span>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold ${
                      deber.entregado
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {deber.entregado ? 'Entregado' : 'Pendiente'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
