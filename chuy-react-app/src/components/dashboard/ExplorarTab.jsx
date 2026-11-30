import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../services/firebase';
import TabBar from '../layout/TabBar';
import { tiposJuegos } from '../../data/tiposJuegos';
import { matchesContenido, MATERIA_COLECCIONES, PISTA_ADULTOS } from '../../utils/materiaContent';
import { buscarPendiente } from '../../utils/continuar';
import { ALBUM } from '../../data/albumBanderas';
import { estaPegada } from '../../utils/coleccionBanderas';
import { deFacilADificil, fechaLocal } from '../../utils/temario';
import { progresoDe, cumpleAvance, AVANCES } from '../../utils/progresoContenido';
import './ExplorarTab.css';

const ascendente = (a, b) => a.id.localeCompare(b.id);
const descendente = (a, b) => b.id.localeCompare(a.id);

// Qué trae cada colección: tipo por defecto, materia implícita y orden.
const COLECCIONES = {
  aventuras: { tipo: 'aventura', orden: descendente },
  simulacros: { tipo: 'simulacro' },
  ingles: { tipo: 'word-bank', materia: 'ingles', orden: descendente },
  piano: { tipo: 'piano-prompter', materia: 'piano', orden: ascendente },
  ciencias: { tipo: 'experimento-guia', materia: 'ciencias', orden: ascendente },
  dibujo: { tipo: 'dibujo-libre', materia: 'dibujo', orden: ascendente },
  geografia: { tipo: 'explorador-mapa', materia: 'geografia', orden: ascendente },
  letras: { tipo: 'abecedario', materia: 'letras', orden: ascendente },
};

const cargarColeccion = async (nombre) => {
  const { tipo, materia, orden } = COLECCIONES[nombre];
  const snapshot = await getDocs(collection(db, nombre));
  const lista = snapshot.docs.map(doc => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      tipo: data.tipo || tipo,
      ...(materia && { materia }),
      coleccion: nombre, // Para saber la ruta correcta
    };
  });
  return orden ? lista.sort(orden) : lista;
};

const SIN_CONTENIDO = [];

