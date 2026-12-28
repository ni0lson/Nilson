import { useCallback, useEffect, useRef, useState } from 'react';
import { FarmHud } from './components/FarmHud';
import { FarmTitle } from './components/FarmTitle';
import { FarmEngine } from './game/engine';
import { CropId, HudSnapshot, MealId, ProduceId, TimePreset, ToolId } from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FarmEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new FarmEngine(el, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onContextLost: (lost) => setContextLost(lost),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => engineRef.current?.startGame(), []);
  const handleSelectTool = useCallback((tool: ToolId) => engineRef.current?.setTool(tool), []);
  const handleHarvestAll = useCallback(() => engineRef.current?.harvestAllReady(), []);
  const handleSetTime = useCallback((preset: TimePreset) => engineRef.current?.setTimePreset(preset), []);
  const handleToggleWeather = useCallback(() => engineRef.current?.toggleWeather(), []);
  const handleToggleMute = useCallback(() => engineRef.current?.toggleMute(), []);
  const handleResetCamera = useCallback(() => engineRef.current?.resetCamera(), []);
  const handleResetFarm = useCallback(() => engineRef.current?.resetFarm(), []);
  const handleSkipTutorial = useCallback(() => engineRef.current?.skipTutorial(), []);
  const handleBuyNextPlot = useCallback(() => engineRef.current?.buyNextPlot(), []);
  const handleBuySeed = useCallback((cropId: CropId, qty = 1) => engineRef.current?.buySeed(cropId, qty), []);
  const handleBuyCoop = useCallback(() => engineRef.current?.buyCoop(), []);
  const handleBuyChicken = useCallback(() => engineRef.current?.buyChicken(), []);
  const handleUpgradeBarn = useCallback(() => engineRef.current?.upgradeBarn(), []);
  const handleBuySprinkler = useCallback(() => engineRef.current?.buySprinkler(), []);
  const handleCookMeal = useCallback((mealId: MealId) => engineRef.current?.cookMeal(mealId), []);
  const handleEatMeal = useCallback((mealId: MealId) => engineRef.current?.eatMeal(mealId), []);
  const handleSellProduce = useCallback((id: ProduceId, all = false) => engineRef.current?.sellProduce(id, all), []);
  const handleSellMeal = useCallback((id: MealId) => engineRef.current?.sellMeal(id), []);
  const handleSellAll = useCallback(() => engineRef.current?.sellAllInventory(), []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1a2419]">
      {/* Isolated WebGL canvas host */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {contextLost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 text-center"
          style={{ backgroundColor: 'rgba(15, 22, 16, 0.92)' }}
        >
          <div className="max-w-sm rounded-xl border border-white/15 bg-slate-900 p-6">
            <h2 className="font-display text-2xl font-bold text-white">Vídeo reiniciando</h2>
            <p className="mt-2 text-sm text-white/70">
              O contexto gráfico 3D foi interrompido. Recarregue a página se a fazenda não voltar em instantes.
            </p>
          </div>
        </div>
      )}

      {hud && !hud.started && (
        <FarmTitle
          muted={hud.muted}
          level={hud.level}
          day={hud.day}
          onToggleMute={handleToggleMute}
          onStart={handleStart}
        />
      )}

      {hud && hud.started && (
        <FarmHud
          hud={hud}
          onSelectTool={handleSelectTool}
          onHarvestAll={handleHarvestAll}
          onSetTime={handleSetTime}
          onToggleWeather={handleToggleWeather}
          onToggleMute={handleToggleMute}
          onResetCamera={handleResetCamera}
          onResetFarm={handleResetFarm}
          onSkipTutorial={handleSkipTutorial}
          onBuyNextPlot={handleBuyNextPlot}
          onBuySeed={handleBuySeed}
          onBuyCoop={handleBuyCoop}
          onBuyChicken={handleBuyChicken}
          onUpgradeBarn={handleUpgradeBarn}
          onBuySprinkler={handleBuySprinkler}
          onCookMeal={handleCookMeal}
          onEatMeal={handleEatMeal}
          onSellProduce={handleSellProduce}
          onSellMeal={handleSellMeal}
          onSellAll={handleSellAll}
        />
      )}
    </div>
  );
}
