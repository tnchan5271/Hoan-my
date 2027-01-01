function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

export function createRuntimeSubscription(tuTien, callback, { onError = () => {} } = {}) {
  let active = false;
  let unsubscribe = null;
  let lastError = null;

  function start() {
    if (active) {
      return { ok: true, active: true, already: true, supported: true, cleanup_safe: typeof unsubscribe === 'function' };
    }
    if (!tuTien || typeof tuTien.subscribe !== 'function') {
      return { ok: false, active: false, supported: false, error: 'subscribe unavailable' };
    }
    active = true;
    lastError = null;
    try {
      const result = tuTien.subscribe(() => {
        if (!active) return;
        try {
          callback();
        } catch (error) {
          lastError = errorMessage(error);
          onError(error);
        }
      });
      unsubscribe = typeof result === 'function' ? result : null;
      return { ok: true, active: true, supported: true, cleanup_safe: unsubscribe !== null };
    } catch (error) {
      active = false;
      unsubscribe = null;
      lastError = errorMessage(error);
      return { ok: false, active: false, supported: true, error: lastError };
    }
  }

  function stop() {
    const wasActive = active;
    active = false;
    let error = null;
    if (typeof unsubscribe === 'function') {
      try {
        unsubscribe();
      } catch (caught) {
        error = errorMessage(caught);
        lastError = error;
      }
    }
    unsubscribe = null;
    return { ok: error === null, active: false, was_active: wasActive, error };
  }

  function status() {
    return {
      active,
      supported: Boolean(tuTien && typeof tuTien.subscribe === 'function'),
      cleanup_safe: typeof unsubscribe === 'function',
      error: lastError,
    };
  }

  return { start, stop, status };
}
