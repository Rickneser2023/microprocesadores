import { useEffect, useMemo, useState } from 'react';
import { ControlBar } from './components/ControlBar';
import { ListingView } from './components/ListingView';
import { MemoryGrid } from './components/MemoryGrid';
import { MetricGrid } from './components/MetricGrid';
import { Panel } from './components/Panel';
import { assembleSource } from './core/cpu/assembler';
import { advanceInstruction, createCpuState, stepCpu } from './core/cpu/machine';
import { examplePrograms } from './core/cpu/programs';
import { instructionByOpcode } from './core/cpu/instructionSet';
import { toBinary, toHex } from './core/cpu/utils';

const initialProgram = examplePrograms[0];
const initialAssembly = assembleSource(initialProgram.source);

function formatInstructionText(opcode: number, operand: number | null): string {
  const definition = instructionByOpcode[opcode];
  if (!definition) {
    return `0x${toHex(opcode)}`;
  }
  if (definition.operand === 'nibble') {
    return `${definition.mnemonic} ${operand === null ? '--' : `0x${toHex(operand)}`}`;
  }
  return definition.mnemonic;
}

function App() {
  const [source, setSource] = useState(initialProgram.source);
  const [selectedProgramId, setSelectedProgramId] = useState(initialProgram.id);
  const [assembly, setAssembly] = useState(initialAssembly);
  const [cpu, setCpu] = useState(() => createCpuState(initialAssembly, initialProgram.name));
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(420);
  const [statusMessage, setStatusMessage] = useState(
    'Selecciona un programa de ejemplo o escribe el tuyo en el editor.',
  );
  const previewAssembly = useMemo(() => assembleSource(source), [source]);

  const activeInstructionAddress = cpu.currentInstruction?.address ?? null;
  const activeOperandAddress = cpu.phase === 'fetch-operand' ? cpu.pc : null;

  const selectedProgram = useMemo(
    () => examplePrograms.find((program) => program.id === selectedProgramId) ?? initialProgram,
    [selectedProgramId],
  );

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const timer = window.setInterval(() => {
      setCpu((current) => {
        const next = stepCpu(current);
        if (next.halted) {
          setIsRunning(false);
        }
        return next;
      });
    }, speed);

    return () => window.clearInterval(timer);
  }, [isRunning, speed]);

  function loadProgram(nextSource = source, nextProgramName = selectedProgram.name) {
    const nextAssembly = assembleSource(nextSource);

    if (nextAssembly.errors.length > 0) {
      setStatusMessage('Hay errores de ensamblado. Corrige el código antes de ejecutar.');
      setIsRunning(false);
      return;
    }

    setAssembly(nextAssembly);
    setCpu(createCpuState(nextAssembly, nextProgramName));
    setStatusMessage(`Programa "${nextProgramName}" cargado con éxito.`);
    setIsRunning(false);
  }

  function handleProgramChange(programId: string) {
    const nextProgram = examplePrograms.find((program) => program.id === programId) ?? initialProgram;
    setSelectedProgramId(nextProgram.id);
    setSource(nextProgram.source);
    loadProgram(nextProgram.source, nextProgram.name);
  }

  function handleReset() {
    setCpu(createCpuState(assembly, selectedProgram.name));
    setIsRunning(false);
    setStatusMessage(`CPU reiniciada con "${selectedProgram.name}".`);
  }

  function handleToggleRun() {
    if (cpu.halted) {
      return;
    }
    setIsRunning((current) => {
      const nextRunning = !current;
      setStatusMessage(nextRunning ? 'Ejecutando en el navegador.' : 'Ejecución en pausa.');
      return nextRunning;
    });
  }

  function handleStepMicro() {
    setCpu((current) => {
      const next = stepCpu(current);
      if (next.halted) {
        setIsRunning(false);
      }
      return next;
    });
  }

  function handleStepInstruction() {
    setCpu((current) => {
      const next = advanceInstruction(current);
      if (next.halted) {
        setIsRunning(false);
      }
      return next;
    });
  }

  const metrics = [
    { label: 'A', value: `0x${toHex(cpu.a)}`, hint: `bin ${toBinary(cpu.a)}` },
    { label: 'B', value: `0x${toHex(cpu.b)}`, hint: `bin ${toBinary(cpu.b)}` },
    { label: 'PC', value: `0x${toHex(cpu.pc)}`, hint: 'puntero de programa' },
    { label: 'IR', value: `0x${toHex(cpu.ir)}`, hint: formatInstructionText(cpu.ir, cpu.currentInstruction?.operand ?? cpu.operand) },
    { label: 'Operand', value: cpu.operand === null ? '—' : `0x${toHex(cpu.operand)}`, hint: 'dato inmediato o dirección' },
    { label: 'Flags', value: `Z=${cpu.flags.zero ? '1' : '0'}  C=${cpu.flags.carry ? '1' : '0'}`, hint: cpu.halted ? 'CPU detenida' : cpu.phase.toUpperCase() },
    { label: 'Cycles', value: cpu.cycles.toString(), hint: 'microciclos ejecutados' },
    { label: 'Bus', value: cpu.lastBus === null ? '—' : `0x${toHex(cpu.lastBus)}`, hint: 'último valor en el bus' },
  ];

  return (
    <main className="app-shell">
      <div className="ambient ambient--left" />
      <div className="ambient ambient--right" />

      <header className="hero">
        <div>
          <p className="hero__eyebrow">Simulador educativo en navegador</p>
          <h1>Microprocesador virtual de 4 bits</h1>
          <p className="hero__copy">
            Una CPU completa y visual: registros, memoria, banderas, ciclo de ejecución y programa ensamblado.
          </p>
        </div>
        <div className="hero__status">
          <span className={`status-dot ${cpu.halted ? 'status-dot--halted' : isRunning ? 'status-dot--running' : ''}`} />
          <span>{cpu.halted ? 'HALT' : isRunning ? 'RUNNING' : 'READY'}</span>
        </div>
      </header>

      <section className="toolbar">
        <ControlBar
          isRunning={isRunning}
          canRun={!cpu.halted}
          speed={speed}
          onToggleRun={handleToggleRun}
          onStep={handleStepMicro}
          onStepInstruction={handleStepInstruction}
          onReset={handleReset}
          onLoad={() => loadProgram()}
          onSpeedChange={setSpeed}
        />
      </section>

      <section className="layout">
        <div className="column column--wide">
          <Panel
            title="Editor de programa"
            subtitle="Lenguaje ensamblador 4-bit"
            actions={
              <select
                className="select"
                value={selectedProgramId}
                onChange={(event) => handleProgramChange(event.target.value)}
              >
                {examplePrograms.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.name}
                  </option>
                ))}
              </select>
            }
          >
            <div className="editor">
              <textarea
                className="editor__input"
                value={source}
                spellCheck={false}
                onChange={(event) => setSource(event.target.value)}
              />
              <div className="editor__meta">
                <p>{selectedProgram.description}</p>
                <button className="btn btn--primary" type="button" onClick={() => loadProgram()}>
                  Ensamblar y cargar
                </button>
              </div>
              {previewAssembly.errors.length > 0 ? (
                <div className="error-box">
                  <strong>Errores de ensamblado</strong>
                  <ul>
                    {previewAssembly.errors.map((error) => (
                      <li key={error}>{error}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel title="CPU" subtitle="Estado del procesador">
            <MetricGrid items={metrics} />

            <div className="pipeline">
              {[
                { key: 'fetch-opcode', label: 'Fetch opcode' },
                { key: 'fetch-operand', label: 'Fetch operand' },
                { key: 'execute', label: 'Execute' },
              ].map((stage) => {
                const active = cpu.phase === stage.key;
                return (
                  <div className={`pipeline__stage ${active ? 'pipeline__stage--active' : ''}`} key={stage.key}>
                    <span>{stage.label}</span>
                    <strong>{active ? 'activo' : 'espera'}</strong>
                  </div>
                );
              })}
            </div>

            <div className="signal-rail">
              <div>
                <span>Instrucción</span>
                <strong>{cpu.currentInstruction ? formatInstructionText(cpu.currentInstruction.opcode, cpu.currentInstruction.operand ?? null) : '—'}</strong>
              </div>
              <div>
                <span>Dirección activa</span>
                <strong>{activeInstructionAddress === null ? '—' : `0x${toHex(activeInstructionAddress)}`}</strong>
              </div>
              <div>
                <span>Última bandera Z</span>
                <strong>{cpu.flags.zero ? '1' : '0'}</strong>
              </div>
            </div>
          </Panel>
        </div>

        <div className="column">
          <Panel title="Memoria" subtitle="16 celdas de 4 bits">
            <MemoryGrid
              memory={cpu.memory}
              pc={cpu.pc}
              operand={activeOperandAddress}
              activeInstruction={activeInstructionAddress}
            />
          </Panel>

          <Panel title="Listing" subtitle="Código ensamblado">
            <ListingView listing={previewAssembly.listing} activeAddress={activeInstructionAddress} />
          </Panel>

          <Panel title="Salida y traza" subtitle="Observabilidad del ciclo">
            <div className="output">
              <div className="output__card">
                <span>Salida acumulada</span>
                <strong>
                  {cpu.output.length > 0 ? cpu.output.map((value) => `0x${toHex(value)}`).join(' · ') : 'Vacía'}
                </strong>
              </div>
              <div className="output__card">
                <span>Mensaje de sistema</span>
                <strong>{statusMessage}</strong>
              </div>
            </div>

            <div className="trace">
              {cpu.trace.length > 0 ? (
                cpu.trace.map((entry, index) => (
                  <div className="trace__row" key={`${entry}-${index}`}>
                    <span>{String(cpu.cycles - index).padStart(2, '0')}</span>
                    <code>{entry}</code>
                  </div>
                ))
              ) : (
                <p className="trace__empty">Todavía no hay eventos. Ejecuta el programa para ver el flujo interno.</p>
              )}
            </div>
          </Panel>
        </div>
      </section>
    </main>
  );
}

export default App;
