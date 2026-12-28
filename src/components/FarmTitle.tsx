import { Play, Volume2, VolumeX } from 'lucide-react';

interface FarmTitleProps {
  muted: boolean;
  level: number;
  day: number;
  onToggleMute: () => void;
  onStart: () => void;
}

export function FarmTitle({ muted, level, day, onToggleMute, onStart }: FarmTitleProps) {
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between p-6 sm:p-8">
        <div>
          <h1
            className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-none"
            style={{ textShadow: '0 4px 22px rgba(0,0,0,0.52)' }}
          >
            VALE VERDE
          </h1>
          <p
            className="mt-2 text-sm sm:text-base font-medium text-white/95"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}
          >
            Dia {day} · Nível {level} · Sua fazenda em 3D
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-lg border border-white/25 text-white transition-colors hover:border-white/50 cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 22, 16, 0.72)' }}
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex justify-center px-4">
        <div
          className="pointer-events-auto flex w-full max-w-[540px] flex-col items-center justify-between gap-4 rounded-xl border border-white/20 px-5 py-4 sm:flex-row"
          style={{ backgroundColor: 'rgba(15, 22, 16, 0.84)' }}
        >
          <p className="text-sm text-white/85 text-center sm:text-left">
            Compre terra, plante, crie galinhas, cozinhe e venda no mercado.
          </p>
          <button
            type="button"
            onClick={onStart}
            className="whitespace-nowrap shrink-0 inline-flex items-center gap-2 rounded-lg bg-amber-400 px-7 py-3 font-display text-base font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" />
            Entrar
          </button>
        </div>
      </div>
    </>
  );
}
