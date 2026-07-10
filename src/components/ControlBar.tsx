interface ControlBarProps {
  isRunning: boolean;
  canRun: boolean;
  speed: number;
  onToggleRun: () => void;
  onStep: () => void;
  onStepInstruction: () => void;
  onReset: () => void;
  onLoad: () => void;
  onSpeedChange: (value: number) => void;
}

export function ControlBar({
  isRunning,
  canRun,
  speed,
  onToggleRun,
  onStep,
  onStepInstruction,
  onReset,
  onLoad,
  onSpeedChange,
}: ControlBarProps) {
  return (
    <div className="controls">
      <div className="controls__buttons">
        <button className="btn btn--primary" type="button" onClick={onToggleRun} disabled={!canRun}>
          {isRunning ? 'Pausar' : 'Ejecutar'}
        </button>
        <button className="btn" type="button" onClick={onStep} disabled={!canRun}>
          Paso micro
        </button>
        <button className="btn" type="button" onClick={onStepInstruction} disabled={!canRun}>
          Paso instrucción
        </button>
        <button className="btn btn--ghost" type="button" onClick={onLoad}>
          Cargar programa
        </button>
        <button className="btn btn--ghost" type="button" onClick={onReset}>
          Reiniciar
        </button>
      </div>

      <label className="speed">
        <span>Velocidad</span>
        <input
          type="range"
          min={120}
          max={1200}
          step={20}
          value={speed}
          onChange={(event) => onSpeedChange(Number(event.target.value))}
        />
        <strong>{speed} ms</strong>
      </label>
    </div>
  );
}
