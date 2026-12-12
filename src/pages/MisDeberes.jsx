import { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Circle,
  User,
  UploadCloud,
  FileText,
  AlertCircle,
  Calendar,
  Check,
  Loader2,
  RefreshCw,
  ExternalLink,
  Building,
  Plus,
  Send,
  X,
  CheckCheck,
} from 'lucide-react';
import { api } from '../apiClient';
import { useAuth } from '../context/AuthContext';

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

const SEDES_RESPALDO_AUDITORIA = [
  {
    id: 'respaldo-roldanillo',
    nombre_completo: 'José Orlando Arcila',
    telefono: '+57 311 387 0976',
    activo: true,
    sedes: { nombre: 'Sede Central Roldanillo', departamento: 'Valle del Cauca' },
  },
  {
    id: 'respaldo-pereira',
    nombre_completo: 'Gabriel González',
    telefono: '+57 310 857 0176',
    activo: true,
    sedes: { nombre: 'Presbiterio Central Pereira', departamento: 'Risaralda' },
  },
];

export default function MisDeberes() {
  const { user, perfil } = useAuth();
  const esAuditor = Boolean(perfil?.esAdministradora || perfil?.esDominioGlobal);

  const [vistaActiva, setVistaActiva] = useState(esAuditor ? 'auditoria' : 'mis-deberes');
  const [deberesCrudos, setDeberesCrudos] = useState([]);
  const [entregasCrudas, setEntregasCrudas] = useState([]);
  const [usuariosAuditoria, setUsuariosAuditoria] = useState([]);
  const [deberSeleccionadoId, setDeberSeleccionadoId] = useState('');
  const [cargando, setCargando] = useState(true);
  const [procesandoId, setProcesandoId] = useState(null);
  const [subiendoId, setSubiendoId] = useState(null);

  // Estados para el Modal: "Solicitar Informe o Documento"
  const [modalNuevoDeber, setModalNuevoDeber] = useState(false);
  const [nuevoTitulo, setNuevoTitulo] = useState('');
  const [nuevaDescripcion, setNuevaDescripcion] = useState('');
  const [nuevaFechaLimite, setNuevaFechaLimite] = useState('');
  const [nuevaPrioridad, setNuevaPrioridad] = useState('MEDIA');
  const [nuevoRequiereAdjunto, setNuevoRequiereAdjunto] = useState(true);
  const [guardandoDeber, setGuardandoDeber] = useState(false);

  // Filtro de departamento
  const [filtroDpto, setFiltroDpto] = useState('Todos');

  const cargarDeberes = async () => {
    try {
      setCargando(true);
      const [resDeberes, resUsuarios] = await Promise.allSettled([
        api('/deberes'),
        esAuditor ? api('/usuarios') : Promise.resolve(null),
      ]);

      if (resDeberes.status === 'fulfilled') {
        const { deberes = [], entregas = [] } = resDeberes.value.data || {};
        setDeberesCrudos(deberes);
        setEntregasCrudas(entregas);
        setDeberSeleccionadoId((prev) => {
          if (prev && deberes.some((d) => String(d.id) === String(prev))) return prev;
          return deberes[0]?.id ? String(deberes[0].id) : '';
        });
      }

      if (esAuditor && resUsuarios.status === 'fulfilled' && resUsuarios.value) {
        const lista = (resUsuarios.value.data || []).filter(
          (u) =>
            u.activo !== false &&
            !NOMBRES_FICTICIOS_EXCLUIDOS.includes((u.nombre_completo || '').toLowerCase().trim()),
        );
        setUsuariosAuditoria(lista);
      }
    } catch (error) {
      console.error('Error al cargar informes y documentos:', error.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    // La vista por defecto depende del rol real recibido en el perfil.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVistaActiva(esAuditor ? 'auditoria' : 'mis-deberes');
  }, [esAuditor]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargarDeberes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, perfil, esAuditor]);

  const idUsuarioActual = user?.id || perfil?.id;

  const tareas = useMemo(() => {
    const entregasMap = {};
    entregasCrudas.forEach((entrega) => {
      if (!idUsuarioActual || entrega.usuario_id === idUsuarioActual) {
        entregasMap[entrega.deber_id] = entrega;
      }
    });

    return deberesCrudos.map((deber) => {
      const miEntrega = entregasMap[deber.id];
      return {
        id: deber.id,
        titulo: deber.titulo,
        descripcion: deber.descripcion,
        asignadoPor: deber.asignado_por || 'Administración Zonal IPO',
        fechaLimite: deber.fecha_limite,
        prioridad: deber.prioridad || 'MEDIA',
        requiereAdjunto: Boolean(deber.requiere_adjunto),
        estado: miEntrega?.estado === 'completado' ? 'completado' : 'pendiente',
        archivoUrl: miEntrega?.archivo_url || null,
        fechaEntrega: miEntrega?.fecha_entrega || null,
      };
    });
  }, [deberesCrudos, entregasCrudas, idUsuarioActual]);

  const deberActualAuditoria = useMemo(() => {
    return (
      deberesCrudos.find((d) => String(d.id) === String(deberSeleccionadoId)) ||
      deberesCrudos[0] ||
      null
    );
  }, [deberesCrudos, deberSeleccionadoId]);

  const auditoriaSedes = useMemo(() => {
    const baseUsuarios = usuariosAuditoria.length > 0 ? usuariosAuditoria : SEDES_RESPALDO_AUDITORIA;

    return baseUsuarios.map((u, idx) => {
      const digitosUsuario = (u.telefono || '').replace(/\D/g, '').slice(-10);
      const entrega = entregasCrudas.find((e) => {
        const coincideDeber = !deberActualAuditoria || String(e.deber_id) === String(deberActualAuditoria.id);
        if (!coincideDeber || e.estado !== 'completado') return false;
        if (e.usuario_id && u.id && e.usuario_id === u.id) return true;
        const digitosEntrega = (e.perfiles?.telefono || '').replace(/\D/g, '').slice(-10);
        return Boolean(digitosUsuario && digitosEntrega && digitosEntrega === digitosUsuario);
      });

      return {
        id: u.id || `sede-${idx}`,
        sede: u.sedes?.nombre || 'Congregación Local IPO',
        departamento: u.sedes?.departamento || 'Zona Sur-Occidente',
        pastor: u.nombre_completo || 'Pastor Titular',
        telefono: u.telefono || '',
        informe: deberActualAuditoria?.titulo || 'Informe / Documentación Requerida',
        fechaLimite: deberActualAuditoria?.fecha_limite || null,
        estado: entrega ? 'Entregado' : 'Pendiente',
        fechaEntrega: entrega?.fecha_entrega ? entrega.fecha_entrega.slice(0, 10) : null,
        soporteUrl: entrega?.archivo_url || null,
      };
    });
  }, [usuariosAuditoria, entregasCrudas, deberActualAuditoria]);

  const alternarEstado = async (id) => {
    const tareaActual = tareas.find((t) => t.id === id);
    if (!tareaActual) return;

    const nuevoEstado = tareaActual.estado === 'pendiente' ? 'completado' : 'pendiente';
    setProcesandoId(id);

    try {
      const respuesta = await api('/entregas', {
        metodo: 'PATCH',
        cuerpo: { deberId: id, estado: nuevoEstado },
      });
      const actualizada = respuesta.data;
      setEntregasCrudas((prev) => {
        const existe = prev.some(
          (e) => String(e.deber_id) === String(id) && e.usuario_id === idUsuarioActual,
        );
        if (existe) {
          return prev.map((e) =>
            String(e.deber_id) === String(id) && e.usuario_id === idUsuarioActual
              ? { ...e, estado: nuevoEstado, fecha_entrega: actualizada?.fecha_entrega || null }
              : e,
          );
        }
        return [
          ...prev,
          {
            deber_id: id,
            usuario_id: idUsuarioActual,
            estado: nuevoEstado,
            fecha_entrega: actualizada?.fecha_entrega || new Date().toISOString(),
            perfiles: { nombre_completo: perfil?.nombre_completo, telefono: perfil?.telefono },
          },
        ];
      });
    } catch (error) {
      console.error('Error actualizando estado:', error);
    } finally {
      setProcesandoId(null);
    }
  };

  const manejarSubidaArchivo = (tarea) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.pdf,image/png,image/jpeg,image/webp';
    input.onchange = async (e) => {
      const archivo = e.target.files?.[0];
      if (!archivo) return;

      if (archivo.size > 3 * 1024 * 1024) {
        alert('El archivo no debe superar 3 MB.');
        return;
      }

      setSubiendoId(tarea.id);
      try {
        const contenidoBase64 = await new Promise((resolve, reject) => {
          const lector = new FileReader();
          lector.onload = () => resolve(String(lector.result).split(',')[1] || '');
          lector.onerror = () => reject(new Error('No se pudo leer el archivo.'));
          lector.readAsDataURL(archivo);
        });

        const respuesta = await api('/entregas/archivo', {
          metodo: 'POST',
          cuerpo: {
            deberId: tarea.id,
            archivo: {
              nombre: archivo.name,
              tipo: archivo.type,
              contenidoBase64,
            },
          },
        });
        const urlFirmada = respuesta.data?.url || null;
        const ahora = new Date().toISOString();

        setEntregasCrudas((prev) => {
          const sinAnterior = prev.filter(
            (item) => !(String(item.deber_id) === String(tarea.id) && item.usuario_id === idUsuarioActual),
          );
          return [
            ...sinAnterior,
            {
              deber_id: tarea.id,
              usuario_id: idUsuarioActual,
              estado: 'completado',
              archivo_url: urlFirmada,
              fecha_entrega: ahora,
              perfiles: { nombre_completo: perfil?.nombre_completo, telefono: perfil?.telefono },
            },
          ];
        });

        alert(`Documento "${archivo.name}" enviado correctamente.`);
      } catch (error) {
        alert('No se pudo enviar el documento: ' + error.message);
      } finally {
        setSubiendoId(null);
      }
    };
    input.click();
  };

  const emitirNuevoDeberZonal = async (e) => {
    e.preventDefault();
    if (!nuevoTitulo || !nuevaFechaLimite) return;

    setGuardandoDeber(true);
    try {
      await api('/deberes', {
        metodo: 'POST',
        cuerpo: {
          titulo: nuevoTitulo,
          descripcion: nuevaDescripcion || 'Documentación requerida para las iglesias de la zona.',
          fechaLimite: nuevaFechaLimite,
          prioridad: nuevaPrioridad,
          requiereAdjunto: nuevoRequiereAdjunto,
        },
      });

      alert('Solicitud de informe publicada correctamente para todas las iglesias.');
      setModalNuevoDeber(false);
      setNuevoTitulo('');
      setNuevaDescripcion('');
      setNuevaFechaLimite('');
      cargarDeberes();
    } catch (error) {
      alert('Error al publicar solicitud: ' + error.message);
    } finally {
      setGuardandoDeber(false);
    }
  };

  const sedesFiltradas =
    filtroDpto === 'Todos'
      ? auditoriaSedes
      : auditoriaSedes.filter((s) => s.departamento === filtroDpto);

  const sedesAlDia = auditoriaSedes.filter((s) => s.estado === 'Entregado').length;
  const sedesPendientes = auditoriaSedes.filter((s) => s.estado === 'Pendiente').length;
  const porcentajeCumplimiento =
    auditoriaSedes.length > 0 ? Math.round((sedesAlDia / auditoriaSedes.length) * 100) : 0;

  const pendientes = tareas.filter((t) => t.estado === 'pendiente').length;
  const urgentes = tareas.filter((t) => t.estado === 'pendiente' && t.prioridad === 'ALTA').length;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-500 pt-2 pb-10">
      {/* Encabezado limpio */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h3 className="text-2xl font-black text-slate-900">
            {esAuditor ? 'Control de Informes y Documentos' : 'Informes y Documentos'}
          </h3>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            {esAuditor
              ? 'Revisa qué iglesias ya entregaron sus informes y solicita nueva documentación fácilmente.'
              : 'Aquí puedes ver los informes solicitados y subir tus archivos en PDF o foto desde el celular o computador.'}
          </p>
        </div>

        {/* Pestañas de Vista */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          {esAuditor && (
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setVistaActiva('auditoria')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  vistaActiva === 'auditoria'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building size={14} className="text-blue-600" />
                <span>Entregas por Iglesia ({auditoriaSedes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setVistaActiva('mis-deberes')}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  vistaActiva === 'mis-deberes'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText size={14} className="text-emerald-600" />
                <span>Mis Informes</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={cargarDeberes}
            disabled={cargando}
            className="p-2.5 text-slate-500 hover:text-slate-800 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors shadow-xs cursor-pointer"
            title="Actualizar lista"
          >
            <RefreshCw size={18} className={cargando ? 'animate-spin text-blue-600' : ''} />
          </button>
        </div>
      </div>

      {/* =========================================================================
          VISTA 1: ENTREGAS POR IGLESIA (DIRECTIVA / ADMINISTRACIÓN)
      ========================================================================= */}
      {vistaActiva === 'auditoria' && esAuditor && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Métricas amigables */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-400 uppercase">Iglesias</span>
              <p className="text-2xl font-black text-slate-800 mt-1">{auditoriaSedes.length}</p>
              <span className="text-[11px] text-blue-600 font-medium">Registradas en zona</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-400 uppercase">Entregados</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">{sedesAlDia}</p>
              <span className="text-[11px] text-emerald-600 font-medium">Documentos recibidos</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <span className="text-xs font-semibold text-slate-400 uppercase">Pendientes</span>
              <p className="text-2xl font-black text-amber-600 mt-1">{sedesPendientes}</p>
              <span className="text-[11px] text-amber-700 font-medium">Por entregar</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-400 uppercase">Cumplimiento</span>
                <p className="text-2xl font-black text-blue-600 mt-1">{porcentajeCumplimiento}%</p>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 mt-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${porcentajeCumplimiento}%` }}></div>
              </div>
            </div>
          </div>

          {/* Barra de Filtros, Selector de Informe y Botón Solicitar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              {deberesCrudos.length > 1 && (
                <select
                  value={deberSeleccionadoId}
                  onChange={(e) => setDeberSeleccionadoId(e.target.value)}
                  className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-blue-900 outline-none mr-2"
                >
                  {deberesCrudos.map((d) => (
                    <option key={d.id} value={String(d.id)}>
                      {d.titulo}
                    </option>
                  ))}
                </select>
              )}

              <span className="text-xs font-bold text-slate-500 uppercase mr-1">Zona:</span>
              {['Todos', 'Valle del Cauca', 'Risaralda', 'Quindío', 'Caldas', 'Chocó'].map((dpto) => (
                <button
                  key={dpto}
                  type="button"
                  onClick={() => setFiltroDpto(dpto)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    filtroDpto === dpto
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {dpto}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setModalNuevoDeber(true)}
              className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm shrink-0 cursor-pointer"
            >
              <Plus size={16} />
              Solicitar Informe o Documento
            </button>
          </div>

          {/* Tabla de Entregas por Iglesia */}
          <div className="bg-white rounded-3xl shadow-xs border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900 text-white text-xs uppercase tracking-wider font-semibold">
                    <th className="p-4 pl-6">Iglesia / Sede</th>
                    <th className="p-4">Pastor / Encargado</th>
                    <th className="p-4">Documento Solicitado</th>
                    <th className="p-4 text-center">Estado</th>
                    <th className="p-4 text-right pr-6">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {sedesFiltradas.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-500 text-sm">
                        No hay iglesias registradas en este departamento.
                      </td>
                    </tr>
                  ) : (
                    sedesFiltradas.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-4 pl-6">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Building size={15} className="text-blue-600 shrink-0" />
                            {item.sede}
                          </div>
                          <div className="text-xs text-slate-400 pl-5">{item.departamento}</div>
                        </td>

                        <td className="p-4">
                          <div className="font-medium text-slate-800">{item.pastor}</div>
                          <div className="text-xs text-slate-500">{item.telefono}</div>
                        </td>

                        <td className="p-4">
                          <div className="font-medium text-slate-700">{item.informe}</div>
                          {item.fechaEntrega ? (
                            <div className="text-xs text-emerald-600 font-medium">Entregado: {item.fechaEntrega}</div>
                          ) : item.fechaLimite ? (
                            <div className="text-xs text-amber-700 font-medium">Fecha límite: {item.fechaLimite}</div>
                          ) : (
                            <div className="text-xs text-slate-500 font-medium">Pendiente de entrega</div>
                          )}
                        </td>

                        <td className="p-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                              item.estado === 'Entregado'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {item.estado === 'Entregado' ? <CheckCheck size={14} /> : <AlertCircle size={14} />}
                            {item.estado}
                          </span>
                        </td>

                        <td className="p-4 text-right pr-6">
                          {item.soporteUrl ? (
                            <a
                              href={item.soporteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 rounded-lg text-xs font-semibold transition-colors"
                            >
                              <FileText size={14} />
                              Ver Documento
                              <ExternalLink size={12} />
                            </a>
                          ) : item.telefono ? (
                            <a
                              href={`https://wa.me/${item.telefono.replace(/\D/g, '')}?text=${encodeURIComponent(
                                `Paz de Cristo Pastor ${item.pastor}. Le saludamos de la Administración Zonal de la Misión Panamericana. Le recordamos amablemente enviar el soporte de: ${item.informe} (${item.sede}).`,
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors"
                            >
                              <Send size={13} />
                              Recordar por WhatsApp
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">Sin teléfono</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VISTA 2: MIS INFORMES (PASTOR LOCAL / SUBIDA DE DOCUMENTOS)
      ========================================================================= */}
      {(!esAuditor || vistaActiva === 'mis-deberes') && (
        <div className="space-y-4 animate-in fade-in duration-300">
          {/* Resumen claro */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 font-medium">
              Acepta documentos en <strong>PDF o foto (JPG / PNG)</strong> de hasta 3 MB.
            </p>
            <div className="flex gap-3">
              <div className="bg-white border border-slate-200 px-4 py-2 rounded-xl flex flex-col items-center shadow-xs">
                <span className="text-xl font-bold text-slate-700">{pendientes}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pendientes</span>
              </div>
              {urgentes > 0 && (
                <div className="bg-rose-50 border border-rose-100 px-4 py-2 rounded-xl flex flex-col items-center shadow-xs">
                  <span className="text-xl font-bold text-rose-600">{urgentes}</span>
                  <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">Prioritarios</span>
                </div>
              )}
            </div>
          </div>

          {cargando && (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Loader2 size={32} className="animate-spin text-blue-600 mx-auto mb-3" />
              <p className="text-slate-600 font-medium">Cargando tus informes y documentos...</p>
            </div>
          )}

          {!cargando && tareas.length === 0 && (
            <div className="p-12 text-center bg-white rounded-3xl border border-emerald-200 shadow-xs space-y-2">
              <CheckCircle2 size={40} className="text-emerald-500 mx-auto" />
              <h4 className="text-lg font-bold text-slate-900">¡Estás al día!</h4>
              <p className="text-sm text-slate-500">
                No tienes documentos pendientes por entregar en este momento.
              </p>
            </div>
          )}

          {!cargando &&
            tareas.map((tarea) => (
              <div
                key={tarea.id}
                className={`relative bg-white rounded-3xl border p-5 transition-all duration-200 hover:shadow-md flex flex-col sm:flex-row gap-5 ${
                  tarea.estado === 'completado'
                    ? 'border-slate-200 bg-slate-50/70'
                    : tarea.prioridad === 'ALTA'
                      ? 'border-rose-200 shadow-xs'
                      : 'border-slate-200 shadow-xs'
                }`}
              >
                {tarea.estado === 'pendiente' && tarea.prioridad === 'ALTA' && (
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-rose-500 rounded-l-3xl"></div>
                )}

                <button
                  type="button"
                  onClick={() => alternarEstado(tarea.id)}
                  disabled={procesandoId === tarea.id || subiendoId === tarea.id}
                  className="shrink-0 mt-1 sm:mt-0 text-slate-400 hover:text-blue-600 transition-colors focus:outline-none cursor-pointer self-start sm:self-center"
                >
                  {procesandoId === tarea.id ? (
                    <Loader2 size={28} className="animate-spin text-blue-600" />
                  ) : tarea.estado === 'completado' ? (
                    <CheckCircle2 size={28} className="text-emerald-500" />
                  ) : (
                    <Circle size={28} />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h4 className={`text-lg font-bold ${tarea.estado === 'completado' ? 'text-slate-600' : 'text-slate-900'}`}>
                      {tarea.titulo}
                    </h4>
                    {tarea.estado === 'pendiente' && tarea.prioridad === 'ALTA' && (
                      <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-700 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider">
                        <AlertCircle size={12} /> PRIORITARIO
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 mb-4 leading-relaxed max-w-3xl">
                    {tarea.descripcion}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
                    <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1 rounded-md">
                      <User size={14} className="text-slate-400" />
                      Solicitado por: <span className="text-slate-700 font-semibold">{tarea.asignadoPor}</span>
                    </div>
                    <div
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md ${
                        tarea.estado === 'pendiente' && tarea.prioridad === 'ALTA'
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-slate-100'
                      }`}
                    >
                      <Calendar
                        size={14}
                        className={tarea.estado === 'pendiente' && tarea.prioridad === 'ALTA' ? 'text-rose-500' : 'text-slate-400'}
                      />
                      Fecha límite:{' '}
                      <span
                        className={
                          tarea.estado === 'pendiente' && tarea.prioridad === 'ALTA'
                            ? 'text-rose-700 font-bold'
                            : 'text-slate-700'
                        }
                      >
                        {tarea.fechaLimite}
                      </span>
                    </div>

                    {tarea.archivoUrl && (
                      <a
                        href={tarea.archivoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors font-semibold"
                      >
                        <FileText size={13} />
                        Ver mi documento
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>

                <div className="shrink-0 flex sm:flex-col items-center justify-center gap-2 border-t sm:border-t-0 sm:border-l border-slate-100 pt-4 sm:pt-0 sm:pl-5 mt-2 sm:mt-0">
                  {tarea.estado === 'pendiente' ? (
                    <>
                      {tarea.requiereAdjunto ? (
                        <div className="flex flex-col items-center gap-1 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => manejarSubidaArchivo(tarea)}
                            disabled={subiendoId === tarea.id}
                            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-bold transition-colors text-sm shadow-sm cursor-pointer"
                          >
                            {subiendoId === tarea.id ? (
                              <>
                                <Loader2 size={18} className="animate-spin" />
                                Subiendo...
                              </>
                            ) : (
                              <>
                                <UploadCloud size={18} />
                                Subir Documento (PDF o Foto)
                              </>
                            )}
                          </button>
                          <span className="text-[10px] text-slate-400">PDF, JPG o PNG (máx. 3 MB)</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => alternarEstado(tarea.id)}
                          disabled={procesandoId === tarea.id}
                          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-3 rounded-xl font-bold transition-colors text-sm shadow-sm cursor-pointer"
                        >
                          <Check size={18} />
                          Marcar como Entregado
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center text-emerald-600 h-full gap-1">
                      <div className="flex items-center gap-1 font-bold text-xs uppercase tracking-wider text-emerald-700">
                        <CheckCircle2 size={18} className="text-emerald-500" />
                        Entregado
                      </div>
                      {tarea.requiereAdjunto && (
                        <button
                          type="button"
                          onClick={() => manejarSubidaArchivo(tarea)}
                          disabled={subiendoId === tarea.id}
                          className="text-[11px] text-blue-600 hover:text-blue-800 underline font-medium mt-1 cursor-pointer"
                        >
                          Cambiar archivo
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
        </div>
      )}

      {/* =========================================================================
          MODAL: SOLICITAR INFORME O DOCUMENTO
      ========================================================================= */}
      {modalNuevoDeber && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 p-6 flex justify-between items-center text-white">
              <div>
                <h4 className="font-bold text-lg">Solicitar Informe o Documento</h4>
                <p className="text-xs text-slate-400">Las iglesias de la zona recibirán esta solicitud en su buzón</p>
              </div>
              <button
                type="button"
                onClick={() => setModalNuevoDeber(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={emitirNuevoDeberZonal} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Nombre del Informe o Documento</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Informe Financiero Mensual o Censo de Membresía"
                  value={nuevoTitulo}
                  onChange={(e) => setNuevoTitulo(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Indicaciones para el Pastor</label>
                <textarea
                  rows="3"
                  placeholder="Explica brevemente qué debe incluir el documento..."
                  value={nuevaDescripcion}
                  onChange={(e) => setNuevaDescripcion(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Fecha Límite</label>
                  <input
                    type="date"
                    required
                    value={nuevaFechaLimite}
                    onChange={(e) => setNuevaFechaLimite(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Prioridad</label>
                  <select
                    value={nuevaPrioridad}
                    onChange={(e) => setNuevaPrioridad(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-sm bg-white"
                  >
                    <option value="ALTA">Alta (Prioritario)</option>
                    <option value="MEDIA">Normal</option>
                    <option value="BAJA">Baja</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="reqAdjunto"
                  checked={nuevoRequiereAdjunto}
                  onChange={(e) => setNuevoRequiereAdjunto(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="reqAdjunto" className="text-xs font-semibold text-slate-700">
                  Requiere adjuntar archivo (PDF o Foto)
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex gap-2">
                <button
                  type="button"
                  onClick={() => setModalNuevoDeber(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoDeber}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  {guardandoDeber ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                  Publicar Solicitud
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
