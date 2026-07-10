import { mnemonicFromOpcode, requiresOperand } from './instructionSet';
import { clampNibble, toHex } from './utils';
import type { AssemblyResult, CpuState, CurrentInstruction } from './types';

function makeTraceEntry(message: string): string {
  return message;
}

function updateArithmeticFlags(state: CpuState, value: number, carry: boolean): void {
  state.flags.zero = clampNibble(value) === 0;
  state.flags.carry = carry;
}

function setRegisterA(state: CpuState, value: number): void {
  state.a = clampNibble(value);
  state.flags.zero = state.a === 0;
}

function setRegisterB(state: CpuState, value: number): void {
  state.b = clampNibble(value);
}

function pushTrace(state: CpuState, message: string): void {
  state.trace = [makeTraceEntry(message), ...state.trace].slice(0, 10);
}

function createInstruction(state: CpuState, opcode: number, address: number): CurrentInstruction {
  return {
    address,
    opcode,
    mnemonic: mnemonicFromOpcode(opcode),
  };
}

export function createCpuState(assembly: AssemblyResult, programName: string): CpuState {
  return {
    memory: [...assembly.memory],
    a: 0,
    b: 0,
    pc: 0,
    ir: 0,
    operand: null,
    flags: {
      zero: true,
      carry: false,
    },
    phase: 'fetch-opcode',
    halted: false,
    cycles: 0,
    currentInstruction: null,
    lastBus: null,
    output: [],
    trace: [],
    programName,
  };
}

export function restartCpu(state: CpuState): CpuState {
  return createCpuState(
    {
      memory: [...state.memory],
      listing: [],
      labels: {},
      errors: [],
    },
    state.programName,
  );
}

