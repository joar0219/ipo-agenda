/** Autorización de agenda compartida entre el panel y el calendario. */

export function esEventoGlobal(evento) {
  return evento?.tipo_alcance === 'Nacional_IPO' || evento?.tipo_alcance === 'Zonal';
}

/**
 * Misma regla que aplica el servidor antes de borrar. La UI solo oculta el botón;
 * la autorización real se vuelve a validar en DELETE /api/agenda/:id.
 */
export function puedeEliminarEvento(evento, perfil, user) {
  if (perfil?.esDominioGlobal) return true;
  if (esEventoGlobal(evento)) return false;
  if (evento?.usuario_id) return evento.usuario_id === user?.id;
  if (!evento?.sede_id || !perfil?.sede_id) return true;
  return evento.sede_id === perfil.sede_id;
}
