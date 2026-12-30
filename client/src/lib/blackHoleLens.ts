// Ray paths depend on the mass scale, not the camera tilt or disk animation.
// The table stores inverse radius at the first two crossings of the disk.
export const lensWidth = 512;
export const lensHeight = 256;
let cachedLens: Uint8Array | undefined;

export function blackHoleLens() {
  if (cachedLens) return cachedLens;
  const data = new Uint8Array(lensWidth * lensHeight * 4);
  const halfOrbit = lensHeight - 1;
  const step = Math.PI / halfOrbit;
  // Impact parameter in Schwarzschild radii at the edge of the shadow.
  const critical = 1.5 * Math.sqrt(3);

  for (let x = 0; x < lensWidth; x++) {
    // Concentrate samples around the narrow secondary image.
    const impact = critical * (1 + 6 * (x / (lensWidth - 1)) ** 2);
    // Schwarzschild light orbit, u = Rs / r, angle measured from the observer.
    // u'' = 1.5u² - u. Start at infinity and integrate up to one full orbit
    // with a centered difference. A ray that escapes cannot hit the disk again.
    let before = 0;
    let u = Math.sin(step) / impact;
    for (let i = 1; i <= 2 * halfOrbit && u > 0; i++) {
      const value = Math.round(Math.min(u, 1) * 255 * 255);
      // Base-255 pairs keep hardware bilinear interpolation valid in WebGL 1.
      if (i <= halfOrbit) {
        const primary = 4 * (i * lensWidth + x);
        data[primary] = Math.floor(value / 255);
        data[primary + 1] = value % 255;
      }
      if (i >= halfOrbit) {
        const secondary = 4 * ((i - halfOrbit) * lensWidth + x) + 2;
        data[secondary] = Math.floor(value / 255);
        data[secondary + 1] = value % 255;
      }
      const next = 2 * u - before + step * step * u * (1.5 * u - 1);
      before = u;
      u = next;
    }
  }
  cachedLens = data;
  return data;
}
