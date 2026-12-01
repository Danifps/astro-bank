import { useEffect, useState, useCallback, useRef } from 'react';

/**
 * Hook de música de fondo corporativa para Astro Bank.
 *
 * - Reproduce una pista corporativa libre de derechos desde
 *   /audio/corporate-background.mp3 (con fallback a /audio/opcion2.mp3).
 * - Fade-in suave al entrar y fade-out al salir de la landing.
 * - El estado de mute se guarda en localStorage.
 * - Maneja correctamente la política de autoplay de los navegadores (inicia
 *   automáticamente cuando el navegador lo permite, o al primer clic/tecla/toque).
 * - Evita el bug de mutear al hacer clic por primera vez cuando el navegador
 *   aún bloqueaba el autoplay.
 */

const STORAGE_KEY = 'astrobank:bgm-muted';
const FADE_IN_SECONDS = 1.5;
const FADE_OUT_SECONDS = 1.2;
const TARGET_VOLUME = 0.30;
const PRIMARY_TRACK_URL = '/audio/corporate-background.mp3';
const FALLBACK_TRACK_URL = '/audio/opcion2.mp3';

let sharedAudio = null;
let fadeRaf = null;
let activeMounts = 0;

function getAudio() {
  try {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!sharedAudio) {
      const audio = new Audio(PRIMARY_TRACK_URL);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;

      // Fallback automático si falla la pista principal
      audio.addEventListener('error', () => {
        try {
          if (audio.src && !audio.src.includes(FALLBACK_TRACK_URL)) {
            audio.src = FALLBACK_TRACK_URL;
            audio.load();
          }
        } catch {
          // Ignora errores en fallback.
        }
      });

      sharedAudio = audio;
    }
    return sharedAudio;
  } catch {
    return null;
  }
}

function cancelFade() {
  if (fadeRaf != null) {
    try {
      cancelAnimationFrame(fadeRaf);
    } catch {
      // Ignora errores al cancelar la animación de fundido.
    }
    fadeRaf = null;
  }
}

function fadeVolume(target, seconds, onDone) {
  try {
    const audio = getAudio();
    if (!audio) {
      if (typeof onDone === 'function') onDone();
      return;
    }
    cancelFade();
    const from = Number.isFinite(audio.volume) ? audio.volume : 0;
    const to = Math.max(0, Math.min(1, target));
    const durationMs = Math.max(0, seconds * 1000);

    if (durationMs === 0) {
      audio.volume = to;
      if (typeof onDone === 'function') onDone();
      return;
    }

    const start = performance.now();
    const step = (now) => {
      try {
        const t = Math.min(1, (now - start) / durationMs);
        audio.volume = from + (to - from) * t;
        if (t < 1) {
          fadeRaf = requestAnimationFrame(step);
        } else {
          fadeRaf = null;
          audio.volume = to;
          if (typeof onDone === 'function') onDone();
        }
      } catch {
        fadeRaf = null;
      }
    };
    fadeRaf = requestAnimationFrame(step);
  } catch {
    if (typeof onDone === 'function') {
      try {
        onDone();
      } catch {
        // Ignora errores del callback de fundido.
      }
    }
  }
}

function ensurePlaying() {
  try {
    const audio = getAudio();
    if (!audio) return Promise.resolve(false);
    if (!audio.paused) return Promise.resolve(true);
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      return p.then(() => true).catch(() => false);
    }
    return Promise.resolve(true);
  } catch {
    return Promise.resolve(false);
  }
}

