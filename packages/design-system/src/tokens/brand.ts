/**
 * Brand tokens: a preset can carry a logo, so swapping the theme file swaps
 * the logo along with the colours.
 *
 * A brand is a name and a mark. The mark is a monochrome SVG used as a MASK —
 * only its alpha matters — and is painted with `--sb-primary` by
 * `.sb-brand-logo`, so it follows the preset and the mode, and inherits the
 * 3:1 shape contrast `primary` already owes the page.
 *
 * The mark is either supplied (`svg`, a real logo) or GENERATED from a seed:
 * a deterministic radial emblem — a motif repeated with rotational symmetry,
 * optionally framed and centred. Same seed, same mark, byte for byte, which is
 * what lets the theme CSS stay pinned by its golden file. Change the seed to
 * re-roll.
 *
 * Emitted per preset only when the preset declares a brand, as
 *   --sb-brand-name: "…";            (a CSS string, for `content`)
 *   --sb-brand-mark: url("data:…");  (for `mask-image`)
 */

export interface Brand {
  /** Display name, e.g. "Tidewell Health". */
  name: string;
  /** Seed for the generated mark. Defaults to `name`. Ignored when `svg` is given. */
  seed?: string;
  /** A real logo instead: a complete monochrome <svg> (alpha is the shape). */
  svg?: string;
}

export const BRAND_TOKENS = ["name", "mark"] as const;

const VIEW = 48;
const C = VIEW / 2;

/** FNV-1a: a stable 32-bit hash of the seed. */
function hash(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: small, deterministic, good enough to choose shapes with. */
function rng(seed: string): () => number {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n2 = (x: number) => Number(x.toFixed(2));

export const MOTIFS = ["leaf", "petal", "chevron", "blade", "orbit"] as const;
export const FRAMES = ["none", "ring", "tile"] as const;
export type Motif = (typeof MOTIFS)[number];
export type Frame = (typeof FRAMES)[number];

export interface MarkRecipe {
  motif: Motif;
  frame: Frame;
  /** Rotational symmetry. */
  count: number;
  /** Solid dot at the centre. */
  core: boolean;
}

/** The choices a seed makes. Exposed so a gallery can show what a seed rolled. */
export function markRecipe(seed: string): MarkRecipe {
  const r = rng(seed);
  const pick = <T>(xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
  const motif = pick(MOTIFS);
  const frame = pick(FRAMES);
  const count = pick(motif === "chevron" ? [3, 4, 6] : motif === "orbit" ? [5, 6, 8] : [3, 4, 5, 6, 8]);
  const core = motif === "orbit" || motif === "blade" ? true : r() < 0.5;
  return { motif, frame, count, core };
}

/** One motif, drawn pointing up from inner radius `g` to outer radius `R`. */
function motifPath({ motif, count }: MarkRecipe, g: number, R: number): string {
  const arc = (2 * Math.PI * ((g + R) / 2)) / count; // room per copy at mid-radius
  switch (motif) {
    case "leaf": {
      const w = Math.min(R * 0.42, arc * 0.62);
      const mid = C - (g + R) / 2;
      return `<path d='M${C} ${n2(C - g)}Q${n2(C + w)} ${n2(mid)} ${C} ${n2(C - R)}Q${n2(C - w)} ${n2(mid)} ${C} ${n2(C - g)}Z'/>`;
    }
    case "petal": {
      const rho = Math.min((R - g) / 2, arc * 0.38);
      return `<circle cx='${C}' cy='${n2(C - R + rho)}' r='${n2(rho)}'/>`;
    }
    case "chevron": {
      const a = Math.min((R - g) * 0.55, arc * 0.42);
      const t = Math.max(2.6, a * 0.42);
      const tip = C - R + t / 2;
      return `<path d='M${n2(C - a)} ${n2(tip + a)}L${C} ${n2(tip)}L${n2(C + a)} ${n2(tip + a)}' fill='none' stroke='black' stroke-width='${n2(t)}' stroke-linecap='round' stroke-linejoin='round'/>`;
    }
    case "blade": {
      // A turbine vane: a circular arc swept from the hub out to the rim.
      const t = Math.max(2.8, Math.min(4, arc * 0.28));
      const end = R - t / 2;
      const theta = Math.min(Math.PI / 2, ((2 * Math.PI) / count) * 0.7);
      const ex = C + end * Math.sin(theta);
      const ey = C - end * Math.cos(theta);
      return `<path d='M${C} ${n2(C - g)}A${n2(end * 0.62)} ${n2(end * 0.62)} 0 0 1 ${n2(ex)} ${n2(ey)}' fill='none' stroke='black' stroke-width='${n2(t)}' stroke-linecap='round'/>`;
    }
    case "orbit": {
      const rho = Math.min(arc * 0.3, 3.4);
      // A moon inside each planet's orbit, kept clear of the planet and the core.
      const moon = rho * 0.6;
      const inner = Math.max(g + moon, R - 2 * rho - 1.5 - moon);
      return `<circle cx='${C}' cy='${n2(C - R + rho)}' r='${n2(rho)}'/><circle cx='${C}' cy='${n2(C - inner)}' r='${n2(moon)}'/>`;
    }
  }
}

/** A generated mark: a complete SVG string on a 48 grid, black on transparent. */
export function generateMark(seed: string): string {
  const recipe = markRecipe(seed);
  const framed = recipe.frame !== "none";
  const R = framed ? 15.5 : 22;
  const g = recipe.core ? 6.5 : recipe.motif === "leaf" || recipe.motif === "blade" ? 1.5 : 3.5;
  const one = motifPath(recipe, g, R);
  const copies = Array.from({ length: recipe.count }, (_, i) => {
    const deg = n2((360 / recipe.count) * i);
    return deg === 0 ? one : `<g transform='rotate(${deg} ${C} ${C})'>${one}</g>`;
  }).join("");
  const frame =
    recipe.frame === "ring"
      ? `<circle cx='${C}' cy='${C}' r='21.75' fill='none' stroke='black' stroke-width='2.5'/>`
      : recipe.frame === "tile"
        ? "<rect x='2.75' y='2.75' width='42.5' height='42.5' rx='11' fill='none' stroke='black' stroke-width='2.5'/>"
        : "";
  const core = recipe.core ? `<circle cx='${C}' cy='${C}' r='3.5'/>` : "";
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${VIEW} ${VIEW}'>${frame}${copies}${core}</svg>`;
}

/** The brand's mark as an SVG string: the supplied one, else generated. */
export function brandSvg(brand: Brand): string {
  return brand.svg ?? generateMark(brand.seed ?? brand.name);
}

/** An SVG string as a CSS `url("data:…")`, encoded so any quote style survives. */
export function svgUrl(svg: string): string {
  const encoded = svg
    .replace(/"/g, "'")
    .replace(/\s+/g, " ")
    .replace(/[%#<>{}"]/g, (ch) => encodeURIComponent(ch));
  return `url("data:image/svg+xml,${encoded}")`;
}

/** The theme declarations a brand contributes: name, then mark. */
export function brandTokens(brand: Brand): Record<(typeof BRAND_TOKENS)[number], string> {
  return { name: JSON.stringify(brand.name), mark: svgUrl(brandSvg(brand)) };
}
