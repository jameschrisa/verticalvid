/**
 * Draws a DOM subtree into a canvas by cloning it with every computed style
 * inlined, wrapping it in an SVG foreignObject and loading that as an image.
 * Enough for the mock platform chrome (text, CSS boxes, inline SVG icons, no
 * external images); not a general HTML renderer.
 */

const SKIP = new Set(["transition", "transition-property", "transition-duration", "transition-delay", "transition-timing-function", "animation", "animation-name", "will-change"]);

function inlineStyles(src: Element, dst: Element) {
  const cs = getComputedStyle(src);
  const parts: string[] = [];
  for (let i = 0; i < cs.length; i++) {
    const prop = cs[i];
    if (SKIP.has(prop) || prop.startsWith("--")) continue;
    parts.push(`${prop}:${cs.getPropertyValue(prop)}`);
  }
  (dst as HTMLElement | SVGElement).setAttribute("style", parts.join(";"));
  dst.removeAttribute("class");
  for (let i = 0; i < src.children.length; i++) inlineStyles(src.children[i], dst.children[i]);
}

/** Renders `el` (laid out at w x h CSS px) at `scale` and resolves to a drawable image. */
export async function rasterizeElement(el: HTMLElement, w: number, h: number, scale: number): Promise<HTMLImageElement> {
  const clone = el.cloneNode(true) as HTMLElement;
  inlineStyles(el, clone);
  clone.style.position = "absolute";
  clone.style.left = "0";
  clone.style.top = "0";
  clone.style.margin = "0";
  clone.style.transformOrigin = "0 0";
  clone.style.transform = `scale(${scale})`;
  clone.style.opacity = "1";

  const W = Math.round(w * scale);
  const H = Math.round(h * scale);
  const xhtml = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="0" y="0" width="${W}" height="${H}">${xhtml}</foreignObject></svg>`;

  const img = new Image();
  img.decoding = "sync";
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  return img;
}
