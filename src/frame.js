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
      if(!${shortcuts}||!e.isTrusted||e.defaultPrevented||e.isComposing||e.repeat||
        e.ctrlKey||e.metaKey||e.altKey||e.target.isContentEditable||
        e.target.closest?.("input,textarea,select,[role=textbox],[role=searchbox],[role=combobox]"))return;
      const key=e.key.length===1?e.key.toLowerCase():e.key;
      // An editor's focused widget owns its plain arrow keys. Keep viewer
      // actions like fullscreen and close available on custom sliders.
      if(!e.shiftKey&&(key==="ArrowLeft"||key==="ArrowRight")&&
        e.target.closest?.("[role=slider],[role=spinbutton],[role=tablist],[role=listbox],[role=radiogroup],[role=tree],[role=grid],[role=menu],[role=menubar],[role=toolbar]"))return;
      if(key==="r" ? !e.shiftKey : e.shiftKey!==${game})return;
      if(["ArrowLeft","ArrowRight","f","r"].includes(key)||(key==="x"&&(${game}||window.name==="viewer"))){
        e.preventDefault();e.stopImmediatePropagation();
        parent.postMessage({renderfolioKey:key},"*")
      }
    },true);
    if(${game} && ${shortcuts}) addEventListener("message",e=>{
      const code=e.data?.renderfolioPad;
      if(e.source!==parent || typeof code!=="string" || typeof e.data.down!=="boolean")return;
      if(!/^(Arrow(Up|Left|Right|Down)|Key[A-Z]|Space|Enter|ShiftLeft)$/.test(code))return;
      const key=code==="Space"?" ":code==="ShiftLeft"?"Shift":code.startsWith("Key")?code[3].toLowerCase():code;
      const target=document.activeElement||document.body;
      target?.dispatchEvent(new KeyboardEvent(e.data.down?"keydown":"keyup",{
        code,key,bubbles:true,cancelable:true,shiftKey:code==="ShiftLeft"&&e.data.down
      }));
    });` +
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
