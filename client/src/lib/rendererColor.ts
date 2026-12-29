// The permanent dark theme is static. Resolve its CSS colors once for canvas
// renderers whose parsers require six-digit hex, including WebGL uniforms.
const resolved = new Map<string, string>();

export function rendererColor(token: string, fallback: string) {
  const existing = resolved.get(token);
  if (existing) return existing;
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const context = document.createElement("canvas").getContext("2d");
  if (!context || !value) return fallback;
  context.fillStyle = fallback;
  context.fillStyle = value;
  const hex = context.fillStyle;
  resolved.set(token, hex);
  return hex;
}