function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function useBackgroundMusic() {
  const [muted, setMuted] = useState(readMuted);
  const [isPlaying, setIsPlaying] = useState(false);
  const [needsInteraction, setNeedsInteraction] = useState(false);

  const mutedRef = useRef(muted);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  const beginFadeIn = useCallback(() => {
    try {
      const audio = getAudio();
      if (!audio) return;
      if (mutedRef.current) {
        setNeedsInteraction(false);
        return;
      }

      if (audio.paused) {
        audio.volume = 0;
      }

      ensurePlaying().then((playing) => {
        try {
          if (activeMounts <= 0) return;
          if (!playing) {
            setIsPlaying(false);
            setNeedsInteraction(true);
            return;
          }
          setIsPlaying(true);
          setNeedsInteraction(false);
          fadeVolume(TARGET_VOLUME, FADE_IN_SECONDS);
        } catch {
          // Ignora errores al iniciar el fundido de entrada.
        }
      });
    } catch {
      // Ignora errores de fundido de entrada.
    }
  }, []);

  const beginFadeOut = useCallback((onDone) => {
    try {
      const audio = getAudio();
      if (!audio) {
        if (typeof onDone === 'function') onDone();
        return;
      }
      fadeVolume(0, FADE_OUT_SECONDS, () => {
        try {
          if (activeMounts <= 0) {
            audio.pause();
            audio.currentTime = 0;
            setIsPlaying(false);
          }
        } catch {
          // Ignora errores al pausar tras el fundido de salida.
        }
        if (typeof onDone === 'function') onDone();
      });
    } catch {
      if (typeof onDone === 'function') {
        try {
          onDone();
        } catch {
          // Ignora errores del callback de salida.
        }
      }
    }
  }, []);

  const toggleMute = useCallback(() => {
    try {
      const audio = getAudio();
      const currentlyMuted = mutedRef.current;

      // Si el audio estaba pausado (bloqueado por autoplay) y no estaba muteado,
      // el primer clic en el botón debe ACTIVAR y reproducir la música en lugar de mutearla.
      const shouldUnmuteAndPlay = currentlyMuted || !audio || audio.paused;
      const nextMuted = !shouldUnmuteAndPlay;

      mutedRef.current = nextMuted;
      setMuted(nextMuted);

      try {
        localStorage.setItem(STORAGE_KEY, String(nextMuted));
      } catch {
        // Ignora errores de localStorage.
      }

      if (!audio) return;

      if (nextMuted) {
        fadeVolume(0, 0.35, () => {
          try {
            if (mutedRef.current) {
              audio.pause();
              setIsPlaying(false);
            }
          } catch {
            // Ignora errores al pausar.
          }
        });
      } else {
        if (audio.paused) {
          audio.volume = 0.05;
        }
        ensurePlaying().then((playing) => {
          if (activeMounts <= 0) return;
          if (playing) {
            setIsPlaying(true);
            setNeedsInteraction(false);
            fadeVolume(TARGET_VOLUME, 0.6);
          }
        });
      }
    } catch {
      // Ignora errores al alternar mute.
    }
  }, []);

  // Sincroniza estado real del elemento Audio
  useEffect(() => {
    const audio = getAudio();
    if (!audio) return;

    const onPlay = () => setIsPlaying(!audio.paused);
    const onPause = () => setIsPlaying(false);

    audio.addEventListener('play', onPlay);
    audio.addEventListener('playing', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onPause);

    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('playing', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onPause);
    };
  }, []);

  // Montaje/desmontaje de la landing: controla entrada y salida de música.
  useEffect(() => {
    activeMounts += 1;
    try {
      const audio = getAudio();
      if (audio) {
        cancelFade();
        if (audio.paused) {
          audio.volume = 0;
          try {
            audio.currentTime = 0;
          } catch {
            // Ignora errores al reiniciar la posición.
          }
        }
      }
      beginFadeIn();
    } catch {
      // Si falla la inicialización de audio, la página sigue funcionando sin música.
    }

    return () => {
      activeMounts = Math.max(0, activeMounts - 1);
      try {
        if (activeMounts === 0) {
          beginFadeOut();
        }
      } catch {
        // Ignora errores al iniciar fundido de salida en desmontaje.
      }
    };
  }, [beginFadeIn, beginFadeOut]);

  // Reintenta iniciar el audio en la primera interacción del usuario (política de autoplay).
  useEffect(() => {
    const handleInteraction = (event) => {
      try {
        if (activeMounts <= 0 || mutedRef.current) return;
        // Si el usuario hizo clic directamente en el botón de mute/unmute, dejar que toggleMute lo maneje.
        if (event?.target?.closest?.('[data-bgm-toggle="true"]')) return;

        const audio = getAudio();
        if (!audio) return;
        if (audio.paused) {
          beginFadeIn();
        }
      } catch {
        // Ignora errores al manejar la interacción.
      }
    };

    const events = ['click', 'pointerdown', 'mousedown', 'touchstart', 'keydown'];
    try {
      events.forEach((evt) => document.addEventListener(evt, handleInteraction, { passive: true }));
    } catch {
      // Ignora errores al agregar listeners.
    }
    return () => {
      try {
        events.forEach((evt) => document.removeEventListener(evt, handleInteraction));
      } catch {
        // Ignora errores al remover listeners.
      }
    };
  }, [beginFadeIn]);

  // Fade-out al cerrar/ocultar y fade-in al volver a la pestaña.
  useEffect(() => {
    const onBeforeUnload = () => {
      try {
        if (activeMounts > 0) beginFadeOut();
      } catch {
        // Ignora errores en beforeunload.
      }
    };
    const onVisibilityChange = () => {
      try {
        if (activeMounts <= 0) return;
        if (document.visibilityState === 'hidden') {
          beginFadeOut();
        } else if (document.visibilityState === 'visible' && !mutedRef.current) {
          beginFadeIn();
        }
      } catch {
        // Ignora errores en visibilitychange.
      }
    };

    try {
      window.addEventListener('beforeunload', onBeforeUnload);
      document.addEventListener('visibilitychange', onVisibilityChange);
    } catch {
      // Ignora errores al agregar listeners de ventana.
    }

    return () => {
      try {
        window.removeEventListener('beforeunload', onBeforeUnload);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      } catch {
        // Ignora errores al remover listeners de ventana.
      }
    };
  }, [beginFadeIn, beginFadeOut]);

  return { muted, isPlaying, needsInteraction, toggleMute };
}
