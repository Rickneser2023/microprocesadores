import type { Mnemonic } from './instructionSet';

export type CpuPhase = 'fetch-opcode' | 'fetch-operand' | 'execute' | 'halted';

export interface CpuFlags {
  zero: boolean;
  carry: boolean;
}

export interface CurrentInstruction {
  address: number;
  opcode: number;
  mnemonic: Mnemonic | 'UNK';
  operand?: number;
}

export interface CpuState {
  memory: number[];
  a: number;
  b: number;
  pc: number;
  ir: number;
  operand: number | null;
  flags: CpuFlags;
  phase: CpuPhase;
  halted: boolean;
  cycles: number;
  currentInstruction: CurrentInstruction | null;
  lastBus: number | null;
  output: number[];
  trace: string[];
  programName: string;
}

export interface ListingLine {
  lineNumber: number;
  address: number | null;
  cells: number[];
  text: string;
  label?: string;
  kind: 'instruction' | 'data' | 'directive' | 'empty';
}

export interface AssemblyResult {
  memory: number[];
  listing: ListingLine[];
  labels: Record<string, number>;
  errors: string[];
}

export interface ProgramSource {
  id: string;
  name: string;
  description: string;
  source: string;
}