const ExplorarTab = ({ profile, perfilId, materia, initialFiltro, pistaPiano = null }) => {
  const [cargadas, setCargadas] = useState({}); // { coleccion: lista }
  const [fallidas, setFallidas] = useState({}); // { coleccion: true }
  const pedidas = useRef(new Set());
  const [filtro, setFiltro] = useState(initialFiltro || 'todos');
  const [tabActivo, setTabActivo] = useState(initialFiltro ? 'boveda' : 'accesos');
  const [filtroGrado, setFiltroGrado] = useState('todos');
  const [filtroNivel, setFiltroNivel] = useState('todos');
  const [filtroAvance, setFiltroAvance] = useState('todos');
  const [busqueda, setBusqueda] = useState('');

  // Al cambiar de materia (toggle vive en el shell) resetear filtros locales,
  // igual que hacía Boveda con su onChange inline. El guard con ref evita que
  // esto se dispare en el primer render y pise un initialFiltro recién llegado.
  const prevMateriaRef = useRef(materia);
  useEffect(() => {
    if (prevMateriaRef.current !== materia) {
      setFiltro('todos');
      setFiltroNivel('todos');
      setFiltroAvance('todos');
      setBusqueda('');
      prevMateriaRef.current = materia;
    }
  }, [materia]);

  // Al cambiar de pista de piano (niños/adultos) un chip de nivel de la otra
  // pista (p. ej. PA1) ya no significa nada: se suelta.
  const prevPistaRef = useRef(pistaPiano);
  useEffect(() => {
    if (prevPistaRef.current !== pistaPiano) {
      setFiltroNivel('todos');
      prevPistaRef.current = pistaPiano;
    }
  }, [pistaPiano]);

  const tiposJuegosFiltrados = tiposJuegos.filter(t => t.materia === materia);

  // Solo se descarga lo de la materia abierta (más `simulacros`), y cada
  // colección una vez mientras la pantalla siga montada.
  const coleccionMateria = MATERIA_COLECCIONES[materia] || 'aventuras';

  useEffect(() => {
    [coleccionMateria, 'simulacros'].forEach(async (nombre) => {
      if (pedidas.current.has(nombre)) return;
      pedidas.current.add(nombre);
      try {
        const lista = await cargarColeccion(nombre);
        setCargadas(prev => ({ ...prev, [nombre]: lista }));
        setFallidas(prev => ({ ...prev, [nombre]: false }));
      } catch (err) {
        console.error('Error cargando la bóveda:', err);
        pedidas.current.delete(nombre); // se reintenta al volver a la materia
        setFallidas(prev => ({ ...prev, [nombre]: true }));
      }
    });
  }, [coleccionMateria]);

  const aventuras = cargadas[coleccionMateria] || SIN_CONTENIDO;
  const simulacros = cargadas.simulacros || SIN_CONTENIDO;
  const loading = !cargadas[coleccionMateria] || !cargadas.simulacros;
  const error = (fallidas[coleccionMateria] || fallidas.simulacros)
    ? 'No se pudo cargar el contenido de la bóveda.'
    : null;

  // Fecha legible; null si no hay (no se muestra nada).
  const formatearFecha = (fecha) => {
    if (!fecha) return null;

    const dia = new Date(fecha).setHours(0, 0, 0, 0);
    const dias = Math.round((new Date().setHours(0, 0, 0, 0) - dia) / (1000*60*60*24));
    if (dias === 0) return 'Hoy';
    if (dias === 1) return 'Ayer';
    if (dias > 1 && dias < 7) return `Hace ${dias} días`;

    return new Date(fecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const gradosDisponibles = React.useMemo(() => {
    const grados = new Set();
    simulacros.forEach(s => {
      if (s.grado !== undefined && s.grado !== null) {
        grados.add(s.grado);
      }
    });
    return Array.from(grados).sort((a, b) => a - b);
  }, [simulacros]);

  // Filtrar por materia —y en piano, por pista niños/adultos— (regla en
  // utils/materiaContent). Todo lo de abajo (conteos, chips de nivel, listas y
  // la franja "Continuar") pasa por aquí, así que respeta la pista solo.
  const filterMateria = (item) => matchesContenido(item, materia, pistaPiano);

  const nivelesDisponibles = React.useMemo(() => {
    const niveles = new Set();
    const tipoSel = tiposJuegos.find(t => t.id === filtro);
    aventuras.filter(filterMateria).forEach(a => {
      // Si hay un tipo seleccionado (ej. identifica-nota), cuenta solo los niveles
      // de ESE tipo, para que los chips coincidan con las tarjetas mostradas.
      if (tipoSel) {
        const tipoObjetivo = tipoSel.tipo === 'aventura' ? 'aventura' : tipoSel.tipo;
        if (a.tipo !== tipoObjetivo) return;
      }
      if (a.nivel) niveles.add(a.nivel);
    });
    return Array.from(niveles).sort();
  }, [aventuras, materia, filtro, pistaPiano]);

  // Grupos de nivel (A0, A1, P1, etc.)
  const gruposNivel = React.useMemo(() => {
    const grupos = new Set();
    nivelesDisponibles.forEach(n => {
      const grupo = n.replace(/-T?\d+$/, ''); // A1-09 → A1 ; P1-T04 → P1
      grupos.add(grupo);
    });
    return Array.from(grupos).sort();
  }, [nivelesDisponibles]);

  // Temas disponibles agrupados
  const temasAgrupados = React.useMemo(() => {
    const temas = {};
    aventuras.filter(filterMateria).forEach(a => {
      const tema = a.tema || a.nivel || 'sin-tema';
      const nivel = a.nivel || '';
      const key = `${nivel}_${tema}`;
      if (!temas[key]) {
        temas[key] = {
          tema: tema,
          nivel: nivel,
          label: a.titulo?.replace(/^(Word Bank|Fill the Gap|Image Picker|Tap the Pairs|Word Scramble|Listen and Type|Verb Conjugator|True or False|Sentence Transform|Mini Story|Expedición):?\s*/i, '').split(':')[0] || tema,
          items: [],
        };
      }
      temas[key].items.push(a);
    });
    // Agrupar por tema (no por key), merge items del mismo tema
    const merged = {};
    Object.values(temas).forEach(t => {
      const temaKey = `${t.nivel}_${t.tema}`;
      if (!merged[temaKey]) {
        merged[temaKey] = { ...t };
      } else {
        merged[temaKey].items.push(...t.items);
      }
    });
    return Object.values(merged)
      .filter(t => t.items.length > 0)
      .sort((a, b) => a.nivel.localeCompare(b.nivel));
  }, [aventuras, materia, pistaPiano]);

  // Filtrar por nivel (soporta grupo como "A0" o específico como "A1-09")
  const matchNivel = (item) => {
    if (filtroNivel === 'todos') return true;
    if (!item.nivel) return false;
    // Si el filtro es un grupo (ej "A0"), match cualquier nivel que empiece con "A0"
    if (!filtroNivel.includes('-')) return item.nivel.startsWith(filtroNivel);
    return item.nivel === filtroNivel;
  };

  // Filtrar por búsqueda
  const matchBusqueda = (item) => {
    if (!busqueda.trim()) return true;
    const q = busqueda.toLowerCase();
    return (item.titulo || '').toLowerCase().includes(q) ||
           (item.tema || '').toLowerCase().includes(q) ||
           (item.nivel || '').toLowerCase().includes(q) ||
           (item.descripcion || '').toLowerCase().includes(q);
  };

  // Filtrar contenido
  const contenidoMostrar = () => {
    let items = [];

    // Dentro de un tipo de juego, matemáticas va en orden de temario (lo fácil
    // arriba). «Todo» deja lo más nuevo arriba.
    const enTemario = (lista) => (coleccionMateria === 'aventuras' ? lista.sort(deFacilADificil) : lista);

    const tipoEspecifico = tiposJuegos.find(t => t.id === filtro);
    if (tipoEspecifico) {
      if (tipoEspecifico.tipo === 'aventura') {
        items = enTemario(aventuras
          .filter(filterMateria)
          .filter(a => a.tipo === 'aventura'));
      } else {
        // filterMateria already restricts by current materia,
        // so generic types like 'true-or-false' won't mix english/piano
        const enAventuras = aventuras
          .filter(filterMateria)
          .filter(a => a.tipo === tipoEspecifico.tipo);
        const enSimulacros = simulacros
          .filter(filterMateria)
          .filter(s => s.tipo === tipoEspecifico.tipo)
          .filter(s => filtroGrado === 'todos' ? true : String(s.grado) === String(filtroGrado));
        items = [...enTemario(enAventuras), ...enSimulacros];
      }
    } else if (filtro === 'todos') {
      items = [
        ...aventuras.filter(filterMateria),
        ...simulacros.filter(filterMateria).filter(s => filtroGrado === 'todos' ? true : String(s.grado) === String(filtroGrado))
      ];
    }

    return items.filter(matchNivel).filter(matchBusqueda);
  };

  // Con los demás filtros puestos; el de avance va al final para poder contar cada botón
  const sinAvance = contenidoMostrar();
  const mostrados = sinAvance.filter(item => cumpleAvance(item, profile, filtroAvance));

  // Contar contenido disponible
  const contarPorTipo = (tipoId) => {
    const tipoData = tiposJuegos.find(t => t.id === tipoId);
    if (!tipoData) return 0;

    // Aventuras genéricas (sin tipo específico)
    if (tipoData.tipo === 'aventura') {
      return aventuras.filter(filterMateria).filter(a => a.tipo === 'aventura').length;
    }

    // Buscar en ambas colecciones por tipo específico
    const enAventuras = aventuras.filter(filterMateria).filter(a => a.tipo === tipoData.tipo).length;
    const enSimulacros = simulacros.filter(filterMateria).filter(s => s.tipo === tipoData.tipo).length;
    return enAventuras + enSimulacros;
  };

  // Franja "Continuar": solo existe si hay algo a medias en lo que se está viendo.
  const pendiente = buscarPendiente(
    [...aventuras, ...simulacros].filter(filterMateria), profile, perfilId,
  );

  return (
    <div className="boveda-container">
      <TabBar
        tabs={[
          { id: 'accesos', label: '⚡ Accesos Rápidos' },
          { id: 'boveda', label: '📚 Mi Bóveda' },
        ]}
        active={tabActivo}
        onChange={setTabActivo}
      />

      {error ? (
        <div className="error-container">
          <p>❌ {error}</p>
        </div>
      ) : loading ? (
        <div className="loading-container">
          <div className="spinner"></div>
          <p className="loading-text">Abriendo el centro de exploración...</p>
        </div>
      ) : (
        <>
          {/* SECCIÓN 1: ACCESOS RÁPIDOS */}
          {tabActivo === 'accesos' && (
            <section className="accesos-rapidos-section">
              {pendiente && (
                <Link to={pendiente.ruta} className="franja-continuar">
                  <div className="franja-icono">▶️</div>
                  <div className="franja-texto">
                    <div className="franja-etiqueta">Continuar</div>
                    <div className="franja-titulo">{pendiente.item.titulo}</div>
                    <div className="franja-estado">{pendiente.estado}</div>
                  </div>
                  <div className="franja-boton">Seguir</div>
                </Link>
              )}
              <div className="tipos-juegos-grid">
                {/* Ciencias: el planificador del telescopio (herramienta, no aventura) */}
                {materia === 'ciencias' && (
                  <Link to="/observatorio" className="tipo-juego-card tarjeta-herramienta">
                    <div className="tipo-emoji">🌙</div>
                    <div className="tipo-nombre">¿Qué vemos hoy?</div>
                    <div className="tipo-nota">El cielo de esta noche</div>
                  </Link>
                )}
                {tiposJuegosFiltrados
                  // En la pista de adultos, un tipo sin contenido no está "bloqueado":
                  // es de la pista de niños (compositores, teoría). No se muestra.
                  .filter(tipo => !(materia === 'piano' && pistaPiano === PISTA_ADULTOS && contarPorTipo(tipo.id) === 0))
                  .map(tipo => {
                  const count = contarPorTipo(tipo.id);
                  return (
                    <button
                      key={tipo.id}
                      className={`tipo-juego-card ${count === 0 ? 'sin-contenido' : ''}`}
                      disabled={count === 0}
                      title={count === 0 ? 'No hay contenido disponible' : tipo.descripcion}
                      onClick={() => {
                        if (count > 0) {
                          setTabActivo('boveda');
                          // Establecer filtro al tipo específico (secuencia, operaciones, etc.)
                          setFiltro(tipo.id);
                        }
                      }}
                    >
                      <div className="tipo-emoji">{tipo.emoji}</div>
                      <div className="tipo-nombre">{tipo.nombre}</div>
                      {count > 0 && <div className="tipo-count">{count}</div>}
                      {count === 0 && <div className="tipo-bloqueado">🔒</div>}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* SECCIÓN 2: MI BÓVEDA (Histórico) */}
          {tabActivo === 'boveda' && (
            <section className="mi-boveda-section">
              {/* Filter bar: tipo + nivel + búsqueda */}
              <div className="boveda-filter-bar">
                <div className="boveda-filter-row">
                  {filtro !== 'todos' ? (
                    <span className="boveda-filter-chip active">
                      {(() => {
                        const tipoData = tiposJuegos.find(t => t.id === filtro);
                        return tipoData ? `${tipoData.emoji} ${tipoData.nombre}` : filtro;
                      })()}
                      <button className="boveda-filter-clear" onClick={() => setFiltro('todos')}>✕</button>
                    </span>
                  ) : (
                    <span className="boveda-filter-chip all">
                      📚 Todo
                    </span>
                  )}
                  <span className="boveda-filter-count">
                    {mostrados.length} {mostrados.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {/* Banderas: álbum coleccionable y taller (páginas propias) */}
                {filtro === 'geografia-banderas' && (
                  <div className="banderas-atajos">
                    <Link to="/banderas/album" className="banderas-atajo">
                      📒 Mi álbum ({ALBUM.filter(b => estaPegada(profile?.banderasColeccion?.[b.clave])).length}/{ALBUM.length})
                    </Link>
                    <Link to="/banderas/taller" className="banderas-atajo">🎨 Diseña tu bandera</Link>
                  </div>
                )}

                {/* Level filter chips */}
                {(materia === 'ingles' || materia === 'piano' || materia === 'ciencias' || materia === 'dibujo' || materia === 'geografia' || materia === 'letras') && nivelesDisponibles.length > 1 && (
                  <div className="boveda-nivel-chips">
                    <button
                      className={`nivel-chip ${filtroNivel === 'todos' ? 'active' : ''}`}
                      onClick={() => setFiltroNivel('todos')}
                    >
                      Todos
                    </button>
                    {gruposNivel.map(grupo => (
                      <button
                        key={grupo}
                        className={`nivel-chip nivel-grupo ${filtroNivel === grupo ? 'active' : ''}`}
                        onClick={() => setFiltroNivel(filtroNivel === grupo ? 'todos' : grupo)}
                      >
                        {grupo}
                      </button>
                    ))}
                    {/* Specific levels when a group is selected */}
                    {filtroNivel !== 'todos' && !filtroNivel.includes('-') && (
                      nivelesDisponibles
                        .filter(n => n.startsWith(filtroNivel))
                        .map(nivel => (
                          <button
                            key={nivel}
                            className={`nivel-chip nivel-especifico ${filtroNivel === nivel ? 'active' : ''}`}
                            onClick={() => setFiltroNivel(filtroNivel === nivel ? filtroNivel.replace(/-T?\d+$/, '') : nivel)}
                          >
                            {nivel}
                          </button>
                        ))
                    )}
                  </div>
                )}

                {/* Avance: pendientes / completados */}
                <div className="boveda-nivel-chips">
                  {AVANCES.map(({ id, etiqueta }) => (
                    <button
                      key={id}
                      className={`nivel-chip ${filtroAvance === id ? 'active' : ''}`}
                      onClick={() => setFiltroAvance(id)}
                    >
                      {etiqueta} ({sinAvance.filter(item => cumpleAvance(item, profile, id)).length})
                    </button>
                  ))}
                </div>

                {/* Search */}
                <div className="boveda-search">
                  <input
                    type="text"
                    placeholder="Buscar por tema, nivel o título..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="boveda-search-input"
                  />
                  {busqueda && (
                    <button className="boveda-search-clear" onClick={() => setBusqueda('')}>✕</button>
                  )}
                </div>
              </div>

              {/* Contenido */}
              <div className="contenido-grid">
                {mostrados.length === 0 ? (
                  <div className="vacio-mensaje">
                    <p>
                      {sinAvance.length === 0 && '📭 No se encontró contenido en esta sección.'}
                      {sinAvance.length > 0 && (filtroAvance === 'pendientes'
                        ? '🎉 ¡Ya terminaste todo lo de aquí!'
                        : '🌱 Aquí todavía no has completado nada.')}
                    </p>
                    {filtro !== 'todos' && (
                      <button className="btn-recomendacion" onClick={() => setFiltro('todos')}>
                        ✨ Ver todo el contenido disponible
                      </button>
                    )}
                  </div>
                ) : (
                  mostrados.map((item, index) => {
                    const progreso = progresoDe(item, profile);
                    const publicado = fechaLocal(item.publicado);

                    // Determinar la ruta basándose en la colección de origen
                    const esAventura = item.coleccion === 'aventuras' || item.coleccion === 'ingles' || item.coleccion === 'piano' || item.coleccion === 'ciencias' || item.coleccion === 'dibujo' || item.coleccion === 'geografia' || item.coleccion === 'letras';
                    const rutaBase = esAventura ? `/aventura/${item.id}` : `/simulacro/${item.id}`;
                    // Si viene de un tipo de juego específico (no "todos"), lo llevamos en la URL
                    // para que el botón "Volver" adentro del juego regrese exactamente aquí.
                    const ruta = filtro !== 'todos' ? `${rutaBase}?from=${encodeURIComponent(filtro)}` : rutaBase;

                    // Obtener nombre del tipo para mostrar (considera materia para evitar colisiones)
                    const itemMateria = item.materia || 'matematicas';
                    const tipoData = tiposJuegos.find(t => t.tipo === item.tipo && t.materia === itemMateria)
                      || tiposJuegos.find(t => t.tipo === item.tipo);
                    const nombreTipo = tipoData ? tipoData.nombre : (esAventura ? 'Aventura' : 'Simulacro');
                    const emojiTipo = tipoData ? tipoData.emoji : (esAventura ? '🗺️' : '🎓');

                    return (
                      <Link
                        to={ruta}
                        key={`${item.id}-${index}`}
                        className={`tarjeta-contenido tipo-${item.tipo} ${progreso?.completado ? 'completada' : ''}`}
                      >
                        <div className="tarjeta-icono">
                          {emojiTipo}
                        </div>
                        <div className="tarjeta-info">
                          <span className="tarjeta-tipo">
                            {nombreTipo}
                          </span>
                          <h3 className="tarjeta-titulo">{item.titulo}</h3>
                          {item.descripcion && <p className="tarjeta-desc">{item.descripcion}</p>}

                          {/* Badges de clasificación */}
                          <div className="tarjeta-badges-clasificacion">
                            {item.tipo === 'simulacro' && item.grado !== undefined && (
                              <span className="badge-info">🎓 {item.grado}°</span>
                            )}
                            {item.tipo !== 'simulacro' && item.nivel && (
                              <span className="badge-info">⭐ {item.nivel}</span>
                            )}
                          </div>

                          {/* Progreso Visual */}
                          {progreso?.mejor && (
                            <div className="tarjeta-progreso">
                              <span className={`badge-status ${progreso.completado ? 'bien' : ''}`}>
                                {progreso.completado ? '✅ Completado' : '🔄 En progreso'}
                              </span>
                              <span className="score-badge">{progreso.mejor.porcentaje}%</span>
                            </div>
                          )}

                          {progreso && !progreso.mejor && (
                            <div className="tarjeta-progreso">
                              <span className={`badge-status ${progreso.completado ? 'bien' : ''}`}>
                                {/* Piano: el avance lo marca el alumno (ver PianoPrompter). */}
                                {progreso.completado
                                  ? (item.tipo === 'piano-prompter' ? '✅ Dominada' : '✅ Completado')
                                  : progreso.status === 'casi'
                                    ? '🟡 Casi la tengo'
                                    : (item.tipo === 'piano-prompter' ? '🔄 Practicando' : '🔄 Iniciado')}
                              </span>
                              {progreso.vecesCompletado ? (
                                <span className="score-badge">{progreso.vecesCompletado}x</span>
                              ) : null}
                            </div>
                          )}
                          {progreso?.ultimaVez && (
                            <span className="tarjeta-fecha">Última vez: {formatearFecha(progreso.ultimaVez).toLowerCase()}</span>
                          )}
                          {publicado && (
                            <span className="tarjeta-fecha">Publicado: {formatearFecha(publicado).toLowerCase()}</span>
                          )}
                        </div>
                        <div className="tarjeta-accion">
                          <span className="btn-abrir">Abrir →</span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default ExplorarTab;
