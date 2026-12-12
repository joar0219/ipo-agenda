import { NavLink } from 'react-router-dom';
import { Home, CalendarDays, FileCheck2, Church, MapPin, X } from 'lucide-react';

export default function Sidebar({ usuarioActual, sidebarAbierto, setSidebarAbierto }) {
  const clasesMenu = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-3 rounded-xl cursor-pointer transition-colors text-sm ${
      isActive
        ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30 font-bold'
        : 'hover:bg-slate-800 text-slate-300 hover:text-white border border-transparent font-medium'
    }`;

  const cerrarMenuMovil = () => {
    if (window.innerWidth < 768) {
      setSidebarAbierto(false);
    }
  };

  return (
    <>
      {/* Fondo oscuro para móviles (Overlay) */}
      {sidebarAbierto && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 md:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setSidebarAbierto(false)}
        />
      )}

      {/* Contenedor del Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col shadow-2xl transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0
        ${sidebarAbierto ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Encabezado Institucional */}
        <div className="p-5 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <img
              src="/logo-ipo.png"
              alt="Iglesia Panamericana de Occidente"
              className="w-10 h-10 rounded-xl object-contain bg-white p-0.5 shadow-md border border-slate-700 shrink-0"
            />
            <div>
              <span className="text-lg font-black tracking-tight text-white block leading-tight">IPO Gestión</span>
              <span className="text-[11px] text-blue-300 font-semibold block leading-tight">Misión Panamericana</span>
            </div>
          </div>
          <button
            onClick={() => setSidebarAbierto(false)}
            className="md:hidden p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            aria-label="Cerrar menú"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navegación Principal */}
        <nav className="flex-1 p-4 space-y-2 mt-1 overflow-y-auto">
          <NavLink to="/" end className={clasesMenu} onClick={cerrarMenuMovil}>
            <Home size={20} />
            <span>Inicio</span>
          </NavLink>

          <NavLink to="/agenda" className={clasesMenu} onClick={cerrarMenuMovil}>
            <CalendarDays size={20} />
            <span>Mi Agenda</span>
          </NavLink>

          <NavLink to="/deberes" className={clasesMenu} onClick={cerrarMenuMovil}>
            <FileCheck2 size={20} />
            <span>Informes y Documentos</span>
          </NavLink>

          <NavLink to="/registro" className={clasesMenu} onClick={cerrarMenuMovil}>
            <Church size={20} />
            <span>Directorio de Iglesias</span>
          </NavLink>
        </nav>

        {/* Tarjeta limpia del usuario */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/70 shrink-0 space-y-2">
          <div>
            <p className="text-sm font-bold text-white truncate">{usuarioActual.nombre}</p>
            <span className="inline-block mt-1 text-[10px] bg-blue-900/60 text-blue-200 font-semibold px-2 py-0.5 rounded-full border border-blue-700/50">
              {usuarioActual.rol}
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800/80 space-y-1 text-xs">
            <p className="text-xs font-medium text-slate-300 truncate">{usuarioActual.direccion}</p>
            <div className="flex items-start gap-1.5 text-slate-400">
              <MapPin size={13} className="text-slate-500 mt-0.5 shrink-0" />
              <span className="text-[11px] leading-tight">
                {usuarioActual.lugar}
              </span>
            </div>
            <p className="text-[10px] leading-tight text-blue-300/80 pl-4">
              {usuarioActual.zona}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
