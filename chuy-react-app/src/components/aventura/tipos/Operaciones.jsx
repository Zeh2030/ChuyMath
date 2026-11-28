import React, { useState, useEffect } from 'react';
import './Operaciones.css';
import LienzoDibujo from './LienzoDibujo';
import useViewport from '../../../hooks/useViewport';
import { esRespuestaCorrecta } from '../../../utils/calificar';

// Un enunciado de concurso (varias líneas) no cabe con la letra gigante de "5 + 3".
const LARGO_ENUNCIADO = 60;

/**
 * Componente para misiones de operaciones matemáticas (suma, resta, multiplicación, división).
 * Permite al usuario ingresar una respuesta numérica.
 * 
 * @param {Object} mision - El objeto de la misión con pregunta, respuesta y explicaciones
 * @param {Function} onCompletar - Callback que se ejecuta cuando se responde correctamente (modo aventura)
 * @param {Boolean} modoSimulacro - Si está en modo simulacro (sin feedback inmediato)
 * @param {*} respuestaGuardada - Respuesta guardada del usuario (para modo simulacro)
 * @param {Function} onRespuesta - Callback para guardar respuesta en modo simulacro
 * @param {Boolean} mostrarResultado - Si debe mostrar el resultado (modo simulacro calificado)
 */
