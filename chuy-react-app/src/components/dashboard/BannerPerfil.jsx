import React, { useState } from 'react';
import { rachaVigente } from '../../utils/racha';

// Formatear fecha relativa
const formatearFechaRelativa = (fechaSeconds) => {
  if (!fechaSeconds) return '';
  const fecha = new Date(fechaSeconds * 1000);
  const hoy = new Date();
  const diferenciaDias = Math.floor((hoy - fecha) / (1000 * 60 * 60 * 24));

  if (diferenciaDias === 0) return 'Hoy';
  if (diferenciaDias === 1) return 'Ayer';
  if (diferenciaDias < 7) return `Hace ${diferenciaDias} días`;
  return fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
};

// Obtener medalla según posición
const obtenerMedalla = (index) => {
  if (index === 0) return '🥇';
  if (index === 1) return '🥈';
  return '🥉';
};

// Banner delgado del inicio: quién juega, su racha y sus trofeos.
// Usa <div> y no h1/p/span para que los temas oscuros no le cambien el color.
const BannerPerfil = ({ profile }) => {
  const [verTrofeos, setVerTrofeos] = useState(false);
  const racha = rachaVigente(profile);

  // Trofeo = simulacro al 100%, el más reciente primero
  const trofeos = (profile.simulacros || [])
    .filter(sim => sim.porcentaje === 100)
    .sort((a, b) => b.fecha?.seconds - a.fecha?.seconds);

  return (
    <>
      <div className="boveda-header-personalizado">
        <div className="boveda-avatar">{profile.avatar || '😁'}</div>
        <div className="banner-nombre">{profile.nombre}</div>
        <div className="banner-chip" title="Días de aventura seguidos">
          🔥 {racha} {racha === 1 ? 'día' : 'días'}
        </div>
        <button
          type="button"
          className="banner-chip banner-chip-btn"
          onClick={() => setVerTrofeos(true)}
          title="Mis trofeos"
          aria-label={`Ver mis trofeos (${trofeos.length})`}
        >
          🏆 {trofeos.length}
        </button>
      </div>

      {verTrofeos && (
        <div className="modal-overlay" onClick={() => setVerTrofeos(false)}>
          <div className="modal-trofeos" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>🏆 Mis Trofeos ({trofeos.length})</h2>
              <button type="button" className="modal-cerrar" onClick={() => setVerTrofeos(false)}>
                ✕
              </button>
            </div>
            {trofeos.length === 0 ? (
              <div className="sin-trofeos">
                <div className="sin-trofeos-icono">🏆</div>
                <p>¡Aún no tienes trofeos!</p>
                <p className="sin-trofeos-subtitulo">Completa un simulacro al 100% para ganar tu primer trofeo</p>
              </div>
            ) : (
              <div className="modal-trofeos-grid">
                {trofeos.map((trofeo, index) => (
                  <div key={index} className="trofeo-card-modal">
                    <div className="trofeo-medalla-modal">{obtenerMedalla(index)}</div>
                    <div className="trofeo-badge-modal">100%</div>
                    <h4 className="trofeo-titulo-modal">{trofeo.titulo}</h4>
                    <p className="trofeo-fecha-modal">{formatearFechaRelativa(trofeo.fecha?.seconds)}</p>
                    <div className="trofeo-estrellas-modal">⭐⭐⭐⭐⭐</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default BannerPerfil;
