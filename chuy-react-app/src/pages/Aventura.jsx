import React, { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayUnion, Timestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import PageWrapper from '../components/layout/PageWrapper';
import Header from '../components/layout/Header';
import MisionRenderer from '../components/aventura/MisionRenderer';
import { ColeccionBanderasProvider } from '../hooks/useColeccionBanderas';
import './Aventura.css';

const Aventura = () => {
  const { fecha } = useParams(); // Obtener el parámetro de la URL
  const { activeProfileId } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Tipo de juego específico (ej. "kakooma") desde el que se llegó vía Mi Bóveda,
  // para que "Volver" regrese exactamente ahí en vez de a Explorar sin filtrar.
  const from = searchParams.get('from');
  const [aventura, setAventura] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [misionActual, setMisionActual] = useState(0); // Índice de la misión actual
  const [aventuraCompletada, setAventuraCompletada] = useState(false);
  // Piano: el avance lo marca el alumno ('iniciado' | 'casi' | 'completado'),
  // no el hecho de que la pieza terminó de sonar.
  const [estadoPieza, setEstadoPieza] = useState(null);

  // Cargar la aventura desde Firestore - SIMPLIFICADO: solo 'aventuras'
  React.useEffect(() => {
    const cargarAventura = async () => {
      try {
        setLoading(true);
        setError(null);

        // Buscar primero en 'aventuras', luego en 'ingles'
        const aventuraRef = doc(db, 'aventuras', fecha);
        const aventuraSnap = await getDoc(aventuraRef);

        if (aventuraSnap.exists()) {
          setAventura({
            id: aventuraSnap.id,
            ...aventuraSnap.data()
          });
        } else {
          // Intentar en colección 'ingles'
          const inglesRef = doc(db, 'ingles', fecha);
          const inglesSnap = await getDoc(inglesRef);
          if (inglesSnap.exists()) {
            setAventura({
              id: inglesSnap.id,
              ...inglesSnap.data()
            });
          } else {
            // Intentar en colección 'piano'
            const pianoRef = doc(db, 'piano', fecha);
            const pianoSnap = await getDoc(pianoRef);
            if (pianoSnap.exists()) {
              setAventura({
                id: pianoSnap.id,
                ...pianoSnap.data()
              });
            } else {
              // Intentar en colección 'ciencias'
              const cienciasRef = doc(db, 'ciencias', fecha);
              const cienciasSnap = await getDoc(cienciasRef);
              if (cienciasSnap.exists()) {
                setAventura({
                  id: cienciasSnap.id,
                  ...cienciasSnap.data()
                });
              } else {
                // Intentar en colección 'dibujo'
                const dibujoRef = doc(db, 'dibujo', fecha);
                const dibujoSnap = await getDoc(dibujoRef);
                if (dibujoSnap.exists()) {
                  setAventura({
                    id: dibujoSnap.id,
                    ...dibujoSnap.data()
                  });
                } else {
                  // Intentar en colección 'geografia'
                  const geografiaRef = doc(db, 'geografia', fecha);
                  const geografiaSnap = await getDoc(geografiaRef);
                  if (geografiaSnap.exists()) {
                    setAventura({
                      id: geografiaSnap.id,
                      ...geografiaSnap.data()
                    });
                  } else {
                    // Intentar en colección 'letras'
                    const letrasRef = doc(db, 'letras', fecha);
                    const letrasSnap = await getDoc(letrasRef);
                    if (letrasSnap.exists()) {
                      setAventura({
                        id: letrasSnap.id,
                        ...letrasSnap.data()
                      });
                    } else {
                      setError(`No se encontró la aventura con ID ${fecha}`);
                    }
                  }
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Error al cargar aventura:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (fecha) {
      cargarAventura();
    }
  }, [fecha]);

  // Marcar la aventura como iniciada cuando se carga
  React.useEffect(() => {
    if (aventura) {
      marcarAventuraIniciada();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aventura?.id]);

  // Función auxiliar para calcular la racha
  const calcularRacha = (ultimaVisita, rachaActual) => {
    if (!ultimaVisita) {
      return 1;
    }

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const ultimaVisitaDate = ultimaVisita.toDate ? ultimaVisita.toDate() : new Date(ultimaVisita);
    ultimaVisitaDate.setHours(0, 0, 0, 0);

    const diferenciaDias = Math.floor((hoy - ultimaVisitaDate) / (1000 * 60 * 60 * 24));

    if (diferenciaDias === 1) {
      return rachaActual + 1;
    } else if (diferenciaDias === 0) {
      return rachaActual;
    } else {
      return 1;
    }
  };

  // Marcar aventura iniciada. La fecha ordena la franja "Continuar" del inicio.
  const marcarAventuraIniciada = async () => {
    if (!activeProfileId || !aventura) return;

    try {
      const userRef = doc(db, 'profiles', activeProfileId);
      const profileSnap = await getDoc(userRef);
      const progreso = profileSnap.data()?.aventurasProgreso || {};
      const actual = progreso[aventura.id];
      setEstadoPieza(actual?.status || 'iniciado');

      // Reabrir algo terminado no lo deja otra vez "a medias"
      if (actual?.status === 'completado') return;

      // Si ya estaba iniciada o casi, el estado no se retrocede: solo la fecha
      await updateDoc(userRef, actual?.status
        ? { [`aventurasProgreso.${aventura.id}.fecha`]: Timestamp.now() }
        : {
          [`aventurasProgreso.${aventura.id}`]: {
            status: 'iniciado',
            vecesCompletado: actual?.vecesCompletado || 0,
            fecha: Timestamp.now(),
          },
        });
    } catch (error) {
      console.error('Error al marcar aventura iniciada:', error);
    }
  };

  // Función para guardar que completó la aventura
  const marcarAventuraCompletada = async () => {
    if (!activeProfileId || !aventura) return;

    try {
      const userRef = doc(db, 'profiles', activeProfileId);
      
      // Obtener el perfil actual para calcular la racha
      const profileSnap = await getDoc(userRef);
      const profileData = profileSnap.data();
      const rachaActual = profileData?.racha || 0;
      const ultimaVisita = profileData?.ultimaVisita;

      const nuevaRacha = calcularRacha(ultimaVisita, rachaActual);

      const aventuraCompletadaData = {
        aventuraId: aventura.id,
        titulo: aventura.titulo,
        fecha: Timestamp.now()
      };

      const progreso = profileData?.aventurasProgreso || {};
      const actual = progreso[aventura.id];
      const vecesCompletado = (actual?.vecesCompletado || 0) + 1;

      await updateDoc(userRef, {
        misionesCompletadas: arrayUnion(aventuraCompletadaData),
        racha: nuevaRacha,
        ultimaVisita: Timestamp.now(),
        [`aventurasProgreso.${aventura.id}`]: {
          status: 'completado',
          vecesCompletado
        }
      });
      console.log(`Aventura completada. Nueva racha: ${nuevaRacha}`);
    } catch (error) {
      console.error('Error al guardar la aventura completada:', error);
    }
  };

  // Piano: el alumno marca su avance a mano. "Dominada" es la completada de
  // siempre (bitácora, racha, veces); "practicando" y "casi" solo cambian el
  // estado, y la pieza sigue saliendo en la franja "Continuar" del inicio.
  const cambiarEstadoPieza = async (nuevo) => {
    if (!activeProfileId || !aventura || nuevo === estadoPieza) return;
    const previo = estadoPieza;
    setEstadoPieza(nuevo);
    try {
      if (nuevo === 'completado') {
        await marcarAventuraCompletada();
        return;
      }
      const userRef = doc(db, 'profiles', activeProfileId);
      const actual = (await getDoc(userRef)).data()?.aventurasProgreso?.[aventura.id];
      await updateDoc(userRef, {
        [`aventurasProgreso.${aventura.id}`]: {
          status: nuevo,
          vecesCompletado: actual?.vecesCompletado || 0,
          fecha: Timestamp.now(),
        },
      });
    } catch (error) {
      console.error('Error al guardar el avance de la pieza:', error);
      setEstadoPieza(previo);
    }
  };

  // Función para avanzar a la siguiente misión
  const siguienteMision = async () => {
    if (aventura && misionActual < aventura.misiones.length - 1) {
      setMisionActual(misionActual + 1);
    } else if (aventura && misionActual === aventura.misiones.length - 1) {
      // Última misión completada
      setAventuraCompletada(true);
      await marcarAventuraCompletada();
    }
  };

  // Función para retroceder a la misión anterior
  const anteriorMision = () => {
    if (misionActual > 0) {
      setMisionActual(misionActual - 1);
    }
  };

  // Función para volver al dashboard
  const volverAlDashboard = () => {
    navigate('/dashboard');
  };

  // Función para volver atrás: si se llegó desde un tipo de juego específico en
  // Mi Bóveda (?from=), regresa exactamente ahí. Si no, usa el historial del
  // navegador, y como último recurso va al Dashboard.
  const volverAtras = () => {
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
          Cargando aventura...
        </div>
      </PageWrapper>
    );
  }

  if (error || !aventura) {
    return (
      <PageWrapper>
        <Header />
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <h2 style={{ color: '#e74c3c', marginBottom: '20px' }}>❌ Error</h2>
          <p style={{ color: '#7f8c8d', marginBottom: '30px' }}>{error || 'No se pudo cargar la aventura'}</p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button onClick={volverAtras} className="boton-principal">
              ← Volver
            </button>
            <button onClick={volverAlDashboard} className="boton-principal boton-secundario">
              🏠 Dashboard
            </button>
          </div>
        </div>
      </PageWrapper>
    );
  }

  const mision = aventura.misiones[misionActual];
  const totalMisiones = aventura.misiones.length;
  const esUltimaMision = misionActual === totalMisiones - 1;
  const esPrimeraMision = misionActual === 0;

  if (aventuraCompletada) {
    return (
      <PageWrapper>
        <Header />
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 20px',
          maxWidth: '600px',
          margin: '0 auto'
        }}>
          <h1 style={{ fontSize: '3rem', marginBottom: '20px' }}>🎉</h1>
          <h2 style={{ fontSize: '2rem', color: '#27ae60', marginBottom: '15px' }}>¡Aventura Completada!</h2>
          <p style={{ fontSize: '1.2rem', color: '#555', marginBottom: '30px' }}>
            ¡Excelente trabajo! Has completado todas las misiones de la aventura.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={volverAtras}
              className="boton-principal"
              style={{ fontSize: '1.1rem', padding: '15px 30px' }}
            >
              ← Volver
            </button>
            <button
              onClick={volverAlDashboard}
              className="boton-principal boton-secundario"
              style={{ fontSize: '1.1rem', padding: '15px 30px' }}
            >
              🏠 Dashboard
            </button>
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <Header />
      
      <div className="aventura-container">
        {/* Encabezado de la Aventura */}
        <div className="aventura-header">
          <h1 className="aventura-titulo">🌟 {aventura.titulo}</h1>
          <div className="aventura-progreso">
            <span>Misión {misionActual + 1} de {totalMisiones}</span>
            <div className="progreso-barra">
              <div 
                className="progreso-barra-fill" 
                style={{ width: `${((misionActual + 1) / totalMisiones) * 100}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Renderizar la Misión Actual */}
        {mision && (
          <div className="mision-container">
            {/* El Provider junta las banderas que contesta para el álbum */}
            <ColeccionBanderasProvider>
              <MisionRenderer
                mision={mision}
                onCompletar={siguienteMision}
                materia={aventura.materia}
                estadoPieza={estadoPieza}
                onEstadoPieza={cambiarEstadoPieza}
              />
            </ColeccionBanderasProvider>
          </div>
        )}

        {/* Navegación entre Misiones */}
        <div className="aventura-navegacion">
          <button
            onClick={anteriorMision}
            disabled={esPrimeraMision}
            className="boton-navegacion"
          >
            ← Anterior
          </button>

          <button
            onClick={volverAtras}
            className="boton-navegacion boton-secundario"
            title="Volver a la sección anterior"
          >
            ⬅ Volver
          </button>

          <button
            onClick={volverAlDashboard}
            className="boton-navegacion boton-secundario"
          >
            🏠 Dashboard
          </button>

          {!esUltimaMision && (
            <button
              onClick={siguienteMision}
              className="boton-navegacion"
            >
              Siguiente →
            </button>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};

export default Aventura;

