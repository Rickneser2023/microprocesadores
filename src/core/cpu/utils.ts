export const NIBBLE_MASK = 0xf;
export const MEMORY_SIZE = 16;

export function clampNibble(value: number): number {
  return value & NIBBLE_MASK;
}

export function toHex(value: number, digits = 1): string {
  return value
    .toString(16)
    .toUpperCase()
    .padStart(digits, '0');
}

export function toBinary(value: number, digits = 4): string {
  return value
    .toString(2)
    .padStart(digits, '0')
    .slice(-digits);
}

export function formatCell(value: number): string {
  return `0x${toHex(clampNibble(value))}`;
}

export function isLabelToken(token: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(token);
}

export function stripInlineComment(line: string): string {
  const semicolon = line.indexOf(';');
  const hash = line.indexOf('#');
  const cut =
    semicolon === -1 ? hash : hash === -1 ? semicolon : Math.min(semicolon, hash);
  return cut === -1 ? line : line.slice(0, cut);
}
