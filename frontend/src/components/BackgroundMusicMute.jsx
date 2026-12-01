import { Volume2, VolumeX } from 'lucide-react';

/**
 * Botón discreto para controlar la música de fondo del landing.
 * Ubicado en la esquina inferior derecha; cuando el navegador bloquea el
 * autoplay inicial, muestra un aviso sutil para activar el sonido con un clic.
 */
export default function BackgroundMusicMute({ muted, isPlaying, needsInteraction, toggleMute }) {
  const isSilent = muted || !isPlaying;
  const showActivatePrompt = !muted && !isPlaying && needsInteraction;

  const label = isSilent
    ? 'Activar música de fondo'
    : 'Mutear música de fondo';

  return (
    <button
      type="button"
      data-bgm-toggle="true"
      onClick={toggleMute}
      aria-label={label}
      title={label}
      className={`
        fixed right-4 bottom-4 z-50
        h-9 rounded-full
        inline-flex items-center justify-center gap-2
        bg-white/95 backdrop-blur-md border
        transition-all duration-200
        hover:shadow-md hover:scale-105
        focus:outline-none focus:ring-2 focus:ring-blue-600/30
        active:scale-95
        ${showActivatePrompt
          ? 'px-3.5 border-blue-200 text-blue-700 shadow-sm opacity-95'
          : 'w-9 border-gray-200 text-gray-500 hover:text-gray-900 opacity-85 hover:opacity-100'
        }
      `}
    >
      <span className="sr-only">{isSilent ? 'Música desactivada' : 'Música activada'}</span>
      {isSilent ? <VolumeX size={16} /> : <Volume2 size={16} />}
      {showActivatePrompt && (
        <span className="text-xs font-medium whitespace-nowrap">Activar sonido</span>
      )}
    </button>
  );
}
