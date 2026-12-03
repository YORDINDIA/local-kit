// Full-screen slide deck generated from PDF pages.

import type { ToolImplementation, ToolResult } from "../../core/types";
import { parseOptions, readBytes, requireFiles, stringOpt } from "./helpers/pdf";
import { renderPages } from "./helpers/pdfjs";

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

const impl: ToolImplementation = async (input, ctx): Promise<ToolResult> => {
  const file = requireFiles(input)[0];
  const o = parseOptions(input);
  const rendered = await renderPages(await readBytes(file, ctx), {
    format: "jpeg",
    dpi: Number(o.dpi) || 120,
    quality: 0.85,
  }, ctx);
  const slides = await Promise.all(rendered.map(async (r) => `data:image/jpeg;base64,${await blobToBase64(r.blob)}`));
  const title = escapeHtml(stringOpt(o, "title", file.name.replace(/\.pdf$/i, "")));
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
:root{color-scheme:dark}body{margin:0;background:#0b0d10;color:#fff;font-family:system-ui,sans-serif;overflow:hidden}
.slide{position:absolute;inset:0;display:none;place-items:center}.slide.on{display:grid}
img{max-width:100vw;max-height:100vh;object-fit:contain}
.bar{position:fixed;bottom:12px;left:16px;font-size:13px;opacity:.7;z-index:2}
button{position:fixed;top:12px;right:16px;background:#222;color:#fff;border:1px solid #555;border-radius:6px;padding:6px 10px;cursor:pointer;z-index:2}
</style></head><body>
${slides.map((src, i) => `<div class="slide${i === 0 ? " on" : ""}" data-i="${i}"><img src="${src}" alt="Page ${i + 1}"></div>`).join("\n")}
<div class="bar" id="bar">1 / ${slides.length}</div><button id="fs">Full screen</button>
<script>
const s=[...document.querySelectorAll('.slide')];let i=0;
function go(n){i=(n+s.length)%s.length;s.forEach((x,k)=>x.classList.toggle('on',k===i));document.getElementById('bar').textContent=(i+1)+' / '+s.length}
addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key===' '||e.key==='PageDown')go(i+1);if(e.key==='ArrowLeft'||e.key==='PageUp')go(i-1);if(e.key==='Home')go(0);if(e.key==='End')go(s.length-1)});
document.getElementById('fs').onclick=()=>document.documentElement.requestFullscreen?.();
</script></body></html>`;
  return {
    html,
    preview: { kind: "html", data: html, caption: `${slides.length} slides` },
    files: [{ name: `${file.name.replace(/\.pdf$/i, "")}-slideshow.html`, blob: new Blob([html], { type: "text/html" }) }],
    metadata: { slides: slides.length },
    notice: "The slideshow is a self-contained HTML file. Images are embedded; no network is used.",
  };
};

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
export default impl;
