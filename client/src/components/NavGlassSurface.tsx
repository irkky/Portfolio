import { Fragment, useEffect, useId, useRef, useState, type CSSProperties } from "react";

// Rounded Tab Bar displacement map adapted from the supplied React Bits GlassSurface.
function tabBarMap(width: number, height: number) {
  const radius = height / 2;
  const edge = Math.min(width, height) * 0.07 / 2;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <defs>
      <linearGradient id="x" x1="100%" x2="0%">
        <stop stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="red"/>
      </linearGradient>
      <linearGradient id="y" x2="0%" y2="100%">
        <stop stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="blue"/>
      </linearGradient>
      <filter id="soft" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="11"/>
      </filter>
    </defs>
    <rect width="100%" height="100%" fill="black"/>
    <rect width="100%" height="100%" rx="${radius}" fill="url(#x)"/>
    <rect width="100%" height="100%" rx="${radius}" fill="url(#y)" style="mix-blend-mode:difference"/>
    <rect x="${edge}" y="${edge}" width="${width - edge * 2}" height="${height - edge * 2}"
      rx="${radius - edge}" fill="#808080" opacity=".93" filter="url(#soft)"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const channels = [
  { name: "red", scale: -180, matrix: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "green", scale: -170, matrix: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { name: "blue", scale: -160, matrix: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
];

export default function NavGlassSurface() {
  const surface = useRef<HTMLSpanElement>(null);
  const filterId = `nav-glass-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [map, setMap] = useState("");

  useEffect(() => {
    const element = surface.current;
    // Safari and Firefox use the CSS frosted layer rather than cloning the navbar.
    if (!element || !/Chrome|Chromium|Edg\//.test(navigator.userAgent) ||
        !CSS.supports("backdrop-filter", "url(#glass)")) return;

    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setMap(width > 0 && height > 0 ? tabBarMap(width, height) : "");
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={surface}
      className="gooey-glass"
      aria-hidden="true"
      style={map ? { "--gooey-glass-filter": `url("#${filterId}") saturate(1)` } as CSSProperties : undefined}
    >
      {map && (
        <svg className="absolute size-0" xmlns="http://www.w3.org/2000/svg" focusable="false">
          <defs>
            <filter id={filterId} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feImage href={map} width="100%" height="100%" preserveAspectRatio="none" result="map" />
              {channels.map(({ name, scale, matrix }) => (
                <Fragment key={name}>
                  <feDisplacementMap in="SourceGraphic" in2="map" scale={scale}
                    xChannelSelector="R" yChannelSelector="G" result={`bent-${name}`} />
                  <feColorMatrix in={`bent-${name}`} type="matrix" values={matrix} result={name} />
                </Fragment>
              ))}
              <feBlend in="red" in2="green" mode="screen" result="red-green" />
              <feBlend in="red-green" in2="blue" mode="screen" />
              <feGaussianBlur stdDeviation={0.5} />
            </filter>
          </defs>
        </svg>
      )}
    </span>
  );
}
