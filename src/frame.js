// Opaque origin. Only the pinned, local Three.js bundle is available.
export function frame(html, vendor) {
  const policy =
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'";
  const safe = vendor.replace(/<\/script/gi, "<\\/script");
  return (
    '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><style>body{margin:0}</style><script>' +
    safe +
    "</script>" +
    html
      .replace(/<!doctype html>/i, "")
      .replace(
        /<script\b[^>]*src=["'](?:\.\/)?three\.js["'][^>]*>\s*<\/script>/gi,
        "",
      )
  );
}
