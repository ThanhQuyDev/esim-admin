/**
 * The orange esim.vn logo placed in the middle of the QR codes the CMS renders
 * — the same file the eSIM emails use (backend src/assets/logo_esimvn.png,
 * vande-0411 #070), served from this app (vande-0612 #005). The old wordmark
 * on Cloudinary was still drawn here.
 */
export const BRAND_QR_LOGO_SRC = '/brand/esimvn-qr-logo.png';

/**
 * The logo file is 651×134 — a WIDE logo, not a square mark. Forcing it into a
 * square box squashes it and it reads as a broken image.
 */
const LOGO_ASPECT = 134 / 651;

/** Share of the QR width the wordmark may take. */
const LOGO_WIDTH_RATIO = 0.58;

/**
 * `imageSettings` for `<QRCodeSVG>` / `<QRCodeCanvas>`, derived from the QR
 * size so the wordmark keeps its real proportions at every size instead of
 * being hand-tuned (and mis-tuned) per call site.
 *
 * Roughly 7% of the QR area is excavated, well inside what error-correction
 * level H can rebuild, so the code still scans.
 */
export function brandQrLogoSettings(size: number) {
  const width = Math.round(size * LOGO_WIDTH_RATIO);

  return {
    src: BRAND_QR_LOGO_SRC,
    width,
    height: Math.round(width * LOGO_ASPECT),
    excavate: true,
    // The logo comes from another origin (Cloudinary, which answers with
    // `Access-Control-Allow-Origin: *`). Without requesting it through CORS the
    // canvas is tainted and `toDataURL` throws, so "Tải ảnh QR" always failed (#041).
    crossOrigin: 'anonymous' as const
  };
}
