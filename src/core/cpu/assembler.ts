import { instructionByMnemonic, requiresOperand, type Mnemonic } from './instructionSet';
import { clampNibble, isLabelToken, stripInlineComment } from './utils';
import type { AssemblyResult, ListingLine } from './types';

interface ParsedLine {
  lineNumber: number;
  label?: string;
  mnemonic?: Mnemonic | 'DAT' | 'ORG';
  operand?: string;
  raw: string;
  invalid?: string;
}

const mnemonicAliases: Record<string, Mnemonic> = {
  LDI: 'LDI_A',
  LDAA: 'LDI_A',
  LDIA: 'LDI_A',
  LDIB: 'LDI_B',
};

function normalizeMnemonic(rawMnemonic: string, operandParts: string[]): {
  mnemonic: string;
  operandParts: string[];
} {
  const normalizedMnemonic = rawMnemonic.toUpperCase();

  if (normalizedMnemonic === 'LDI' && operandParts.length > 0) {
    const registerToken = operandParts[0].replace(/,$/, '').toUpperCase();
    if (registerToken === 'A' || registerToken === 'B') {
      return {
        mnemonic: `LDI_${registerToken}`,
        operandParts: operandParts.slice(1),
      };
    }
  }

  if (normalizedMnemonic in mnemonicAliases) {
    return {
      mnemonic: mnemonicAliases[normalizedMnemonic],
      operandParts,
    };
  }

  return {
    mnemonic: normalizedMnemonic,
    operandParts,
  };
}

function parseNumberToken(token: string, labels: Record<string, number>): number | null {
  if (token in labels) {
    return labels[token];
  }

  const normalized = token.trim();
  if (/^0x[0-9a-f]+$/i.test(normalized)) {
    return Number.parseInt(normalized, 16);
  }
  if (/^[0-9]+$/i.test(normalized)) {
    return Number.parseInt(normalized, 10);
  }
  if (/^[0-9a-f]$/i.test(normalized)) {
    return Number.parseInt(normalized, 16);
  }
  return null;
}

function parseSourceLine(line: string, lineNumber: number): ParsedLine | null {
  const cleaned = stripInlineComment(line).trim();
  if (!cleaned) {
    return null;
  }

  let rest = cleaned;
  let label: string | undefined;

  const colonIndex = rest.indexOf(':');
  if (colonIndex >= 0) {
    const maybeLabel = rest.slice(0, colonIndex).trim();
    if (!isLabelToken(maybeLabel)) {
      return { lineNumber, raw: line };
    }
    label = maybeLabel;
    rest = rest.slice(colonIndex + 1).trim();
  }

  if (!rest) {
    return { lineNumber, label, raw: line };
  }

  const [rawMnemonic, ...operandParts] = rest.replace(/,/g, ' ').split(/\s+/);
  const { mnemonic, operandParts: normalizedOperandParts } = normalizeMnemonic(rawMnemonic, operandParts);
  const operand = normalizedOperandParts.join(' ').trim() || undefined;

  if (mnemonic === 'DAT' || mnemonic === 'ORG') {
    return { lineNumber, label, mnemonic, operand, raw: line };
  }

  if (!(mnemonic in instructionByMnemonic)) {
    return { lineNumber, label, raw: line, invalid: mnemonic };
  }

  return {
    lineNumber,
    label,
    mnemonic: mnemonic as Mnemonic,
    operand,
    raw: line,
  };
}

function tokenSize(parsed: ParsedLine): number {
  if (!parsed.mnemonic) {
    return 0;
  }
  if (parsed.mnemonic === 'ORG') {
    return 0;
  }
  if (parsed.mnemonic === 'DAT') {
    return 1;
  }
  return requiresOperand(parsed.mnemonic) ? 2 : 1;
}

function formatListingAddress(address: number | null): number | null {
  return address === null ? null : clampNibble(address);
}

export function assembleSource(source: string): AssemblyResult {
  const parsedLines = source
    .split(/\r?\n/)
    .map((line, index) => parseSourceLine(line, index + 1))
    .filter((line): line is ParsedLine => Boolean(line));

  const labels: Record<string, number> = {};
  const errors: string[] = [];

  let pc = 0;
  for (const line of parsedLines) {
    if (line.invalid) {
      errors.push(`Línea ${line.lineNumber}: instrucción desconocida "${line.invalid}".`);
    }

    if (line.label) {
      if (labels[line.label] !== undefined) {
        errors.push(`Línea ${line.lineNumber}: la etiqueta "${line.label}" está duplicada.`);
      } else {
        labels[line.label] = pc;
      }
    }

    if (!line.mnemonic) {
      continue;
    }

    if (line.mnemonic === 'ORG') {
      if (!line.operand) {
        errors.push(`Línea ${line.lineNumber}: ORG necesita una dirección.`);
        continue;
      }
      const address = parseNumberToken(line.operand, labels);
      if (address === null) {
        errors.push(`Línea ${line.lineNumber}: dirección inválida para ORG.`);
        continue;
      }
      pc = clampNibble(address);
      continue;
    }

    pc += tokenSize(line);
    if (pc > 16) {
      errors.push(`Línea ${line.lineNumber}: el programa supera los 16 bytes de memoria.`);
      break;
    }
  }

  const memory = Array.from({ length: 16 }, () => 0);
  const listing: ListingLine[] = [];

  pc = 0;
  for (const line of parsedLines) {
    if (!line.mnemonic) {
      listing.push({
        lineNumber: line.lineNumber,
        address: null,
        cells: [],
        text: line.raw.trim(),
        kind: 'empty',
      });
      continue;
    }

    if (line.mnemonic === 'ORG') {
      const address = parseNumberToken(line.operand ?? '', labels);
      if (address !== null) {
        pc = clampNibble(address);
      }
      listing.push({
        lineNumber: line.lineNumber,
        address: pc,
        cells: [],
        text: line.raw.trim(),
        kind: 'directive',
      });
      continue;
    }

    const address = pc;
    const cells: number[] = [];

    if (line.mnemonic === 'DAT') {
      const value = parseNumberToken(line.operand ?? '0', labels);
      if (value === null) {
        errors.push(`Línea ${line.lineNumber}: DAT necesita un valor numérico o etiqueta.`);
      }
      const emitted = clampNibble(value ?? 0);
      memory[pc] = emitted;
      cells.push(emitted);
      pc += 1;
    } else {
      const definition = instructionByMnemonic[line.mnemonic];
      memory[pc] = definition.opcode;
      cells.push(definition.opcode);
      pc += 1;

      if (requiresOperand(line.mnemonic)) {
        const operandValue = parseNumberToken(line.operand ?? '', labels);
        if (operandValue === null) {
          errors.push(
            `Línea ${line.lineNumber}: ${line.mnemonic} necesita un operando numérico o una etiqueta.`,
          );
        }
        const emitted = clampNibble(operandValue ?? 0);
        if (pc < memory.length) {
          memory[pc] = emitted;
        }
        cells.push(emitted);
        pc += 1;
      }
    }

    listing.push({
      lineNumber: line.lineNumber,
      address: formatListingAddress(address),
      cells,
      text: line.raw.trim(),
      kind: line.mnemonic === 'DAT' ? 'data' : 'instruction',
    });
  }

  return { memory, listing, labels, errors };
}
