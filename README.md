# Microprocesador Virtual 4-bit

Simulador educativo e interactivo de una CPU virtual de 4 bits que se ejecuta por completo en el navegador.  
El proyecto esta pensado como una base modular para explorar conceptos de arquitectura de computadores, ensamblador, registros, bus de datos y ciclo de instruccion.

## Objetivo

Construir una experiencia didactica donde se pueda:

- Escribir y ensamblar programas simples.
- Visualizar registros, memoria y banderas en tiempo real.
- Entender el ciclo fetch-decode-execute paso a paso.
- Probar programas de ejemplo y observar su traza interna.

## Stack

- **TypeScript**
- **React**
- **Vite**

## Caracteristicas

- CPU virtual de 4 bits con registros `A`, `B`, `PC`, `IR`, flags `Z` y `C`.
- Memoria de 16 celdas direccionables.
- Ensamblador simple con etiquetas, `ORG` y `DAT`.
- Sintaxis flexible para instrucciones como `LDI A, 6` o `LDI_B 6`.
- Ejecucion por microciclos o por instruccion completa.
- Panel de observabilidad con traza, bus y salida.
- Programas de ejemplo listos para usar.
- Interfaz responsive y completamente en el navegador.

## Arquitectura

El proyecto esta organizado en capas pequenas y separadas:

- `src/core/cpu/` contiene el ensamblador, el set de instrucciones, el modelo de estado y la maquina de ejecucion.
- `src/components/` agrupa componentes de interfaz reutilizables.
- `src/App.tsx` ensambla la experiencia principal y conecta el estado de la CPU con la UI.
- `src/styles.css` centraliza el sistema visual.

## Requisitos

- Node.js 18 o superior
- npm 9 o superior

## Instalacion

```bash
npm install
```

## Desarrollo

```bash
npm run dev
```

Luego abre la URL que muestra Vite en la terminal.

## Compilacion de produccion

```bash
npm run build
```

## Vista previa de la build

```bash
npm run preview
```

## Lenguaje ensamblador

El ensamblador acepta dos estilos de sintaxis:

```asm
LDI A, 6
LDI B, 3
ADD
OUT
HLT
```

Tambien puedes usar la variante compacta:

```asm
LDI_A 6
LDI_B 3
ADD
OUT
HLT
```

### Directivas

- `ORG <direccion>`: cambia la direccion actual de ensamblado.
- `DAT <valor>`: reserva una celda con datos.

### Instrucciones soportadas

- `NOP`
- `LDI_A <valor>`
- `LDI_B <valor>`
- `ADD`
- `SUB`
- `STA <addr>`
- `LDA <addr>`
- `JMP <addr>`
- `JZ <addr>`
- `INC`
- `DEC`
- `OUT`
- `LDB <addr>`
- `CMP`
- `HLT`

## Programas de ejemplo

El proyecto incluye ejemplos para probar rapidamente el simulador:

- Cuenta regresiva
- Sumador
- Eco de memoria
- Comparacion

## Estructura principal

```text
src/
  components/
  core/
    cpu/
  App.tsx
  main.tsx
  styles.css
```

## Hoja de ruta

Este proyecto esta pensado para crecer. Algunas mejoras naturales serian:

- Editor de memoria editable.
- Microcodigo y bus visual mas detallado.
- Guardado de programas en `localStorage`.
- Mas instrucciones y modos de direccionamiento.
- Resaltado de linea activa en el editor.
- Exportacion e importacion de programas.

## Nota

La base actual es intencionalmente sencilla, pero ya esta preparada para evolucionar hacia un simulador mas completo y pedagogico.

