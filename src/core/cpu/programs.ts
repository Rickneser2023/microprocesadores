import type { ProgramSource } from './types';

export const examplePrograms: ProgramSource[] = [
  {
    id: 'countdown',
    name: 'Cuenta regresiva',
    description: 'Muestra el uso de DEC, JZ y JMP mientras el valor baja hasta cero.',
    source: `; Cuenta regresiva desde 5
LDI A, 5
loop:
OUT
DEC
JZ end
JMP loop
end:
HLT`,
  },
  {
    id: 'adder',
    name: 'Sumador',
    description: 'Carga dos valores inmediatos, los suma y expone el resultado en la salida.',
    source: `; Suma 6 + 3
LDI A, 6
LDI B, 3
ADD
OUT
HLT`,
  },
  {
    id: 'memory-echo',
    name: 'Eco de memoria',
    description: 'Guarda un valor en RAM, lo recupera y lo imprime.',
    source: `; Guarda y recupera un valor
LDI A, 9
STA 0xE
LDI A, 0
LDA 0xE
OUT
HLT`,
  },
  {
    id: 'compare',
    name: 'Comparación',
    description: 'Demuestra cómo CMP afecta la bandera Z y condiciona el salto.',
    source: `; Si A y B son iguales, imprime 1; si no, imprime 0
LDI A, 7
LDI B, 7
CMP
JZ equal
LDI A, 0
OUT
JMP end
equal:
LDI A, 1
OUT
end:
HLT`,
  },
];