const Operaciones = ({ 
  mision, 
  onCompletar, 
  modoSimulacro = false, 
  respuestaGuardada = '', 
  onRespuesta = null, 
  mostrarResultado: mostrarResultadoExterno = false 
}) => {
  // Manejo de múltiples ejercicios
  const ejercicios = mision.ejercicios || [mision];
  const [indiceEjercicio, setIndiceEjercicio] = useState(0);
  const ejercicioActual = ejercicios[indiceEjercicio];
  const { isTabletOrDesktop } = useViewport();

  const [respuestaUsuario, setRespuestaUsuario] = useState(respuestaGuardada || '');
  const [mostrarFeedback, setMostrarFeedback] = useState(false);
  const [esCorrecta, setEsCorrecta] = useState(false);

  // Actualizar respuesta local si cambia desde fuera (modo simulacro)
  useEffect(() => {
    if (modoSimulacro && respuestaGuardada !== undefined) {
      setRespuestaUsuario(respuestaGuardada || '');
    }
  }, [respuestaGuardada, modoSimulacro]);

  // Extraer datos del ejercicio actual
  const pregunta = ejercicioActual.pregunta || 'Resuelve la operación:';
  const respuestaEsperada = ejercicioActual.respuesta;
  const explicacionCorrecta = ejercicioActual.explicacion_correcta || mision.explicacion_correcta || '¡Correcto!';
  const explicacionIncorrecta = ejercicioActual.explicacion_incorrecta || mision.explicacion_incorrecta || 'Intenta de nuevo.';
  // El bloc repite la cuenta corta ("5 + 3") para tenerla a la vista; un enunciado
  // largo o con tabla ya está arriba, y aquí saldría como texto con etiquetas HTML.
  const enunciadoLargo = pregunta.length > LARGO_ENUNCIADO || /</.test(pregunta);
  const canvasMision = {
    instruccion: 'Usa este bloc para anotar o hacer tu “casita”.',
    operacion_texto: enunciadoLargo ? '' : pregunta
  };

  // Determinar si mostrar resultado (interno o externo)
  const debeMostrarResultado = mostrarFeedback || (modoSimulacro && mostrarResultadoExterno);

  // Imagen (SVG) y unidad opcionales: problemas de concurso con figura ("área de...")
  const imagen = ejercicioActual.imagen || mision.imagen || null;
  const unidad = ejercicioActual.unidad || mision.unidad || null;

  // Misma regla que el puntaje del simulacro (utils/calificar): tarjeta y total no se contradicen
  const verificarRespuesta = (valor) => {
    if (!valor && valor !== 0) return false;
    return esRespuestaCorrecta({ ...ejercicioActual, tipo: 'operaciones' }, valor);
  };

  // Manejar cambios en el input
  const handleInputChange = (e) => {
    if (debeMostrarResultado && !modoSimulacro) return; // Bloquear si ya mostró resultado en aventura
    if (modoSimulacro && mostrarResultadoExterno) return; // Bloquear si ya calificó simulacro

    const nuevoValor = e.target.value;
    setRespuestaUsuario(nuevoValor);

    if (modoSimulacro && onRespuesta) {
      onRespuesta(nuevoValor);
    }
  };

  // Manejar envío de respuesta (Modo Aventura)
  const handleEnviar = () => {
    if (!respuestaUsuario && respuestaUsuario !== 0) return;

    const correcta = verificarRespuesta(respuestaUsuario);
    setEsCorrecta(correcta);
    setMostrarFeedback(true);

    if (correcta) {
      // Esperar a que el usuario presione Continuar
    }
  };

  // Continuar al siguiente ejercicio o terminar
  const handleContinuar = () => {
    // Si hay más ejercicios, avanzar
    if (indiceEjercicio < ejercicios.length - 1) {
      setIndiceEjercicio(prev => prev + 1);
      setRespuestaUsuario('');
      setMostrarFeedback(false);
      setEsCorrecta(false);
    } else {
      // Si era el último, completar misión
      if (onCompletar) onCompletar();
    }
  };

  // Reiniciar (Modo Aventura)
  const handleReintentar = () => {
    setRespuestaUsuario('');
    setMostrarFeedback(false);
    setEsCorrecta(false);
  };

  // Calcular estado de corrección para mostrar (al vuelo en simulacro, o estado en aventura)
  const esCorrectaCalculada = modoSimulacro 
    ? verificarRespuesta(respuestaUsuario)
    : esCorrecta;

  return (
    <div className="operaciones-container">
      {/* HTML: enunciados con tabla de precios o marcado; contenido del admin, como en OpcionMultiple */}
      <h3
        className={`operacion-pregunta ${pregunta.length > LARGO_ENUNCIADO ? 'operacion-pregunta-larga' : ''}`}
        dangerouslySetInnerHTML={{ __html: pregunta }}
      />
      {imagen && (
        <div className="operacion-imagen" dangerouslySetInnerHTML={{ __html: imagen }} />
      )}

             <div className="operacion-input-area">
               <input
                 type="text"
                 inputMode="numeric"
                 pattern="[0-9]*"
                 className={`operacion-input ${debeMostrarResultado ? (esCorrectaCalculada ? 'input-correcto' : 'input-incorrecto') : ''}`}
                 value={respuestaUsuario}
                 onChange={handleInputChange}
                 placeholder="?"
                 disabled={debeMostrarResultado} 
                 autoComplete="off"
                 onKeyDown={(e) => {
                   if (e.key === 'Enter' && !modoSimulacro && !debeMostrarResultado) {
                     handleEnviar();
                   }
                 }}
               />
               {unidad && <span className="operacion-unidad">{unidad}</span>}
             </div>

      {isTabletOrDesktop && (
        <div className="operaciones-lienzo-notas">
          <LienzoDibujo
            key={`lienzo-${indiceEjercicio}`}
            mision={canvasMision}
          />
        </div>
      )}

      {!modoSimulacro && (
        <div className="acciones-container">
          {!mostrarFeedback ? (
            <button 
              className="boton-enviar" 
              onClick={handleEnviar}
              disabled={!respuestaUsuario && respuestaUsuario !== 0}
            >
              Enviar Respuesta
            </button>
          ) : (
            esCorrecta ? (
              <button 
                className="boton-continuar" 
                onClick={handleContinuar}
              >
                Continuar ➜
              </button>
            ) : (
              <button className="boton-reintentar" onClick={handleReintentar}>
                Intentar de Nuevo
              </button>
            )
          )}
        </div>
      )}

      {debeMostrarResultado && (
        <div className={`feedback-container ${esCorrectaCalculada ? 'feedback-correcto' : 'feedback-incorrecto'}`}>
          <div className="feedback-icono">
            {esCorrectaCalculada ? '✅' : '❌'}
          </div>
          <div className="feedback-texto">
            <p className="feedback-titulo">
              {esCorrectaCalculada ? '¡Excelente!' : 'No es correcto'}
            </p>
            <p className="feedback-explicacion">
              {esCorrectaCalculada ? explicacionCorrecta : explicacionIncorrecta}
            </p>
            {!esCorrectaCalculada && modoSimulacro && mostrarResultadoExterno && (
               <p className="feedback-solucion">Respuesta correcta: {respuestaEsperada}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Operaciones;

