import React, { useState } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { prepararDocumento, conPublicado } from '../utils/prepararContenido';
import PageWrapper from '../components/layout/PageWrapper';
import Header from '../components/layout/Header';
import './AdminMigracion.css';

const AdminMigracion = () => {
  const { currentUser } = useAuth();
  const [migrando, setMigrando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [jsonInput, setJsonInput] = useState('');
  const [coleccionDestino, setColeccionDestino] = useState('aventuras'); // 'aventuras', 'simulacros', o 'ingles'

  // Sube un elemento. La forma de cada colección está en utils/prepararContenido.js,
  // que también usa scripts/publicar-contenido.
  const migrarUno = async (item) => {
    try {
      const ref = doc(db, coleccionDestino, item.id);
      const anterior = await getDoc(ref);
      await setDoc(ref, conPublicado(prepararDocumento(coleccionDestino, item), anterior.exists() ? anterior.data() : null));
      return { exito: true, id: item.id, titulo: item.titulo };
    } catch (error) {
      console.error(`Error al migrar ${coleccionDestino} ${item.id}:`, error);
      return { exito: false, id: item.id, error: error.message };
    }
  };

  // Función para procesar y migrar el JSON
  const procesarYMigrar = async () => {
    if (!jsonInput.trim()) {
      alert('Por favor, pega el contenido JSON o carga un archivo.');
      return;
    }

    setMigrando(true);
    setResultado(null);

    try {
      // Parsear el JSON (acepta un objeto o un ARRAY de objetos para carga en lote)
      const parsed = JSON.parse(jsonInput);
      const items = Array.isArray(parsed) ? parsed : [parsed];

      if (items.some((it) => !it || !it.id)) {
        throw new Error('Cada elemento del JSON debe tener un campo "id"');
      }

      const resultados = [];
      for (const item of items) {
        resultados.push(await migrarUno(item));
      }
      const fallos = resultados.filter((r) => !r.exito);

      if (fallos.length === 0) {
        setResultado({
          tipo: 'exito',
          mensaje: `✅ ${resultados.length} elemento(s) migrado(s) a la colección '${coleccionDestino}'.`,
        });
        setJsonInput(''); // Limpiar el input
      } else {
        setResultado({
          tipo: 'error',
          mensaje: `⚠️ ${resultados.length - fallos.length} migrado(s), ${fallos.length} con error: ${fallos.map((f) => f.id).join(', ')}`,
        });
      }
    } catch (error) {
      setResultado({
        tipo: 'error',
        mensaje: `❌ Error al procesar JSON: ${error.message}`,
      });
    } finally {
      setMigrando(false);
    }
  };

  // Función para cargar un archivo JSON
  const manejarArchivo = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      setJsonInput(e.target.result);
    };
    reader.onerror = () => {
      alert('Error al leer el archivo');
    };
    reader.readAsText(file);
  };

  // Solo permitir acceso a usuarios autenticados
  if (!currentUser) {
    return (
      <PageWrapper>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <h2>Acceso Restringido</h2>
          <p>Debes iniciar sesión para acceder a esta página.</p>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <Header title="🔧 Administración: Migración de Contenido" />
      
      <div className="admin-container">
        <section className="widget admin-widget">
          <h2 className="widget-title">Migrar Contenido a Firestore</h2>
          
          <div className="instrucciones">
            <p><strong>Instrucciones:</strong></p>
            <ol>
              <li>Selecciona la <strong>Colección Destino</strong> (define cómo se guardan los datos).</li>
              <li>Carga el archivo JSON o pega su contenido.</li>
              <li>Haz clic en "Migrar".</li>
            </ol>
          </div>

          {/* Paso 1: Selector de Colección Destino */}
          <div className="coleccion-selector" style={{ margin: '20px 0', padding: '20px', background: '#e8f6f3', borderRadius: '10px', border: '2px solid #1abc9c' }}>
            <p style={{ fontWeight: 'bold', marginBottom: '15px', color: '#16a085', fontSize: '1.1rem' }}>📂 Paso 1: ¿A dónde quieres subir esto?</p>
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'aventuras' ? '#d5f5e3' : '#fff', borderRadius: '8px', border: coleccionDestino === 'aventuras' ? '2px solid #27ae60' : '1px solid #ddd' }}>
                <input 
                  type="radio" 
                  name="coleccion" 
                  value="aventuras" 
                  checked={coleccionDestino === 'aventuras'} 
                  onChange={() => setColeccionDestino('aventuras')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>🌟 Aventuras</strong>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'simulacros' ? '#fdebd0' : '#fff', borderRadius: '8px', border: coleccionDestino === 'simulacros' ? '2px solid #f39c12' : '1px solid #ddd' }}>
                <input
                  type="radio"
                  name="coleccion"
                  value="simulacros"
                  checked={coleccionDestino === 'simulacros'}
                  onChange={() => setColeccionDestino('simulacros')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>🏆 Simulacros</strong>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'ingles' ? '#e0f2f1' : '#fff', borderRadius: '8px', border: coleccionDestino === 'ingles' ? '2px solid #00897b' : '1px solid #ddd' }}>
                <input
                  type="radio"
                  name="coleccion"
                  value="ingles"
                  checked={coleccionDestino === 'ingles'}
                  onChange={() => setColeccionDestino('ingles')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>🇬🇧 Inglés</strong>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'piano' ? '#ede7f6' : '#fff', borderRadius: '8px', border: coleccionDestino === 'piano' ? '2px solid #7e57c2' : '1px solid #ddd' }}>
                <input
                  type="radio"
                  name="coleccion"
                  value="piano"
                  checked={coleccionDestino === 'piano'}
                  onChange={() => setColeccionDestino('piano')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>🎹 Piano</strong>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'ciencias' ? '#e8f5e9' : '#fff', borderRadius: '8px', border: coleccionDestino === 'ciencias' ? '2px solid #43a047' : '1px solid #ddd' }}>
                <input
                  type="radio"
                  name="coleccion"
                  value="ciencias"
                  checked={coleccionDestino === 'ciencias'}
                  onChange={() => setColeccionDestino('ciencias')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>🔬 Ciencias</strong>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'dibujo' ? '#fff3e0' : '#fff', borderRadius: '8px', border: coleccionDestino === 'dibujo' ? '2px solid #e67e22' : '1px solid #ddd' }}>
                <input
                  type="radio"
                  name="coleccion"
                  value="dibujo"
                  checked={coleccionDestino === 'dibujo'}
                  onChange={() => setColeccionDestino('dibujo')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>🎨 Dibujo</strong>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'geografia' ? '#e3f2fd' : '#fff', borderRadius: '8px', border: coleccionDestino === 'geografia' ? '2px solid #1e88e5' : '1px solid #ddd' }}>
                <input
                  type="radio"
                  name="coleccion"
                  value="geografia"
                  checked={coleccionDestino === 'geografia'}
                  onChange={() => setColeccionDestino('geografia')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>🌍 Geografia</strong>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'letras' ? '#fff3e0' : '#fff', borderRadius: '8px', border: coleccionDestino === 'letras' ? '2px solid #e67e22' : '1px solid #ddd' }}>
                <input
                  type="radio"
                  name="coleccion"
                  value="letras"
                  checked={coleccionDestino === 'letras'}
                  onChange={() => setColeccionDestino('letras')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>📖 Letras</strong>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '1rem', padding: '10px 15px', background: coleccionDestino === 'peques' ? '#f4ecf7' : '#fff', borderRadius: '8px', border: coleccionDestino === 'peques' ? '2px solid #8e44ad' : '1px solid #ddd' }}>
                <input
                  type="radio"
                  name="coleccion"
                  value="peques"
                  checked={coleccionDestino === 'peques'}
                  onChange={() => setColeccionDestino('peques')}
                  style={{ width: '20px', height: '20px' }}
                />
                <strong>🧸 Peques</strong>
              </label>
            </div>
            <p style={{ marginTop: '15px', fontSize: '0.9rem', color: '#7f8c8d', background: '#f8f9fa', padding: '10px', borderRadius: '5px' }}>
              {coleccionDestino === 'aventuras'
                ? '🌟 Aventuras: Mantiene la estructura original (misiones > ejercicios). Ideal para juegos del día, Numberblocks, Expediciones.'
                : coleccionDestino === 'ingles'
                ? '🇬🇧 Inglés: Colección separada para contenido de inglés. Misma estructura que Aventuras (misiones > retos).'
                : coleccionDestino === 'piano'
                ? '🎹 Piano: Colección para partituras. Misma estructura anidada (misiones con tipo piano-prompter).'
                : coleccionDestino === 'ciencias'
                ? '🔬 Ciencias: Colección para experimentos. Misma estructura anidada (misiones con tipo experimento-guia).'
                : coleccionDestino === 'dibujo'
                ? '🎨 Dibujo: Colección para actividades de arte. Tipos: colorear, dibujo-guiado, dibujo-libre.'
                : coleccionDestino === 'geografia'
                ? '🌍 Geografia: Colección para contenido geográfico. Incluye tipos: explorador-mapa, image-picker, tap-the-pairs, fill-the-gap, true-or-false, opcion-multiple, word-scramble, mini-story.'
                : coleccionDestino === 'letras'
                ? '📖 Letras: Coleccion para letras y lectura (pre-lectores). Tipos: abecedario, letra-quiz (modo primera-letra / reconoce-letra / mayus-minus) y colorear (trazo de letras).'
                : coleccionDestino === 'peques'
                ? '🧸 Peques: Tarjetas del Modo Peques (juegos 2-5 años). Estructura plana de TARJETA (no misiones): kind "nativo" (con mision.tipo + contenido) o "atajo" (coleccion + docId). Campo "orden" para el orden en el lanzador.'
                : '🏆 Simulacros: Aplana la estructura para crear una lista de problemas. Ideal para exámenes y bancos de preguntas.'}
            </p>
          </div>

          {/* Paso 2: Contenido JSON */}
          <div className="input-section">
            <label htmlFor="json-input" className="input-label" style={{ fontWeight: 'bold', fontSize: '1.1rem', color: '#333' }}>
              📄 Paso 2: Contenido JSON
            </label>
            <textarea
              id="json-input"
              className="json-textarea"
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder={`Pega aquí el contenido del archivo JSON...`}
              rows={15}
            />
          </div>

          <div className="file-upload-section">
            <label htmlFor="file-input" className="file-label">
              O carga un archivo JSON:
            </label>
            <input
              id="file-input"
              type="file"
              accept=".json"
              onChange={manejarArchivo}
              className="file-input"
            />
          </div>

          <button
            className="boton-migrar"
            onClick={procesarYMigrar}
            disabled={migrando || !jsonInput.trim()}
          >
            {migrando
              ? 'Migrando...'
              : `Migrar a ${coleccionDestino === 'aventuras' ? '🌟 Aventuras' : coleccionDestino === 'ingles' ? '🇬🇧 Inglés' : coleccionDestino === 'piano' ? '🎹 Piano' : coleccionDestino === 'ciencias' ? '🔬 Ciencias' : coleccionDestino === 'dibujo' ? '🎨 Dibujo' : coleccionDestino === 'geografia' ? '🌍 Geografia' : coleccionDestino === 'letras' ? '📖 Letras' : coleccionDestino === 'peques' ? '🧸 Peques' : '🏆 Simulacros'}`}
          </button>

          {resultado && (
            <div className={`resultado ${resultado.tipo}`}>
              {resultado.mensaje}
            </div>
          )}

          <div className="nota-importante">
            <p><strong>⚠️ Nota Importante:</strong></p>
            <p>Este proceso creará o actualizará documentos en la colección <code>{coleccionDestino}</code> de Firestore.</p>
            <p>El ID del documento será el campo <code>id</code> del JSON.</p>
          </div>
        </section>
      </div>
    </PageWrapper>
  );
};

export default AdminMigracion;
