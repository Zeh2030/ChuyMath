import React, { useEffect, useState } from 'react';
import { formatoTiempo } from '../../utils/tiempo';

/**
 * Cuenta regresiva del simulacro, como en el concurso. Vive aparte para que el tic de
 * cada segundo no vuelva a pintar todos los problemas. No bloquea nada al terminar:
 * es práctica, avisa y deja calificar.
 */
const Cronometro = ({ inicio, limiteMinutos }) => {
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const restante = limiteMinutos * 60 - (ahora - inicio) / 1000;
  const estado = restante <= 0 ? 'agotado' : restante <= 15 * 60 ? 'poco' : '';

  return (
    <div className={`cronometro ${estado}`} role="timer" aria-live="off">
      {restante > 0 ? (
        <>⏱️ Te quedan <strong>{formatoTiempo(restante)}</strong></>
      ) : (
        <>⏰ ¡Se acabó el tiempo! Revisa y califica tu examen.</>
      )}
    </div>
  );
};

export default Cronometro;
