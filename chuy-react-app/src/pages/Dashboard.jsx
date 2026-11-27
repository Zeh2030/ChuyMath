import React, { useState, useEffect } from 'react';
import { useSearchParams, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { useProfile } from '../hooks/useProfile.jsx';
import PageWrapper from '../components/layout/PageWrapper';
import Header from '../components/layout/Header';
import MateriaToggle from '../components/layout/MateriaToggle';
import BannerPerfil from '../components/dashboard/BannerPerfil';
// Estos dos traen estilos globales (botones, inputs, tamaños táctiles, .widget)
// que usa toda la app, no solo el inicio.
import './Dashboard.css';
import './Dashboard.enhanced.css';
import ExplorarTab from '../components/dashboard/ExplorarTab';
import {
  pistaInicialPiano, PISTA_NINOS, PISTA_ADULTOS, leerMateria, guardarMateria,
} from '../utils/materiaContent';
import './Dashboard.shell.css';

// Detecta la materia a partir de un filtro de tipo de juego (ej. "identifica-nota" → piano),
// para sembrar el toggle de materia cuando se llega con un ?filtro= en la URL.
const detectMateria = (f) => {
  if (!f || f === 'todos') return 'matematicas';
  // Subject-specific ids (piano-*, geografia-*) take priority over generic types
  if (f.startsWith('piano-') || f === 'identifica-nota') return 'piano';
  if (f.startsWith('geografia-') || f === 'explorador-mapa') return 'geografia';
  if (f.startsWith('ciencias-') || f === 'sistema-solar') return 'ciencias';
  if (f.startsWith('letras-') || f === 'abecedario' || f === 'letra-quiz' || f === 'silabas'
      || f === 'rimas' || f === 'arma-la-palabra') return 'letras';
  const englishTypes = ['word-bank', 'verb-conjugator', 'true-or-false', 'fill-the-gap',
    'tap-the-pairs', 'sentence-transform', 'image-picker', 'word-scramble',
    'listen-and-type', 'expediciones-en', 'mini-story'];
  const pianoTypes = ['piano-prompter', 'identifica-nota'];
  const cienciasTypes = ['experimento-guia', 'sistema-solar', 'observatorio'];
  const dibujoTypes = ['colorear', 'dibujo-guiado', 'dibujo-libre', 'mezclador-colores'];
  const geografiaTypes = ['explorador-mapa'];
  if (englishTypes.includes(f)) return 'ingles';
  if (pianoTypes.includes(f)) return 'piano';
  if (cienciasTypes.includes(f)) return 'ciencias';
  if (dibujoTypes.includes(f)) return 'dibujo';
  if (geografiaTypes.includes(f)) return 'geografia';
  return 'matematicas';
};

const Dashboard = () => {
  const { currentUser, logout, activeProfileId, activeProfile } = useAuth();
  const { profile, loading: profileLoading } = useProfile(activeProfileId);
  const [searchParams, setSearchParams] = useSearchParams();

  const filtroParam = searchParams.get('filtro');

  // Un ?filtro= en la URL manda; sin él se abre la última materia de este perfil.
  const [materia, setMateria] = useState(
    () => (filtroParam ? detectMateria(filtroParam) : leerMateria(activeProfileId)),
  );
  useEffect(() => {
    guardarMateria(activeProfileId, materia);
  }, [activeProfileId, materia]);
  // Piano tiene dos pistas (niños / adultos). Abre con la del perfil (`esAdulto`);
  // el selector la cambia para esta visita. Nada se bloquea: es solo qué se ve.
  const [pistaElegida, setPistaElegida] = useState(null);
  const pistaPiano = pistaElegida || pistaInicialPiano(profile);

  // Los perfiles de niño pequeño arrancan directo en Modo Peques.
  if (activeProfile?.esPeque) {
    return <Navigate to="/peques" replace />;
  }

  if (profileLoading) {
    return (
      <PageWrapper>
        <div style={{ textAlign: 'center', padding: '40px', fontSize: '1.5rem' }}>
          Cargando tu perfil...
        </div>
      </PageWrapper>
    );
  }

  // Si no hay perfil (no estaba en whitelist), mostrar acceso denegado
  if (!profile && !profileLoading) {
    return (
      <PageWrapper>
        <Header />
        <div style={{
          textAlign: 'center',
          padding: '40px',
          maxWidth: '600px',
          margin: '0 auto',
          background: 'white',
          borderRadius: '20px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.1)'
        }}>
          <h1 style={{ fontSize: '3rem', marginBottom: '20px' }}>🔒</h1>
          <h2 style={{ color: '#e74c3c', marginBottom: '15px' }}>Acceso Restringido</h2>
          <p style={{ fontSize: '1.1rem', color: '#7f8c8d', marginBottom: '20px' }}>
            Tu cuenta <strong>{currentUser?.email}</strong> no tiene un perfil activo.
          </p>
          <div style={{ background: '#f8f9fa', padding: '20px', borderRadius: '10px', marginBottom: '25px' }}>
            <p style={{ margin: 0 }}>
              Para jugar, pide a <strong>jesuscarrillog@gmail.com</strong> que te registre en la lista de acceso.
            </p>
          </div>
          <button
            className="boton-secundario"
            style={{ margin: '0 auto', justifyContent: 'center' }}
            onClick={() => logout()}
          >
            Cerrar Sesión
          </button>
        </div>
      </PageWrapper>
    );
  }

  const cambiarMateria = (nueva) => {
    setMateria(nueva);
    // El ?filtro= es de la materia anterior: si se queda en la URL, al volver de
    // un juego se regresaría a ella.
    if (filtroParam) setSearchParams({}, { replace: true });
  };

  return (
    <PageWrapper>
      <Header title={profile?.nombre ? `Centro de Mando de ${profile.nombre}` : 'Centro de Mando'} subtitle={`¡Bienvenido de nuevo, ${profile?.nombre || 'súper explorador'}!`} />

      {profile && <BannerPerfil profile={profile} />}

      <MateriaToggle materia={materia} onChange={cambiarMateria} />

      {materia === 'piano' && (
        <div className="pista-piano" role="group" aria-label="Contenido de piano">
          {[[PISTA_NINOS, '🧒 Niños'], [PISTA_ADULTOS, '🎼 Adultos']].map(([id, etiqueta]) => (
            <button
              key={id}
              type="button"
              className={`pista-piano-btn ${pistaPiano === id ? 'active' : ''}`}
              aria-pressed={pistaPiano === id}
              onClick={() => setPistaElegida(id)}
            >
              {etiqueta}
            </button>
          ))}
        </div>
      )}

      <ExplorarTab
        profile={profile}
        perfilId={activeProfileId}
        materia={materia}
        initialFiltro={filtroParam}
        pistaPiano={materia === 'piano' ? pistaPiano : null}
      />
    </PageWrapper>
  );
};

export default Dashboard;
