/**
 * Responsive image helpers.
 *
 * The API sends Cloudinary links already set to the best format (AVIF/WebP)
 * and quality, but at one large size (up to 1600–2000px). A room card on a
 * phone only needs ~400px, a thumbnail ~100px. These helpers ask Cloudinary
 * for the size actually shown, and give the browser a `srcset` so each screen
 * downloads the smallest picture that still looks sharp. That is usually
 * 5–20× fewer bytes per picture on phones.
 *
 * Links that aren't Cloudinary images (the bundled demo photos) pass through
 * unchanged.
 */

// ".../image/upload/f_auto,q_auto,c_limit,w_1600/folder/id.jpg" (as the API builds it)
const OURS = /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)f_auto,q_auto,c_limit,w_\d+\/(.+)$/;
// ".../image/upload/folder/id.jpg" (no transformation yet)
const PLAIN = /^(https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/)(?![a-z]{1,4}_[^/,]+(?:,[a-z]{1,4}_[^/,]+)*\/)(.+)$/;

/** The same Cloudinary image at a given width (or the link unchanged). */
export function sized(url: string | null | undefined, width: number): string {
  if (!url) return '';
  const m = OURS.exec(url) ?? PLAIN.exec(url);
  if (!m) return url;
  return `${m[1]}f_auto,q_auto,c_limit,w_${Math.round(width)}/${m[2]}`;
}

const isCloudinary = (url: string) => OURS.test(url) || PLAIN.test(url);

/** Typical layouts, as `sizes` hints for the browser. */
export const SIZES = {
  /** Full-width banner. */
  full: '100vw',
  /** Cards in a 1 / 2 / 3 column grid. */
  grid3: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  /** Cards in a 1 / 2 column grid. */
  grid2: '(min-width: 768px) 50vw, 100vw',
  /** Main picture on a detail page. */
  detail: '(min-width: 1024px) 60vw, 100vw',
} as const;

const WIDTHS = {
  full: [640, 960, 1280, 1600, 2000],
  grid3: [400, 640, 960],
  grid2: [480, 800, 1200],
  detail: [640, 960, 1280, 1600],
} as const;

/**
 * Props for an <img>: `src`, plus `srcSet` and `sizes` for Cloudinary images.
 *   <img {...responsive(room.imageUrl, 'grid3')} alt="" loading="lazy" />
 */
export function responsive(url: string | null | undefined, layout: keyof typeof WIDTHS) {
  const src = url ?? '';
  if (!src || !isCloudinary(src)) return { src };
  const widths = WIDTHS[layout];
  return {
    src: sized(src, widths[Math.min(1, widths.length - 1)]),
    srcSet: widths.map((w) => `${sized(src, w)} ${w}w`).join(', '),
    sizes: SIZES[layout],
  };
}

/** A small fixed-size picture (thumbnail, logo): twice its CSS width for sharp screens. */
export function thumb(url: string | null | undefined, cssWidth: number) {
  const src = url ?? '';
  if (!src || !isCloudinary(src)) return { src };
  return { src: sized(src, cssWidth * 2), srcSet: `${sized(src, cssWidth)} 1x, ${sized(src, cssWidth * 2)} 2x` };
}
