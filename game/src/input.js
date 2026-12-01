/** Keyboard + mouse controller with same-frame response and dash input buffering. */
export function createInputController(canvas, toLogicalPoint) {
  const heldKeys = new Set();
  const pendingEdges = {
    fire: false,
    dash: false,
    restart: false,
    pause: false,
    mute: false,
  };

  let dashBufferTimer = 0;
  let fireMouseHeld = false;
  let aimX = 640;
  let aimY = 260;
  let hasPointerAim = false;
  let pointerButtonDash = false;

  const DASH_BUFFER_WINDOW = 0.14;

  function isGameKey(code) {
    return (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    );
  }

  function onKeyDown(event) {
    const code = event.code;
    if (isGameKey(code)) {
      event.preventDefault();
    }
    if (event.repeat) return;

    heldKeys.add(code);

    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK' || code === 'KeyX') {
      pendingEdges.dash = true;
      dashBufferTimer = DASH_BUFFER_WINDOW;
    }
    if (code === 'KeyJ' || code === 'KeyZ') {
      pendingEdges.fire = true;
    }
    if (code === 'KeyR') {
      pendingEdges.restart = true;
    }
    if (code === 'KeyP' || code === 'Escape') {
      pendingEdges.pause = true;
    }
    if (code === 'KeyM') {
      pendingEdges.mute = true;
    }
    if (code === 'Enter') {
      pendingEdges.dash = true;
      pendingEdges.restart = true;
    }
  }

  function onKeyUp(event) {
    heldKeys.delete(event.code);
  }

  function updatePointerCoords(event) {
    const pt = toLogicalPoint(event.clientX, event.clientY);
    aimX = pt.x;
    aimY = pt.y;
    hasPointerAim = true;
  }

  function onPointerMove(event) {
    updatePointerCoords(event);
  }

  function onPointerDown(event) {
    updatePointerCoords(event);
    if (event.button === 2) {
      event.preventDefault();
      pointerButtonDash = true;
      pendingEdges.dash = true;
      dashBufferTimer = DASH_BUFFER_WINDOW;
      return;
    }
    if (event.button === 0) {
      fireMouseHeld = true;
      pendingEdges.fire = true;
    }
  }

  function onPointerUp(event) {
    if (event.button === 0) {
      fireMouseHeld = false;
    } else if (event.button === 2) {
      pointerButtonDash = false;
    }
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onBlur() {
    heldKeys.clear();
    fireMouseHeld = false;
    pointerButtonDash = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  function pollFrameInput(dt) {
    dashBufferTimer = Math.max(0, dashBufferTimer - dt);

    let moveX = 0;
    let moveY = 0;
    if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) moveX -= 1;
    if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) moveX += 1;
    if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) moveY -= 1;
    if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) moveY += 1;

    if (moveX !== 0 && moveY !== 0) {
      const inv = 1 / Math.SQRT2;
      moveX *= inv;
      moveY *= inv;
    }

    const fireHeld = fireMouseHeld || heldKeys.has('KeyJ') || heldKeys.has('KeyZ');
    const dashHeld = pointerButtonDash || heldKeys.has('Space') || heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight');

    const snapshot = {
      moveX,
      moveY,
      aimX,
      aimY,
      hasPointerAim,
      fireHeld,
      firePressed: pendingEdges.fire,
      dashPressed: pendingEdges.dash,
      dashBuffered: dashBufferTimer > 0,
      dashHeld,
      restartPressed: pendingEdges.restart,
      pausePressed: pendingEdges.pause,
      mutePressed: pendingEdges.mute,
    };

    pendingEdges.fire = false;
    pendingEdges.dash = false;
    pendingEdges.restart = false;
    pendingEdges.pause = false;
    pendingEdges.mute = false;

    return snapshot;
  }

  function consumeDashBuffer() {
    dashBufferTimer = 0;
  }

  function getLastAim() {
    return { aimX, aimY, hasPointerAim };
  }

  function destroy() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('contextmenu', onContextMenu);
  }

  return { pollFrameInput, consumeDashBuffer, getLastAim, destroy };
}
