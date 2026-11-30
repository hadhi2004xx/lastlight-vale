// Keyboard and mouse input for LASTLIGHT VALE.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let clicked = false;
  window.addEventListener('keydown', (e) => {
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointerdown', () => { clicked = true; pressed.add('Pointer'); });
  function direction() {
    let x = 0; let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    return { x, y };
  }
  function take(code) { const had = pressed.has(code); pressed.delete(code); return had; }
  function consumeClick() { const c = clicked; clicked = false; pressed.delete('Pointer'); return c; }
  function anyConfirm() { return take('Enter') || take('Space') || consumeClick(); }
  return { direction, take, consumeClick, anyConfirm, keys };
}
