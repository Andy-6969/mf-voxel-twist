// Keyboard and mouse, read as one intent each frame: how far to walk, whether a jump just started,
// which hotbar slot is chosen, whether a mouse button is held, and where the lantern is pointing.

/** Attach the listeners once; the game asks `intent()` every frame and never touches events. */
export function createInput(canvas) {
  const keys = new Set();
  const pointer = { x: canvas.width / 2, y: canvas.height / 2 };
  const buttons = { left: false, right: false };
  let jumpQueued = false;
  let slot = 0;
  let restartQueued = false;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const key = keyName(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) event.preventDefault();
    if (key === ' ' || key === 'w' || key === 'ArrowUp') jumpQueued = true;
    if (key >= '1' && key <= '3') slot = Number(key) - 1;
    if (key === 'r') restartQueued = true;
    keys.add(key);
  }

  function onKeyUp(event) {
    keys.delete(keyName(event));
  }

  function aim(event) {
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    keys.clear();
    buttons.left = false;
    buttons.right = false;
  });
  canvas.addEventListener('mousemove', aim);
  canvas.addEventListener('mousedown', (event) => {
    aim(event);
    if (event.button === 0) buttons.left = true;
    if (event.button === 2) buttons.right = true;
    event.preventDefault();
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) buttons.left = false;
    if (event.button === 2) buttons.right = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  const left = () => keys.has('a') || keys.has('ArrowLeft');
  const right = () => keys.has('d') || keys.has('ArrowRight');

  return {
    /** Everything the simulation needs from the player this frame. */
    intent() {
      const move = (right() ? 1 : 0) - (left() ? 1 : 0);
      const jump = jumpQueued;
      jumpQueued = false;
      return { move, jump, slot, mine: buttons.left, place: buttons.right, pointer };
    },
    /** Restart is a one-shot: the game asks, and it is cleared. */
    takeRestart() {
      const wanted = restartQueued;
      restartQueued = false;
      return wanted;
    },
    /** Which hotbar slot the number keys chose last. */
    selectedSlot: () => slot,
    setSlot: (next) => {
      slot = Math.max(0, Math.min(2, next));
    },
  };
}
