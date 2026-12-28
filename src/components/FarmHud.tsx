import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  Coins,
  Droplets,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import {
  CropId,
  CROPS,
  HudSnapshot,
  MealId,
  PRODUCE_LABELS,
  ProduceId,
  RECIPES,
  TimePreset,
  ToolId,
} from '../game/types';
import { TutorialBanner } from './TutorialBanner';

interface FarmHudProps {
  hud: HudSnapshot;
  onSelectTool: (tool: ToolId) => void;
  onHarvestAll: () => void;
  onSetTime: (preset: TimePreset) => void;
  onToggleWeather: () => void;
  onToggleMute: () => void;
  onResetCamera: () => void;
  onResetFarm: () => void;
  onSkipTutorial: () => void;
  onBuyNextPlot: () => void;
  onBuySeed: (cropId: CropId, qty?: number) => void;
  onBuyCoop: () => void;
  onBuyChicken: () => void;
  onUpgradeBarn: () => void;
  onBuySprinkler: () => void;
  onCookMeal: (mealId: MealId) => void;
  onEatMeal: (mealId: MealId) => void;
  onSellProduce: (id: ProduceId, all?: boolean) => void;
  onSellMeal: (id: MealId) => void;
  onSellAll: () => void;
}

type DockTab = 'plantio' | 'loja' | 'cozinha' | 'mercado';

