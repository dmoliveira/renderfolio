// Opaque origin. Only the pinned, local Three.js bundle is available.
export function frame(html, vendor, game = false) {
  const policy =
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; base-uri 'none'; form-action 'none'";
  const safe = vendor.replace(/<\/script/gi, "<\\/script");
  return (
    '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><style>body{margin:0}</style><script>' +
    `addEventListener("keydown",e=>{
      if(!e.isTrusted||e.repeat||e.ctrlKey||e.metaKey||e.altKey||
        e.target.closest?.("input,textarea,select,[contenteditable=true]"))return;
      const arrow=e.key==="ArrowLeft"||e.key==="ArrowRight";
      if(arrow ? e.shiftKey===${game} : !e.shiftKey&&(e.key==="f"||(e.key==="x"&&window.name==="viewer"))){
        e.preventDefault();e.stopImmediatePropagation();
        parent.postMessage({renderfolioKey:e.key},"*")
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
