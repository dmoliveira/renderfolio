// Opaque origin. Only the pinned, local Three.js bundle is available.
export function frame(
  html,
  vendor,
  game = false,
  asset,
  assetName = "forest.png",
  shortcuts = true,
) {
  // Keep the original game source and the shared PNG separate in the archive.
  // An opaque iframe can load data URLs without network or same-origin access.
  if (asset) {
    html = html.replace(
      /(["'`])(?:\.\/)?(forest\.png|input\.png|input\.wav|sheet-[1-4]\.png)\1/g,
      (original, quote, name) =>
        name === assetName ? quote + asset + quote : original,
    );
  }
  const policy =
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src data:; font-src data:; base-uri 'none'; form-action 'none'";
  const safe = vendor.replace(/<\/script/gi, "<\\/script");
  return (
    '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><style>body{margin:0}</style><script>' +
    `addEventListener("keydown",e=>{
      if(!${shortcuts}||!e.isTrusted||e.repeat||e.ctrlKey||e.metaKey||e.altKey||
        e.target.closest?.("input,textarea,select,[contenteditable=true]"))return;
      const key=e.key.length===1?e.key.toLowerCase():e.key;
      if(e.shiftKey!==${game})return;
      if(["ArrowLeft","ArrowRight","f"].includes(key)||(key==="x"&&(${game}||window.name==="viewer"))){
        e.preventDefault();e.stopImmediatePropagation();
        parent.postMessage({renderfolioKey:key},"*")
      }
    },true);` +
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