export function FarmHud({
  hud,
  onSelectTool,
  onHarvestAll,
  onSetTime,
  onToggleWeather,
  onToggleMute,
  onResetCamera,
  onResetFarm,
  onSkipTutorial,
  onBuyNextPlot,
  onBuySeed,
  onBuyCoop,
  onBuyChicken,
  onUpgradeBarn,
  onBuySprinkler,
  onCookMeal,
  onEatMeal,
  onSellProduce,
  onSellMeal,
  onSellAll,
}: FarmHudProps) {
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<DockTab>('plantio');
  const [confirmReset, setConfirmReset] = useState(false);

  const xpPct = Math.min(100, Math.round((hud.xp / Math.max(1, hud.xpForNextLevel)) * 100));
  const sellMultiplier =
    (1 + hud.sellBonusPercent / 100) *
    (hud.activeBuff?.buffType === 'venda' ? (hud.activeBuff.mealId === 'bolo' ? 1.65 : 1.4) : 1);

  const highlightShop =
    hud.tutorialStep === 'buy_wheat_seed' ||
    hud.tutorialStep === 'buy_coop' ||
    hud.tutorialStep === 'buy_chicken';
  const highlightPlant =
    hud.tutorialStep === 'plant_wheat' || hud.tutorialStep === 'plant_second_crop';
  const highlightMarketOrKitchen = hud.tutorialStep === 'sell_or_cook';

  const produceEntries = (Object.keys(PRODUCE_LABELS) as ProduceId[]).filter(
    (id) => (hud.produce[id] ?? 0) > 0
  );
  const mealEntries = RECIPES.filter((r) => (hud.meals[r.id] ?? 0) > 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Floating feedback numbers */}
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        {hud.feedbacks.map((f) => (
          <div
            key={f.id}
            className="absolute font-display text-base sm:text-lg font-bold tabular-nums -translate-x-1/2 whitespace-nowrap"
            style={{
              left: f.x,
              top: f.y,
              color: f.color,
              textShadow: '0 2px 8px rgba(0,0,0,0.85)',
            }}
          >
            {f.text}
          </div>
        ))}
      </div>

      {/* Hover tooltip */}
      {hud.hoveredPlotInfo && (
        <div
          className="pointer-events-none fixed z-15 -translate-x-1/2 -translate-y-full rounded-lg border border-white/20 px-2.5 py-1 text-center"
          style={{
            left: hud.hoveredPlotInfo.screenX,
            top: Math.max(68, hud.hoveredPlotInfo.screenY - 12),
            backgroundColor: 'rgba(15, 22, 16, 0.88)',
          }}
        >
          <div className="text-xs font-semibold text-white whitespace-nowrap">
            {hud.hoveredPlotInfo.label}
          </div>
          <div className="text-[11px] text-amber-300 whitespace-nowrap">
            {hud.hoveredPlotInfo.detail}
          </div>
        </div>
      )}

      {/* Top Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Top-left: Coins, Level/XP, Buff */}
        <div className="flex flex-col items-start gap-2">
          <div
            className="flex items-center gap-4 rounded-xl border border-white/20 px-4 py-2.5"
            style={{ backgroundColor: 'rgba(15, 22, 16, 0.84)' }}
          >
            <div className="flex items-center gap-2 font-display tabular-nums">
              <Coins className="h-5 w-5 text-amber-400" />
              <span className="text-2xl font-bold leading-none text-white">{hud.coins}</span>
            </div>

            <div className="h-6 w-px bg-white/15" aria-hidden="true" />

            <div className="flex flex-col gap-1 min-w-[88px]">
              <div className="flex items-center justify-between text-[11px] font-medium text-white/80">
                <span>Nível {hud.level}</span>
                <span className="tabular-nums text-white/60">Dia {hud.day}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-150"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>

            <div className="hidden sm:block h-6 w-px bg-white/15" aria-hidden="true" />
            <div className="hidden sm:flex items-center gap-2 text-xs text-white/75 tabular-nums whitespace-nowrap">
              <span>Terra {hud.ownedPlotCount}/{hud.totalPlotCount}</span>
              {hud.eggCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 font-semibold">
                    {hud.eggCount} {hud.eggCount === 1 ? 'ovo no chão' : 'ovos no chão'}
                  </span>
                </>
              )}
            </div>
          </div>

          {hud.activeBuff && (
            <div
              className="rounded-lg border border-emerald-400/45 px-3 py-1.5 text-xs font-semibold text-emerald-200 tabular-nums"
              style={{ backgroundColor: 'rgba(15, 22, 16, 0.88)' }}
            >
              {hud.activeBuff.name}: {hud.activeBuff.label} ({Math.ceil(hud.activeBuff.remainingSec)}s)
            </div>
          )}
        </div>

        {/* Top-center: Tutorial Banner */}
        <div className="order-3 w-full flex justify-center lg:order-2 lg:w-auto lg:flex-1">
          <TutorialBanner step={hud.tutorialStep} onSkip={onSkipTutorial} />
        </div>

        {/* Top-right: Time, Weather, Reset Camera, New Farm, Mute */}
        <div className="pointer-events-auto order-2 flex items-center gap-1.5 lg:order-3">
          <div
            className="flex items-center rounded-lg border border-white/20 p-1"
            style={{ backgroundColor: 'rgba(15, 22, 16, 0.84)' }}
            role="group"
            aria-label="Horário do dia"
          >
            <button
              type="button"
              onClick={() => onSetTime('manha')}
              title="Manhã"
              aria-label="Manhã"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                hud.timePreset === 'manha' ? 'bg-amber-400 text-slate-950' : 'text-white/75 hover:text-white'
              }`}
            >
              <Sun className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onSetTime('tarde')}
              title="Pôr do sol"
              aria-label="Pôr do sol"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                hud.timePreset === 'tarde' ? 'bg-amber-400 text-slate-950' : 'text-white/75 hover:text-white'
              }`}
            >
              <Sunrise className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onSetTime('noite')}
              title="Noite"
              aria-label="Noite"
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                hud.timePreset === 'noite' ? 'bg-amber-400 text-slate-950' : 'text-white/75 hover:text-white'
              }`}
            >
              <Moon className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleWeather}
            title={hud.weather === 'chuva' ? 'Parar chuva' : 'Chamar chuva'}
            aria-label={hud.weather === 'chuva' ? 'Parar chuva' : 'Chamar chuva'}
            className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
              hud.weather === 'chuva'
                ? 'border-sky-300 bg-sky-500/80 text-white'
                : 'border-white/20 text-white/85 hover:text-white'
            }`}
            style={
              hud.weather === 'chuva' ? undefined : { backgroundColor: 'rgba(15, 22, 16, 0.84)' }
            }
          >
            <CloudRain className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onResetCamera}
            title="Centralizar câmera"
            aria-label="Centralizar câmera"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white/85 transition-colors hover:text-white cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 22, 16, 0.84)' }}
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (confirmReset) {
                onResetFarm();
                setConfirmReset(false);
                setDockTab('plantio');
              } else {
                setConfirmReset(true);
                window.setTimeout(() => setConfirmReset(false), 3500);
              }
            }}
            title={confirmReset ? 'Clique de novo para reiniciar do zero' : 'Recomeçar fazenda do zero'}
            aria-label="Recomeçar fazenda do zero"
            className={`flex h-10 items-center justify-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              confirmReset
                ? 'border-red-400 bg-red-600/85 text-white'
                : 'border-white/20 text-white/85 hover:text-white'
            }`}
            style={confirmReset ? undefined : { backgroundColor: 'rgba(15, 22, 16, 0.84)' }}
          >
            <Trash2 className="h-4 w-4" />
            {confirmReset && <span className="whitespace-nowrap">Confirmar?</span>}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            title={hud.muted ? 'Ativar som' : 'Silenciar'}
            aria-label={hud.muted ? 'Ativar som' : 'Silenciar'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/20 text-white/85 transition-colors hover:text-white cursor-pointer"
            style={{ backgroundColor: 'rgba(15, 22, 16, 0.84)' }}
          >
            {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Transient centered notice banner */}
      {hud.noticeText && (
        <div className="pointer-events-none flex justify-center">
          <div
            className="rounded-lg border border-amber-300/45 px-4 py-2 text-sm font-semibold text-amber-200"
            style={{ backgroundColor: 'rgba(15, 22, 16, 0.92)' }}
          >
            {hud.noticeText}
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Dock */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/20 px-3.5 py-1 text-xs font-medium text-white/85 transition-colors hover:text-white cursor-pointer"
          style={{ backgroundColor: 'rgba(15, 22, 16, 0.88)' }}
        >
          {dockOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {dockOpen ? 'Ocultar barra' : 'Mostrar barra'}
        </button>

        {dockOpen && (
          <div
            className="pointer-events-auto flex w-full max-w-[960px] flex-col gap-3 rounded-xl border border-white/20 p-3"
            style={{ backgroundColor: 'rgba(15, 22, 16, 0.9)' }}
          >
            {/* Tabs row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5" role="tablist">
                {(
                  [
                    { id: 'plantio', label: 'Plantar', hl: highlightPlant },
                    { id: 'loja', label: 'Loja', hl: highlightShop },
                    { id: 'cozinha', label: 'Cozinha', hl: highlightMarketOrKitchen },
                    {
                      id: 'mercado',
                      label:
                        hud.totalInventoryItems > 0
                          ? `Mercado (${hud.totalInventoryItems})`
                          : 'Mercado',
                      hl: highlightMarketOrKitchen,
                    },
                  ] as Array<{ id: DockTab; label: string; hl: boolean }>
                ).map((tab) => {
                  const active = dockTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDockTab(tab.id)}
                      className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-slate-950'
                          : tab.hl
                            ? 'border border-amber-300 text-amber-200 hover:bg-amber-400/20'
                            : 'text-white/75 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {hud.readyCount > 0 && (
                  <button
                    type="button"
                    onClick={onHarvestAll}
                    className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 font-display text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Colher tudo ({hud.readyCount})
                  </button>
                )}
              </div>
            </div>

            {/* TAB: PLANTAR */}
            {dockTab === 'plantio' && (
              <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => onSelectTool('regar')}
                  className={`flex shrink-0 min-w-[92px] flex-col items-center justify-center gap-1 rounded-lg border px-3 py-2 transition-colors cursor-pointer ${
                    hud.activeTool === 'regar'
                      ? 'border-sky-300 bg-sky-500/30 text-white'
                      : 'border-white/15 bg-white/5 text-white/80 hover:border-white/35'
                  }`}
                >
                  <Droplets className="h-4 w-4 text-sky-300" />
                  <span className="text-xs font-semibold whitespace-nowrap">Regar</span>
                  <span className="text-[11px] text-white/60 whitespace-nowrap tabular-nums">
                    {hud.dryPlantedCount > 0 ? `${hud.dryPlantedCount} secos` : '2× rápido'}
                  </span>
                </button>

                {CROPS.map((crop) => {
                  const active = hud.activeTool === crop.id;
                  const count = hud.seeds[crop.id] ?? 0;
                  const locked = hud.level < crop.unlockLevel;
                  return (
                    <button
                      key={crop.id}
                      type="button"
                      onClick={() => {
                        if (count === 0 && !locked) {
                          setDockTab('loja');
                        } else {
                          onSelectTool(crop.id);
                        }
                      }}
                      className={`flex flex-1 min-w-[116px] flex-col items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-amber-300 bg-amber-400/20 text-white'
                          : 'border-white/15 bg-white/5 text-white/85 hover:border-white/35'
                      } ${locked ? 'opacity-50' : ''}`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-xs font-semibold whitespace-nowrap">{crop.name}</span>
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: crop.color }}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="mt-1 flex w-full items-center justify-between text-[11px] tabular-nums whitespace-nowrap">
                        {locked ? (
                          <span className="text-amber-300">Nível {crop.unlockLevel}</span>
                        ) : count > 0 ? (
                          <span className="text-emerald-300 font-semibold">{count} no estoque</span>
                        ) : (
                          <span className="text-white/55">Ir à Loja</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB: LOJA (Sementes + Terra + Galinheiro + Galinha + Celeiro + Irrigador) */}
            {dockTab === 'loja' && (
              <div className="flex flex-col gap-2.5">
                {/* Sementes row */}
                <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5">
                  {CROPS.map((crop) => {
                    const locked = hud.level < crop.unlockLevel;
                    const canAfford = hud.coins >= crop.cost;
                    return (
                      <button
                        key={crop.id}
                        type="button"
                        disabled={locked}
                        onClick={() => onBuySeed(crop.id, 1)}
                        className={`flex flex-1 min-w-[126px] flex-col items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-default ${
                          hud.tutorialStep === 'buy_wheat_seed' && crop.id === 'trigo'
                            ? 'border-amber-300 bg-amber-400/20'
                            : 'border-white/15 bg-white/5 hover:border-white/35'
                        } ${locked ? 'opacity-50' : ''}`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white whitespace-nowrap">
                            {crop.name}
                          </span>
                          <span className="text-[11px] text-white/60 tabular-nums">
                            ({hud.seeds[crop.id] ?? 0})
                          </span>
                        </div>
                        <div className="mt-1 flex w-full items-center justify-between text-[11px] tabular-nums whitespace-nowrap">
                          {locked ? (
                            <span className="text-amber-300">Nível {crop.unlockLevel}</span>
                          ) : (
                            <>
                              <span className={canAfford ? 'text-amber-300 font-semibold' : 'text-red-300'}>
                                Comprar {crop.cost}m
                              </span>
                              <span className="text-emerald-300">+{crop.sellPrice}m</span>
                            </>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Estrutura & Animais row */}
                <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
                  <button
                    type="button"
                    disabled={hud.ownedPlotCount >= hud.totalPlotCount}
                    onClick={onBuyNextPlot}
                    className="flex flex-col items-start justify-between rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-left transition-colors hover:border-white/35 disabled:opacity-50 cursor-pointer disabled:cursor-default"
                  >
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      Canteiro ({hud.ownedPlotCount}/{hud.totalPlotCount})
                    </span>
                    <span className="mt-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                      {hud.ownedPlotCount >= hud.totalPlotCount ? 'Completo' : `${hud.nextPlotCost}m`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={hud.hasCoop}
                    onClick={onBuyCoop}
                    className={`flex flex-col items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-55 cursor-pointer disabled:cursor-default ${
                      hud.tutorialStep === 'buy_coop' && !hud.hasCoop
                        ? 'border-amber-300 bg-amber-400/20'
                        : 'border-white/15 bg-white/5 hover:border-white/35'
                    }`}
                  >
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      Galinheiro
                    </span>
                    <span className="mt-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                      {hud.hasCoop ? 'Construído' : `${hud.coopCost}m`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!hud.hasCoop || hud.chickenCount >= hud.maxChickens}
                    onClick={onBuyChicken}
                    className={`flex flex-col items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-default ${
                      hud.tutorialStep === 'buy_chicken' && hud.hasCoop
                        ? 'border-amber-300 bg-amber-400/20'
                        : 'border-white/15 bg-white/5 hover:border-white/35'
                    }`}
                  >
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      Galinha ({hud.chickenCount}/{hud.maxChickens})
                    </span>
                    <span className="mt-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                      {!hud.hasCoop
                        ? 'Requer galinheiro'
                        : hud.chickenCount >= hud.maxChickens
                          ? 'Máximo'
                          : `${hud.chickenCost}m`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={hud.barnLevel >= hud.maxBarnLevel}
                    onClick={onUpgradeBarn}
                    className="flex flex-col items-start justify-between rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-left transition-colors hover:border-white/35 disabled:opacity-50 cursor-pointer disabled:cursor-default"
                  >
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      Celeiro Nv.{hud.barnLevel}
                    </span>
                    <span className="mt-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                      {hud.barnLevel >= hud.maxBarnLevel
                        ? 'Máximo'
                        : `${hud.barnUpgradeCost}m (+25% venda)`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={hud.hasSprinkler}
                    onClick={onBuySprinkler}
                    className="flex flex-col items-start justify-between rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-left transition-colors hover:border-white/35 disabled:opacity-50 cursor-pointer disabled:cursor-default"
                  >
                    <span className="text-xs font-semibold text-white whitespace-nowrap">
                      Irrigador auto
                    </span>
                    <span className="mt-0.5 text-[11px] font-bold text-amber-300 tabular-nums">
                      {hud.hasSprinkler ? 'Ativo' : `${hud.sprinklerCost}m`}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB: COZINHA */}
            {dockTab === 'cozinha' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {RECIPES.map((r) => {
                  const canCook = Object.entries(r.ingredients).every(
                    ([pid, need]) => (hud.produce[pid as ProduceId] ?? 0) >= (need ?? 0)
                  );
                  const madeQty = hud.meals[r.id] ?? 0;
                  const ingText = Object.entries(r.ingredients)
                    .map(
                      ([pid, qty]) =>
                        `${qty} ${PRODUCE_LABELS[pid as ProduceId].name} (${hud.produce[pid as ProduceId] ?? 0})`
                    )
                    .join(' + ');

                  return (
                    <div
                      key={r.id}
                      className="flex flex-col justify-between gap-2 rounded-lg border border-white/15 bg-white/5 p-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{r.name}</span>
                          {madeQty > 0 && (
                            <span className="text-[11px] font-semibold text-amber-300 tabular-nums">
                              {madeQty} pronto
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-white/65">{ingText}</div>
                        <div className="mt-0.5 text-[11px] text-emerald-300">{r.buffLabel}</div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!canCook}
                          onClick={() => onCookMeal(r.id)}
                          className="flex-1 rounded-md bg-amber-400 px-2 py-1.5 text-[11px] font-bold text-slate-950 transition-colors hover:bg-amber-300 disabled:bg-white/10 disabled:text-white/40 cursor-pointer disabled:cursor-default"
                        >
                          Cozinhar
                        </button>
                        {madeQty > 0 && (
                          <button
                            type="button"
                            onClick={() => onEatMeal(r.id)}
                            className="rounded-md border border-emerald-400/50 bg-emerald-500/20 px-2 py-1.5 text-[11px] font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/35 cursor-pointer"
                          >
                            Usar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* TAB: MERCADO */}
            {dockTab === 'mercado' && (
              <div className="flex flex-col gap-2">
                {produceEntries.length === 0 && mealEntries.length === 0 ? (
                  <div className="py-3 text-center text-xs text-white/60">
                    Seu estoque está vazio. Colha plantas ou colete ovos para vender no Mercado!
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      {produceEntries.map((pid) => {
                        const qty = hud.produce[pid];
                        const info = PRODUCE_LABELS[pid];
                        const unitPrice = Math.round(info.sellPrice * sellMultiplier);
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => onSellProduce(pid, false)}
                            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-white transition-colors hover:border-amber-300 cursor-pointer"
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: info.color }}
                              aria-hidden="true"
                            />
                            <span className="font-semibold">
                              {info.name} ({qty})
                            </span>
                            <span className="font-display font-bold text-amber-300 tabular-nums">
                              +{unitPrice}m
                            </span>
                          </button>
                        );
                      })}

                      {mealEntries.map((r) => {
                        const qty = hud.meals[r.id];
                        const unitPrice = Math.round(r.sellPrice * sellMultiplier);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => onSellMeal(r.id)}
                            className="inline-flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs text-white transition-colors hover:border-amber-300 cursor-pointer"
                          >
                            <span className="font-semibold">
                              {r.name} ({qty})
                            </span>
                            <span className="font-display font-bold text-amber-300 tabular-nums">
                              +{unitPrice}m
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-white/60">
                        Clique em um item para vender 1 unidade
                        {hud.sellBonusPercent > 0 ? ` · Bônus do celeiro +${hud.sellBonusPercent}%` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={onSellAll}
                        className="rounded-lg bg-emerald-500 px-3.5 py-1.5 font-display text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
                      >
                        Vender tudo
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
