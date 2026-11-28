import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { auth, googleProvider } from '../services/firebase';
import { signInWithPopup, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc,
  collection, query, where, onSnapshot,
} from 'firebase/firestore';
import { db } from '../services/firebase';

const AuthContext = createContext();

const ACTIVE_KEY = 'chuymath_active_profile';
const ADMIN_EMAIL = 'jesuscarrillog@gmail.com';

// Campos por defecto de un perfil de hijo nuevo.
const perfilPorDefecto = (ownerUid, datos = {}) => ({
  ownerUid,
  nombre: (datos.nombre || 'Nuevo jugador').trim(),
  avatar: datos.avatar || '🦸',
  tema: datos.tema || 'aventurero',
  esPeque: datos.esPeque || false,
  // Perfil de adulto: hoy solo decide con que pista abre Piano (utils/materiaContent).
  esAdulto: datos.esAdulto || false,
  edad: datos.edad || null,
  musicaFondo: false,
  musicaFondoPista: null,
  racha: 0,
  ultimaVisita: null,
  habilidades: {},
  misionesCompletadas: [],
  aventurasProgreso: {},
  simulacros: [],
  createdAt: new Date(),
});

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cuentaAutorizada, setCuentaAutorizada] = useState(false);
  // Dos formas de «no sabemos», que no son lo mismo que «no»: la consulta de la whitelist
  // falló, o la lista de perfiles salió vacía sin que el servidor contestara.
  const [cuentaSinVerificar, setCuentaSinVerificar] = useState(false);
  const [perfilesSinConfirmar, setPerfilesSinConfirmar] = useState(false);
  const [profiles, setProfiles] = useState([]);
  // uid cuyos perfiles ya llegaron. «Cargando» se deriva de aquí y no de un booleano:
  // con el booleano, al recargar había un render con usuario ya resuelto y perfiles
  // sin pedir (false del efecto inicial sin usuario), y el guardia mandaba a
  // /elegir-perfil perdiendo la ruta (ej. a mitad de un simulacro).
  const [perfilesDeUid, setPerfilesDeUid] = useState(null);
  const [activeProfileId, setActiveProfileId] = useState(null);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Error al iniciar sesión con Google:', error);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  // 1) Observador de auth: valida autorización, crea la cuenta del adulto (accounts/{uid})
  //    y migra un perfil legacy (profiles/{uid} sin ownerUid) para adoptarlo como hijo.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const email = (user.email || '').toLowerCase();
        const esAdmin = email === ADMIN_EMAIL;

        // Autorización: whitelist o admin
        let autorizado = esAdmin;
        let sinVerificar = false;
        try {
          if (!autorizado) {
            const wl = await getDoc(doc(db, 'whitelist', email));
            autorizado = wl.exists();
          }
        } catch (e) {
          sinVerificar = true;
          console.warn('No se pudo verificar whitelist:', e);
        }
        setCuentaAutorizada(autorizado);
        setCuentaSinVerificar(sinVerificar);

        if (autorizado) {
          try {
            // Cuenta del adulto (una por cuenta de Google)
            const accRef = doc(db, 'accounts', user.uid);
            const accSnap = await getDoc(accRef);
            if (!accSnap.exists()) {
              await setDoc(accRef, {
                email: user.email,
                displayName: user.displayName || null,
                photoURL: user.photoURL || null,
                esAdmin,
                createdAt: new Date(),
              });
            }

            // Migración automática: perfil legacy en profiles/{uid} sin ownerUid → adoptarlo.
            const legacyRef = doc(db, 'profiles', user.uid);
            const legacySnap = await getDoc(legacyRef);
            if (legacySnap.exists() && !legacySnap.data().ownerUid) {
              await updateDoc(legacyRef, { ownerUid: user.uid });
            }
          } catch (e) {
            console.error('Error en bootstrap/migración de cuenta:', e);
          }
        }
      } else {
        setCuentaAutorizada(false);
        setCuentaSinVerificar(false);
      }

      setCurrentUser(user);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  // 2) Suscripción en tiempo real a los perfiles (hijos) de la cuenta activa.
  useEffect(() => {
    if (!currentUser) {
      // Reset al cerrar sesión (sincronización intencional del estado).
      /* eslint-disable react-hooks/set-state-in-effect */
      setProfiles([]);
      setPerfilesDeUid(null);
      setActiveProfileId(null);
      setPerfilesSinConfirmar(false);
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }

    const q = query(collection(db, 'profiles'), where('ownerUid', '==', currentUser.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setProfiles(lista);
        setPerfilesDeUid(currentUser.uid);
        // Sin red, Firestore entrega una lista vacía «de caché»: no significa que no haya perfiles.
        setPerfilesSinConfirmar(snap.empty && snap.metadata.fromCache);

        // Resolver perfil activo sin perder el ya elegido
        setActiveProfileId((prev) => {
          if (prev && lista.some((p) => p.id === prev)) return prev;
          const guardado = localStorage.getItem(ACTIVE_KEY);
          if (guardado && lista.some((p) => p.id === guardado)) return guardado;
          if (lista.length > 0) {
            // preferir el perfil migrado (id == uid) si existe
            const legacy = lista.find((p) => p.id === currentUser.uid);
            return (legacy || lista[0]).id;
          }
          return null;
        });
      },
      (err) => {
        console.error('Error al leer perfiles:', err);
        setPerfilesDeUid(currentUser.uid);
        setPerfilesSinConfirmar(true);
      }
    );

    return () => unsub();
  }, [currentUser]);

  // Persistir el perfil activo (por dispositivo)
  useEffect(() => {
    if (activeProfileId) localStorage.setItem(ACTIVE_KEY, activeProfileId);
  }, [activeProfileId]);

  const switchProfile = useCallback((id) => setActiveProfileId(id), []);

  const crearPerfilHijo = useCallback(async (datos) => {
    if (!currentUser) return null;
    const ref = await addDoc(collection(db, 'profiles'), perfilPorDefecto(currentUser.uid, datos));
    setActiveProfileId(ref.id);
    return ref.id;
  }, [currentUser]);

  const borrarPerfil = useCallback(async (id) => {
    await deleteDoc(doc(db, 'profiles', id));
    setActiveProfileId((prev) => {
      if (prev !== id) return prev;
      const restantes = profiles.filter((p) => p.id !== id);
      return restantes.length ? restantes[0].id : null;
    });
  }, [profiles]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || null;
  const profilesLoading = !!currentUser && perfilesDeUid !== currentUser.uid;
  // Sin perfiles a la vista y sin respuesta del servidor. Si llegan perfiles, se apaga solo.
  const sinRespuesta = profiles.length === 0 && (cuentaSinVerificar || perfilesSinConfirmar);

  const value = {
    currentUser,
    loading,
    cuentaAutorizada,
    sinRespuesta,
    profiles,
    profilesLoading,
    activeProfileId,
    activeProfile,
    switchProfile,
    crearPerfilHijo,
    borrarPerfil,
    signInWithGoogle,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

// Hook personalizado para usar el contexto de autenticación
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  return useContext(AuthContext);
};
