// El layout del Tecla 75: setenta y cinco teclas de verdad (el título del hero no miente).
// 16 unidades de ancho (1u = 19.05 mm): fila de funciones con la perilla giratoria en la esquina,
// cuatro filas de letras y la fila de abajo con las flechas. La columna de la derecha (15u–16u)
// guarda la perilla (fila 0), la placa de aluminio con el nombre (filas 1–4) y la flecha → (fila 5).
export const U = 19.05;
export const COLS = 16;
export const ROW_Y = [0, 1.25, 2.25, 3.25, 4.25, 5.25]; // la fila de funciones queda 0.25u separada
export const ROWS_DEPTH = 6.25;

// [rótulo, ancho en u, KeyboardEvent.code, ¿oscura?, rótulo de arriba]
const R0 = [
  ['esc', 1, 'Escape', 1], [null, 0.5],
  ['F1', 1, 'F1'], ['F2', 1, 'F2'], ['F3', 1, 'F3'], ['F4', 1, 'F4'], [null, 0.5],
  ['F5', 1, 'F5'], ['F6', 1, 'F6'], ['F7', 1, 'F7'], ['F8', 1, 'F8'], [null, 0.5],
  ['F9', 1, 'F9'], ['F10', 1, 'F10'], ['F11', 1, 'F11'], ['F12', 1, 'F12'],
];
const R1 = [
  ['`', 1, 'Backquote', 0, '~'], ['1', 1, 'Digit1', 0, '!'], ['2', 1, 'Digit2', 0, '@'], ['3', 1, 'Digit3', 0, '#'],
  ['4', 1, 'Digit4', 0, '$'], ['5', 1, 'Digit5', 0, '%'], ['6', 1, 'Digit6', 0, '^'], ['7', 1, 'Digit7', 0, '&'],
  ['8', 1, 'Digit8', 0, '*'], ['9', 1, 'Digit9', 0, '('], ['0', 1, 'Digit0', 0, ')'], ['-', 1, 'Minus', 0, '_'],
  ['=', 1, 'Equal', 0, '+'], ['borrar', 2, 'Backspace', 1],
];
const R2 = [
  ['tab', 1.5, 'Tab'], ['Q', 1, 'KeyQ'], ['W', 1, 'KeyW'], ['E', 1, 'KeyE'], ['R', 1, 'KeyR'], ['T', 1, 'KeyT'],
  ['Y', 1, 'KeyY'], ['U', 1, 'KeyU'], ['I', 1, 'KeyI'], ['O', 1, 'KeyO'], ['P', 1, 'KeyP'], ['[', 1, 'BracketLeft', 0, '{'],
  [']', 1, 'BracketRight', 0, '}'], ['\\', 1.5, 'Backslash', 0, '|'],
];
const R3 = [
  ['caps', 1.75, 'CapsLock'], ['A', 1, 'KeyA'], ['S', 1, 'KeyS'], ['D', 1, 'KeyD'], ['F', 1, 'KeyF'], ['G', 1, 'KeyG'],
  ['H', 1, 'KeyH'], ['J', 1, 'KeyJ'], ['K', 1, 'KeyK'], ['L', 1, 'KeyL'], [';', 1, 'Semicolon', 0, ':'],
  ["'", 1, 'Quote', 0, '"'], ['enter', 2.25, 'Enter', 1],
];
const R4 = [
  ['shift', 2.25, 'ShiftLeft'], ['Z', 1, 'KeyZ'], ['X', 1, 'KeyX'], ['C', 1, 'KeyC'], ['V', 1, 'KeyV'], ['B', 1, 'KeyB'],
  ['N', 1, 'KeyN'], ['M', 1, 'KeyM'], [',', 1, 'Comma', 0, '<'], ['.', 1, 'Period', 0, '>'], ['/', 1, 'Slash', 0, '?'],
  ['shift', 1.75, 'ShiftRight', 1], ['↑', 1, 'ArrowUp', 1],
];
const R5 = [
  ['ctrl', 1.5, 'ControlLeft', 1], ['alt', 1.5, 'AltLeft', 1], ['', 7, 'Space', 1], ['alt', 1.5, 'AltRight', 1],
  ['fn', 1.5, 'MetaRight', 1], ['←', 1, 'ArrowLeft', 1], ['↓', 1, 'ArrowDown', 1], ['→', 1, 'ArrowRight', 1],
];

export const W_MM = COLS * U;
export const D_MM = ROWS_DEPTH * U;

/** las teclas con centro en mm (x hacia la derecha, z hacia el frente), a partir del centro del área de las teclas */
export const KEYS = (() => {
  const keys = [];
  [R0, R1, R2, R3, R4, R5].forEach((row, r) => {
    let x = 0;
    for (const [label, w, code, dark = 0, top = null] of row) {
      if (label === null) { x += w; continue; }
      keys.push({
        i: keys.length, row: r, label, top, w, code, dark: !!dark,
        x: (x + w / 2) * U - W_MM / 2,
        z: (ROW_Y[r] + 0.5) * U - D_MM / 2,
      });
      x += w;
    }
  });
  return keys;
})();

// case de aluminio (externo, interno y radios) y la altura de la parte de arriba de los switches (mm, desde el fondo
// del case). El plano de la pantalla de carga se dibuja a esa altura y se acuesta hasta la pose del hero
// (motion/loader.js, three/blueprint.js).
export const CASE = { w: W_MM + 24, d: D_MM + 24, r: 9, iw: W_MM + 6, id: D_MM + 6, ir: 3, bevel: 1.2 };
export const SWITCH_TOP = 21.2;

export const KNOB = { x: 15.5 * U - W_MM / 2, z: (ROW_Y[0] + 0.5) * U - D_MM / 2 };
export const BADGE = { x: 15.5 * U - W_MM / 2, z: ((ROW_Y[1] + ROW_Y[4] + 1) / 2) * U - D_MM / 2, d: 4 * U };

export const byCode = new Map(KEYS.map((k) => [k.code, k]));
export const byLabel = (l) => KEYS.find((k) => k.label === l);

if (KEYS.length !== 75) console.warn(`layout con ${KEYS.length} teclas`);
