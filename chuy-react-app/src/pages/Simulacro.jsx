import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayUnion, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import PageWrapper from '../components/layout/PageWrapper';
import Header from '../components/layout/Header';
import MisionRenderer from '../components/aventura/MisionRenderer';
import LienzoDibujo from '../components/aventura/tipos/LienzoDibujo';
import { esRespuestaCorrecta } from '../utils/calificar';
import { leerBorrador, guardarBorrador, borrarBorrador, leerInicio, guardarInicio } from '../utils/borradorSimulacro';
import Cronometro from '../components/simulacro/Cronometro';
import { formatoDuracion } from '../utils/tiempo';
import './Simulacro.css';

const Simulacro = () => {
  const { id } = useParams(); // Obtener el ID del simulacro
  const { activeProfileId } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Tipo de juego específico (ej. "simulacros") desde el que se llegó vía Mi Bóveda,
  // para que "Volver" regrese exactamente ahí en vez de a Explorar sin filtrar.
  const from = searchParams.get('from');
  const [simulacro, setSimulacro] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [respuestas, setRespuestas] = useState({}); // { problemaId: respuesta }
  const [calificado, setCalificado] = useState(false);
  const [puntaje, setPuntaje] = useState(0);
  const [canvasAbiertos, setCanvasAbiertos] = useState({}); // { problemaId: boolean }
  // Simulacros con `tiempo_minutos`: hora de inicio y segundos usados al calificar
  const [inicio, setInicio] = useState(null);
  const [segundosUsados, setSegundosUsados] = useState(null);

  // Cargar el simulacro desde Firestore - SIMPLIFICADO: solo 'simulacros'
  useEffect(() => {
    const cargarSimulacro = async () => {
      try {
        setLoading(true);
        setError(null);
        // Si solo cambia el :id, el componente no se desmonta: no heredar la calificación anterior
        setCalificado(false);
        setPuntaje(0);

        const simulacroRef = doc(db, 'simulacros', id);
        const simulacroSnap = await getDoc(simulacroRef);

        if (simulacroSnap.exists()) {
          const data = { 
            id: simulacroSnap.id, 
            ...simulacroSnap.data() 
          };
          setSimulacro(data);
          
          // Inicializar respuestas vacías (usar problemas o misiones) y recuperar
          // las que quedaron guardadas si la página se recargó a medio examen
          const respuestasIniciales = {};
          const items = data.problemas || data.misiones || [];
          const guardadas = leerBorrador(activeProfileId, id) || {};
          items.forEach(item => {
            respuestasIniciales[item.id] = guardadas[item.id] ?? null;
          });
          setRespuestas(respuestasIniciales);

          // Cronómetro: sigue donde iba si hay examen a medias; si no, empieza ahora
          if (data.tiempo_minutos) {
            const aMedias = Object.values(guardadas).some(r => r !== null && r !== '');
            const empezo = (aMedias && leerInicio(activeProfileId, id)) || Date.now();
            guardarInicio(activeProfileId, id, empezo);
            setInicio(empezo);
          } else {
            setInicio(null);
          }
          setSegundosUsados(null);
        } else {
          setError(`No se encontró el simulacro con ID ${id}`);
        }
      } catch (err) {
        console.error('Error al cargar simulacro:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      cargarSimulacro();
    }
  }, [id, activeProfileId]);

  // Borrador de respuestas mientras no se califica. Solo cuando `respuestas` ya es de
  // este simulacro: al cambiar de :id hay un render con las del anterior, y los ids de
  // problema («p1»...) se repiten entre simulacros.
  useEffect(() => {
    if (simulacro?.id !== id || calificado) return;
    if (!Object.values(respuestas).some(r => r !== null)) return;
    guardarBorrador(activeProfileId, id, respuestas);
  }, [respuestas, calificado, activeProfileId, simulacro, id]);

  // Guardar la respuesta de un problema
  const handleRespuesta = (problemaId, respuesta) => {
    if (calificado) return; // No permitir cambios después de calificar
    
    setRespuestas(prev => ({
      ...prev,
      [problemaId]: respuesta
    }));
  };

  // Toggle para abrir/cerrar el lienzo de borrador
  const toggleCanvas = (problemaId) => {
    setCanvasAbiertos(prev => ({
      ...prev,
      [problemaId]: !prev[problemaId]
    }));
  };

  // Función auxiliar para calcular la racha
  const calcularRacha = (ultimaVisita, rachaActual) => {
    if (!ultimaVisita) {
      // Primera visita
      return 1;
    }

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    // Convertir Timestamp de Firestore a Date
    const ultimaVisitaDate = ultimaVisita.toDate ? ultimaVisita.toDate() : new Date(ultimaVisita);
    ultimaVisitaDate.setHours(0, 0, 0, 0);

    const diferenciaDias = Math.floor((hoy - ultimaVisitaDate) / (1000 * 60 * 60 * 24));

    if (diferenciaDias === 1) {
      // Visitó ayer, incrementar racha
      return rachaActual + 1;
    } else if (diferenciaDias === 0) {
      // Visitó hoy, mantener racha
      return rachaActual;
    } else {
      // No visitó ayer, reiniciar racha
      return 1;
    }
  };

  // Calificar el examen
  const calificarExamen = async () => {
    let aciertos = 0;
    const items = simulacro.problemas || simulacro.misiones || [];
    
    items.forEach(item => {
      if (esRespuestaCorrecta(item, respuestas[item.id])) {
        aciertos++;
      }
    });
    
    const segundos = inicio ? Math.round((Date.now() - inicio) / 1000) : null;
    setSegundosUsados(segundos);
    setPuntaje(aciertos);
    setCalificado(true);
    borrarBorrador(activeProfileId, id);

    // Guardar resultado en Firestore
    if (activeProfileId) {
      try {
        const porcentaje = Math.round((aciertos / items.length) * 100);
        const userRef = doc(db, 'profiles', activeProfileId);
        
        // Obtener el perfil actual para calcular la racha
        const profileSnap = await getDoc(userRef);
        const profileData = profileSnap.data();
        const rachaActual = profileData?.racha || 0;
        const ultimaVisita = profileData?.ultimaVisita;

        const nuevaRacha = calcularRacha(ultimaVisita, rachaActual);
        
        const nuevoResultado = {
          simulacroId: id,
          titulo: simulacro.titulo,
          aciertos: aciertos,
          total: items.length,
          porcentaje: porcentaje,
          fecha: Timestamp.now(),
          // Firestore no acepta undefined: solo si el simulacro los define
          ...(simulacro.puntos_por_acierto ? { puntos: aciertos * simulacro.puntos_por_acierto } : {}),
          ...(segundos !== null ? { segundos } : {}),
        };

        await updateDoc(userRef, {
          simulacros: arrayUnion(nuevoResultado),
          racha: nuevaRacha,
          ultimaVisita: Timestamp.now()
        });
        console.log(`Resultado guardado con éxito. Nueva racha: ${nuevaRacha}`);
      } catch (error) {
        console.error('Error al guardar el resultado:', error);
      }
    }

    // Hacer scroll hacia arriba para ver los resultados
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Reiniciar el simulacro
  const reiniciarSimulacro = () => {
    const respuestasIniciales = {};
    const itemsParaReiniciar = simulacro.problemas || simulacro.misiones || [];
    itemsParaReiniciar.forEach(problema => {
      respuestasIniciales[problema.id] = null;
    });
    setRespuestas(respuestasIniciales);
    setCalificado(false);
    setPuntaje(0);
    borrarBorrador(activeProfileId, id);
    setSegundosUsados(null);
    if (simulacro.tiempo_minutos) {
      const ahora = Date.now();
      guardarInicio(activeProfileId, id, ahora);
      setInicio(ahora);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Volver: si se llegó desde un tipo de juego específico en Mi Bóveda (?from=),
  // regresa exactamente ahí. Si no, usa el historial del navegador, y como
  // último recurso va al Dashboard.
  const volverAlDashboard = () => {
    if (from) {
      navigate(`/dashboard?filtro=${encodeURIComponent(from)}`);
    } else if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  if (loading) {
    return (
      <PageWrapper>
        <div style={{ textAlign: 'center', padding: '40px', fontSize: '1.5rem' }}>
          Cargando simulacro...
        </div>
      </PageWrapper>
    );
  }

  if (error || !simulacro) {
    return (
      <PageWrapper>
        <Header />
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <h2 style={{ color: '#e74c3c', marginBottom: '20px' }}>❌ Error</h2>
          <p style={{ color: '#7f8c8d', marginBottom: '30px' }}>{error || 'No se pudo cargar el simulacro'}</p>
          <button onClick={volverAlDashboard} className="boton-principal">
            Volver al Dashboard
          </button>
        </div>
      </PageWrapper>
    );
  }

  const items = simulacro.problemas || simulacro.misiones || [];
  const totalProblemas = items.length;
  const porcentaje = calificado ? Math.round((puntaje / totalProblemas) * 100) : 0;

  const isExpedicion = simulacro.tipo === 'expedicion' || simulacro.tema === 'ancestral';
  const temaClass = isExpedicion ? `tema-${simulacro.tema || 'expedicion'}` : '';

  return (
    <PageWrapper>
      <Header />
      
      <div className={`simulacro-container ${temaClass}`}>
        {/* Encabezado del Simulacro */}
        <div className="simulacro-header">
          <h1 className="simulacro-titulo">{isExpedicion ? '🗺️' : '📝'} {simulacro.titulo}</h1>
          {simulacro.descripcion && (
            <p className="simulacro-descripcion">{simulacro.descripcion}</p>
          )}
          {!isExpedicion && (
            <button
              className="boton-imprimir"
              onClick={() => navigate(`/simulacro/${id}/imprimir`)}
            >
              🖨️ Imprimir en papel
            </button>
          )}
          {!isExpedicion && !calificado && simulacro.tiempo_minutos && inicio && (
            <Cronometro inicio={inicio} limiteMinutos={simulacro.tiempo_minutos} />
          )}

          {/* Mostrar resultado si está calificado (NO en expedición) */}
          {calificado && !isExpedicion && (
            <div className={`resultado-final ${porcentaje >= 70 ? 'aprobado' : 'reprobado'}`}>
              <div className="resultado-icono">
                {porcentaje >= 70 ? '🎉' : '💪'}
              </div>
              <div className="resultado-info">
                <h2>Resultado: {puntaje} de {totalProblemas}</h2>
                <p className="resultado-porcentaje">{porcentaje}%</p>
                {simulacro.puntos_por_acierto && (
                  <p className="resultado-puntos">
                    🏅 {puntaje * simulacro.puntos_por_acierto} de {totalProblemas * simulacro.puntos_por_acierto} puntos
                  </p>
                )}
                {segundosUsados !== null && (
                  <p className="resultado-tiempo">
                    ⏱️ Tiempo usado: {formatoDuracion(segundosUsados)}
                    {simulacro.tiempo_minutos && ` de ${formatoDuracion(simulacro.tiempo_minutos * 60)}`}
                  </p>
                )}
                <p className="resultado-mensaje">
                  {porcentaje >= 90 ? '¡Excelente trabajo!' :
                   porcentaje >= 70 ? '¡Buen trabajo!' :
                   '¡Sigue practicando, vas muy bien!'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Lista de Problemas */}
        <div className="problemas-lista">
          {items.map((problema, index) => {
            const respuestaUsuario = respuestas[problema.id];
            // En expedición, no hay "calificado" global, el feedback es local
            const esCorrecta = (!isExpedicion && calificado) ? esRespuestaCorrecta(problema, respuestaUsuario) : false;

            return (
              <div 
                key={problema.id} 
                className={`problema-card ${(!isExpedicion && calificado) ? (esCorrecta ? 'correcto' : 'incorrecto') : ''}`}
              >
                <div className="problema-header">
                  <h3>{isExpedicion ? `Misión ${index + 1}` : `Problema ${index + 1}`}</h3>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    {!isExpedicion && (
                      <button 
                        className="boton-borrador"
                        onClick={() => toggleCanvas(problema.id)}
                        style={{
                          background: canvasAbiertos[problema.id] ? '#e74c3c' : '#f1c40f',
                          color: 'white',
                          border: 'none',
                          borderRadius: '15px',
                          padding: '5px 12px',
                          fontSize: '0.9rem',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px'
                        }}
                      >
                        {canvasAbiertos[problema.id] ? '✖ Cerrar Pizarra' : '✏️ Abrir Pizarra'}
                      </button>
                    )}
                    {(!isExpedicion && calificado) && (
                      <span className="problema-resultado-icono">
                        {esCorrecta ? '✅' : '❌'}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="problema-content">
                  {canvasAbiertos[problema.id] && (
                    <div style={{ marginBottom: '20px', border: '2px dashed #bdc3c7', borderRadius: '10px', padding: '10px' }}>
                      <LienzoDibujo 
                        mision={{
                          instruccion: "Usa este espacio para tus cuentas o dibujos",
                          operacion_texto: ""
                        }}
                        onCompletar={() => toggleCanvas(problema.id)}
                      />
                    </div>
                  )}
                  <MisionRenderer 
                    mision={problema}
                    modoSimulacro={!isExpedicion} // Si es expedición, modoSimulacro es false (feedback inmediato)
                    respuestaGuardada={respuestaUsuario}
                    onRespuesta={(respuesta) => handleRespuesta(problema.id, respuesta)}
                    mostrarResultado={(!isExpedicion && calificado)}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Botones de Acción */}
        <div className="simulacro-acciones">
          <button
            onClick={volverAlDashboard}
            className="boton-secundario"
          >
            🏠 Volver al Dashboard
          </button>

          {!isExpedicion && !calificado && (
            <button
              onClick={calificarExamen}
              className="boton-calificar"
            >
              📊 Calificar Examen
            </button>
          )}
          
          {(!isExpedicion && calificado) && (
            <button
              onClick={reiniciarSimulacro}
              className="boton-reintentar"
            >
              🔄 Intentar de Nuevo
            </button>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};

export default Simulacro;
