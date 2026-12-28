import { TUTORIAL_STEPS, TutorialStepId } from '../game/types';

interface TutorialBannerProps {
  step: TutorialStepId;
  onSkip: () => void;
}

export function TutorialBanner({ step, onSkip }: TutorialBannerProps) {
  if (step === 'done') return null;
  const info = TUTORIAL_STEPS.find((s) => s.id === step);
  if (!info) return null;

  return (
    <div
      className="pointer-events-auto flex max-w-md items-start justify-between gap-4 rounded-xl border border-amber-300/45 px-4 py-2.5"
      style={{ backgroundColor: 'rgba(15, 22, 16, 0.9)' }}
    >
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-amber-300 tabular-nums">
          Tutorial · Passo {info.index} de {TUTORIAL_STEPS.length}
        </div>
        <div className="mt-0.5 text-sm font-bold text-white leading-snug">{info.title}</div>
        <p className="mt-0.5 text-xs text-white/75 leading-snug">{info.description}</p>
      </div>
      <button
        type="button"
        onClick={onSkip}
        className="shrink-0 whitespace-nowrap rounded-md border border-white/15 px-2 py-1 text-[11px] font-medium text-white/70 transition-colors hover:border-white/35 hover:text-white cursor-pointer"
      >
        Pular
      </button>
    </div>
  );
}
