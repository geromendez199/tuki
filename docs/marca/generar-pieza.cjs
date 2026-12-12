const { chromium } = require('playwright');
const fs = require('fs');
const F = '/home/user/tuki/.claude/skills/canvas-design/canvas-fonts/';
const b64 = (f) => fs.readFileSync(F + f).toString('base64');
const wordmark = fs.readFileSync('/home/user/tuki/apps/web/public/tuki-wordmark.svg', 'utf8');
const W = 1080, H = 1350, M = 96;
const dias = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const horas = []; for (let h = 9; h <= 23; h++) horas.push(h);
// Ocupación: más de noche y fin de semana. Determinística.
const ocupada = (d, h) => {
  const noche = h >= 19 && h <= 22;
  const finde = d >= 4;
  const k = (d * 31 + h * 17) % 11;
  if (noche && finde) return k !== 3;
  if (noche) return k < 7;
  if (finde && h >= 16) return k < 5;
  if (h >= 12 && h <= 13) return k < 2;
  return false;
};
const gx = M + 72, gy = 448, gw = W - M - gx, gh = 672;
const cw = gw / 7, ch = gh / horas.length, gap = 6;
let celdas = '', etiquetas = '';
horas.forEach((h, i) => {
  if (i % 2 === 0) etiquetas += `<text x="${gx - 24}" y="${gy + i * ch + ch / 2 + 6}" text-anchor="end" class="mono">${String(h).padStart(2, '0')}:00</text>`;
  dias.forEach((_, d) => {
    const x = gx + d * cw + gap / 2, y = gy + i * ch + gap / 2;
    const oc = ocupada(d, h);
    celdas += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(cw - gap).toFixed(1)}" height="${(ch - gap).toFixed(1)}" rx="3" fill="${oc ? '#FFE374' : 'none'}" stroke="${oc ? 'none' : 'rgba(255,255,255,0.16)'}" stroke-width="1.5"/>`;
  });
});
dias.forEach((d, i) => { etiquetas += `<text x="${gx + i * cw + cw / 2}" y="${gy - 24}" text-anchor="middle" class="mono">${d}</text>`; });
const svgMarca = wordmark.replace('<svg ', '<svg class="marca" ');
const html = `<!doctype html><html><head><style>
@font-face{font-family:IS;src:url(data:font/ttf;base64,${b64('InstrumentSans-Regular.ttf')})}
@font-face{font-family:ISB;src:url(data:font/ttf;base64,${b64('InstrumentSans-Bold.ttf')})}
@font-face{font-family:GM;src:url(data:font/ttf;base64,${b64('GeistMono-Regular.ttf')})}
html,body{margin:0;background:#002D69}
.lienzo{position:relative;width:${W}px;height:${H}px;background:#002D69;overflow:hidden}
h1{position:absolute;left:${M}px;top:${M}px;margin:0;width:${W - 2 * M}px;font:700 88px/0.98 ISB;letter-spacing:-0.035em;color:#fff}
h1 span{color:#FFE374}
p.sub{position:absolute;left:${M}px;top:${M + 196}px;margin:0;font:400 28px/1.3 IS;color:rgba(255,255,255,0.72)}
svg.g{position:absolute;left:0;top:0}
.mono{font:400 18px GM;fill:rgba(255,255,255,0.56);letter-spacing:0.02em}
.marca{position:absolute;left:${M}px;bottom:${M}px;height:72px;width:auto}
.url{position:absolute;right:${M}px;bottom:${M + 22}px;font:400 24px GM;color:rgba(255,255,255,0.72)}
</style></head><body><div class="lienzo">
<h1>Tu horario,<br><span>reservado.</span></h1>
<p class="sub">Fútbol 5, pádel y tenis en Argentina.</p>
<svg class="g" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${etiquetas}${celdas}</svg>
${svgMarca}
<div class="url">tuki-app.com.ar</div>
</div></body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.locator('.lienzo').screenshot({ path: '/home/user/tuki/docs/marca/pieza-grilla-nocturna.png' });
  await p.pdf({ path: '/home/user/tuki/docs/marca/pieza-grilla-nocturna.pdf', width: W + 'px', height: H + 'px', printBackground: true, pageRanges: '1' });
  await b.close();
})();