export function stepCpu(state: CpuState): CpuState {
  if (state.halted || state.phase === 'halted') {
    return state;
  }

  const next: CpuState = {
    ...state,
    memory: [...state.memory],
    flags: { ...state.flags },
    output: [...state.output],
    trace: [...state.trace],
  };

  next.cycles += 1;

  if (next.phase === 'fetch-opcode') {
    const address = next.pc & 0xf;
    const opcode = next.memory[address] & 0xf;
    next.ir = opcode;
    next.lastBus = opcode;
    next.currentInstruction = createInstruction(next, opcode, address);
    next.pc = (next.pc + 1) & 0xf;
    const mnemonic = mnemonicFromOpcode(opcode);
    pushTrace(next, `FETCH @${toHex(address)} => ${mnemonic}`);
    next.phase =
      mnemonic !== 'UNK' && requiresOperand(mnemonic) ? 'fetch-operand' : 'execute';
    return next;
  }

  if (next.phase === 'fetch-operand') {
    const address = next.pc & 0xf;
    const operand = next.memory[address] & 0xf;
    next.operand = operand;
    next.lastBus = operand;
    if (next.currentInstruction) {
      next.currentInstruction.operand = operand;
    }
    next.pc = (next.pc + 1) & 0xf;
    pushTrace(next, `OPERAND @${toHex(address)} => 0x${toHex(operand)}`);
    next.phase = 'execute';
    return next;
  }

  if (next.phase === 'execute' && next.currentInstruction) {
    const { mnemonic, operand, address } = next.currentInstruction;
    const op = operand ?? 0;
    const beforeA = next.a;
    const beforeB = next.b;

    switch (mnemonic) {
      case 'NOP':
        pushTrace(next, `EXEC ${toHex(address)}: NOP`);
        break;
      case 'LDI_A':
        setRegisterA(next, op);
        pushTrace(next, `EXEC ${toHex(address)}: A <= 0x${toHex(op)}`);
        break;
      case 'LDI_B':
        setRegisterB(next, op);
        pushTrace(next, `EXEC ${toHex(address)}: B <= 0x${toHex(op)}`);
        break;
      case 'ADD': {
        const result = next.a + next.b;
        setRegisterA(next, result);
        updateArithmeticFlags(next, result, result > 0xf);
        pushTrace(next, `EXEC ${toHex(address)}: A = ${toHex(beforeA)} + ${toHex(beforeB)} => ${toHex(next.a)}`);
        break;
      }
      case 'SUB': {
        const result = next.a - next.b;
        const wrapped = (result + 16) & 0xf;
        next.a = wrapped;
        updateArithmeticFlags(next, wrapped, beforeA >= beforeB);
        pushTrace(next, `EXEC ${toHex(address)}: A = ${toHex(beforeA)} - ${toHex(beforeB)} => ${toHex(next.a)}`);
        break;
      }
      case 'STA':
        next.memory[op] = next.a;
        next.lastBus = next.a;
        pushTrace(next, `EXEC ${toHex(address)}: M[${toHex(op)}] <= ${toHex(next.a)}`);
        break;
      case 'LDA':
        setRegisterA(next, next.memory[op] & 0xf);
        next.lastBus = next.a;
        pushTrace(next, `EXEC ${toHex(address)}: A <= M[${toHex(op)}] (${toHex(next.a)})`);
        break;
      case 'JMP':
        next.pc = op & 0xf;
        pushTrace(next, `EXEC ${toHex(address)}: PC <= ${toHex(op)}`);
        break;
      case 'JZ':
        if (next.flags.zero) {
          next.pc = op & 0xf;
          pushTrace(next, `EXEC ${toHex(address)}: Z=1, jump to ${toHex(op)}`);
        } else {
          pushTrace(next, `EXEC ${toHex(address)}: Z=0, no jump`);
        }
        break;
      case 'INC':
        next.a = (next.a + 1) & 0xf;
        updateArithmeticFlags(next, next.a, beforeA === 0xf);
        pushTrace(next, `EXEC ${toHex(address)}: A++ => ${toHex(next.a)}`);
        break;
      case 'DEC':
        next.a = (next.a - 1 + 16) & 0xf;
        updateArithmeticFlags(next, next.a, beforeA > 0);
        pushTrace(next, `EXEC ${toHex(address)}: A-- => ${toHex(next.a)}`);
        break;
      case 'OUT':
        next.output = [next.a, ...next.output].slice(0, 8);
        next.lastBus = next.a;
        pushTrace(next, `EXEC ${toHex(address)}: OUT <= ${toHex(next.a)}`);
        break;
      case 'LDB':
        setRegisterB(next, next.memory[op] & 0xf);
        next.lastBus = next.b;
        pushTrace(next, `EXEC ${toHex(address)}: B <= M[${toHex(op)}] (${toHex(next.b)})`);
        break;
      case 'CMP':
        next.flags.zero = next.a === next.b;
        next.flags.carry = next.a >= next.b;
        pushTrace(next, `EXEC ${toHex(address)}: CMP ${toHex(next.a)} vs ${toHex(next.b)}`);
        break;
      case 'HLT':
        next.halted = true;
        next.phase = 'halted';
        pushTrace(next, `EXEC ${toHex(address)}: HLT`);
        return next;
      default:
        pushTrace(next, `EXEC ${toHex(address)}: unknown opcode 0x${toHex(next.ir)}`);
        break;
    }

    next.operand = null;
    next.phase = 'fetch-opcode';
    return next;
  }

  return next;
}

export function advanceInstruction(state: CpuState): CpuState {
  if (state.halted || state.phase === 'halted') {
    return state;
  }

  let next = state;
  const startingCycles = state.cycles;

  for (let index = 0; index < 8; index += 1) {
    next = stepCpu(next);
    if (next.halted || next.phase === 'halted') {
      return next;
    }
    if (next.phase === 'fetch-opcode' && next.cycles > startingCycles) {
      return next;
    }
  }

  return next;
}

export function isOperandInstruction(opcode: number): boolean {
  const mnemonic = mnemonicFromOpcode(opcode);
  return mnemonic !== 'UNK' && requiresOperand(mnemonic);
}
