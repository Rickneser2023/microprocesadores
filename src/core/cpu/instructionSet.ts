export type Mnemonic =
  | 'NOP'
  | 'LDI_A'
  | 'LDI_B'
  | 'ADD'
  | 'SUB'
  | 'STA'
  | 'LDA'
  | 'JMP'
  | 'JZ'
  | 'INC'
  | 'DEC'
  | 'OUT'
  | 'LDB'
  | 'CMP'
  | 'HLT';

export interface InstructionDefinition {
  mnemonic: Mnemonic;
  opcode: number;
  description: string;
  operand?: 'none' | 'nibble';
}

export const instructionDefinitions: InstructionDefinition[] = [
  { mnemonic: 'NOP', opcode: 0x0, description: 'No operation.' },
  { mnemonic: 'LDI_A', opcode: 0x1, description: 'Load an immediate nibble into register A.', operand: 'nibble' },
  { mnemonic: 'LDI_B', opcode: 0x2, description: 'Load an immediate nibble into register B.', operand: 'nibble' },
  { mnemonic: 'ADD', opcode: 0x3, description: 'Add B to A and keep the result in A.' },
  { mnemonic: 'SUB', opcode: 0x4, description: 'Subtract B from A and keep the result in A.' },
  { mnemonic: 'STA', opcode: 0x5, description: 'Store register A into memory.', operand: 'nibble' },
  { mnemonic: 'LDA', opcode: 0x6, description: 'Load register A from memory.', operand: 'nibble' },
  { mnemonic: 'JMP', opcode: 0x7, description: 'Jump to an absolute memory address.', operand: 'nibble' },
  { mnemonic: 'JZ', opcode: 0x8, description: 'Jump if the zero flag is set.', operand: 'nibble' },
  { mnemonic: 'INC', opcode: 0x9, description: 'Increment register A.' },
  { mnemonic: 'DEC', opcode: 0xa, description: 'Decrement register A.' },
  { mnemonic: 'OUT', opcode: 0xb, description: 'Send register A to the output port.' },
  { mnemonic: 'LDB', opcode: 0xc, description: 'Load register B from memory.', operand: 'nibble' },
  { mnemonic: 'CMP', opcode: 0xd, description: 'Compare A and B, updating flags.' },
  { mnemonic: 'HLT', opcode: 0xf, description: 'Halt the CPU.' },
];

export const instructionByMnemonic = Object.fromEntries(
  instructionDefinitions.map((definition) => [definition.mnemonic, definition]),
) as Record<Mnemonic, InstructionDefinition>;

export const instructionByOpcode = Object.fromEntries(
  instructionDefinitions.map((definition) => [definition.opcode, definition]),
) as Record<number, InstructionDefinition | undefined>;

export function requiresOperand(mnemonic: Mnemonic): boolean {
  return instructionByMnemonic[mnemonic].operand === 'nibble';
}

export function mnemonicFromOpcode(opcode: number): Mnemonic | 'UNK' {
  return instructionByOpcode[opcode]?.mnemonic ?? 'UNK';
}
