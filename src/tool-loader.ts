export function retryableModule<T>(load: (attempt: number) => Promise<T>) {
  let promise: Promise<T> | undefined;
  let attempt = 0;
  return () => promise ??= Promise.resolve().then(() => load(attempt++)).catch(error => {
    promise = undefined;
    throw error;
  });
}

// Each disclosure owns at most one mount and disposes it when its route leaves.
export function toolMount<T>(load: () => Promise<T>, visible: () => boolean,
  mount: (module: T) => void | (() => void), failed: () => void) {
  let active = true;
  let pending = false;
  let mounted = false;
  let dispose: void | (() => void);
  return {
    async open() {
      if (!active || !visible() || pending || mounted) return;
      pending = true;
      try {
        const module = await load();
        if (!active || !visible()) return;
        dispose = mount(module);
        mounted = true;
      } catch {
        if (active && visible()) failed();
      } finally {
        pending = false;
      }
    },
    close() {
      active = false;
      dispose?.();
      dispose = undefined;
    },
  };
}
