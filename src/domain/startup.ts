export const SPLASH_COLUMNS = 5;
export const SPLASH_ROWS = 4;
export const SPLASH_FRAME_COUNT = SPLASH_COLUMNS * SPLASH_ROWS;
export const SPLASH_FRAME_MS = 86;
export const SPLASH_MIN_MS = SPLASH_FRAME_COUNT * SPLASH_FRAME_MS;

export function splashTile(frame: number) {
  const index =
    ((Math.trunc(frame) % SPLASH_FRAME_COUNT) + SPLASH_FRAME_COUNT) % SPLASH_FRAME_COUNT;
  return { column: index % SPLASH_COLUMNS, row: Math.floor(index / SPLASH_COLUMNS) };
}

/** Existing provider startup work must finish; a timer must never bypass it. */
export function mayDismissSplash(ready: boolean, elapsed: boolean, reduceMotion: boolean) {
  return ready && (elapsed || reduceMotion);
}
