// VELA DRIFT — keyboard and mouse input.
// One clear job: turn keys and clicks into thrust, scan, survey and waypoints.
export function createInput() {
  return {
    keys: new Set(),
    thrustX: 0,
    thrustY: 0,
    scanQueued: false,
    surveyHeld: false,
    dockQueued: false,
    clickX: null,
    clickY: null,
    anyKey: false,
  };
}

export function attachInput(input, canvas, onFirstGesture) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!event.repeat) {
      input.anyKey = true;
      if (event.key === 'e' || event.key === 'E' || event.key === ' ') input.scanQueued = true;
      if (event.key === 'f' || event.key === 'F') input.dockQueued = true;
      onFirstGesture();
    }
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = event.clientX - rect.left;
    input.clickY = event.clientY - rect.top;
    input.anyKey = true;
    onFirstGesture();
  });
  window.addEventListener('blur', () => input.keys.clear());
}

/** Read the held keys into a thrust vector for this frame. */
export function readThrust(input) {
  const k = input.keys;
  let x = 0;
  let y = 0;
  if (k.has('a') || k.has('arrowleft')) x -= 1;
  if (k.has('d') || k.has('arrowright')) x += 1;
  if (k.has('w') || k.has('arrowup')) y -= 1;
  if (k.has('s') || k.has('arrowdown')) y += 1;
  const mag = Math.hypot(x, y);
  if (mag > 1) {
    x /= mag;
    y /= mag;
  }
  input.thrustX = x;
  input.thrustY = y;
  input.surveyHeld = k.has('f');
  return { ax: x, ay: y };
}

export function takeScan(input) {
  const queued = input.scanQueued;
  input.scanQueued = false;
  return queued;
}

export function takeDock(input) {
  const queued = input.dockQueued;
  input.dockQueued = false;
  return queued;
}

export function takeClick(input) {
  if (input.clickX === null) return null;
  const click = { x: input.clickX, y: input.clickY };
  input.clickX = null;
  input.clickY = null;
  return click;
}
