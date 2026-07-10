import { toHex } from '../core/cpu/utils';

interface MemoryGridProps {
  memory: number[];
  pc: number;
  operand: number | null;
  activeInstruction: number | null;
}

export function MemoryGrid({ memory, pc, operand, activeInstruction }: MemoryGridProps) {
  return (
    <div className="memory-grid" aria-label="Memoria de 16 celdas">
      {memory.map((value, index) => {
        const isPc = index === pc;
        const isOperand = index === operand;
        const isInstruction = index === activeInstruction;
        const className = [
          'memory-cell',
          isPc ? 'memory-cell--pc' : '',
          isOperand ? 'memory-cell--operand' : '',
          isInstruction ? 'memory-cell--instruction' : '',
        ]
          .filter(Boolean)
          .join(' ');

        return (
          <article className={className} key={index}>
            <span className="memory-cell__address">0x{toHex(index)}</span>
            <strong className="memory-cell__value">0x{toHex(value)}</strong>
          </article>
        );
      })}
    </div>
  );
}
