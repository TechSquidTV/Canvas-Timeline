/**
 * Reports pixel density changes that leave an element's CSS size alone, such as moving the
 * window to another display. `ResizeObserver` does not fire for those.
 *
 * @param onChange - Called after `window.devicePixelRatio` changes.
 * @returns Function that stops observing.
 */
export function observeDevicePixelRatio(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') {
    return () => undefined;
  }

  let query: MediaQueryList;
  const watchCurrentRatio = () => {
    query = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    query.addEventListener('change', handleChange);
  };
  const handleChange = () => {
    // The query only matches the ratio it was created with, so each change needs a new one.
    query.removeEventListener('change', handleChange);
    watchCurrentRatio();
    onChange();
  };

  watchCurrentRatio();
  return () => query.removeEventListener('change', handleChange);
}
