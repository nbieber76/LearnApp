import { TYPEN } from './kern.js';
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** Eigenes Blockmonster, aus der Aufgaben-ID berechnet. Gleiche Aufgabe, gleiches Monster. */
export function monster(id, typ, px = 56, gold = false) {
  let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const z = () => (h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0, h ^= h >>> 13, (h >>> 0) / 4294967296);
  const f = TYPEN[typ]?.farbe || '#257de0', R = [];
  const q = (x, y, c, o = 1) => R.push(`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"${o < 1 ? ` opacity="${o}"` : ''}/>`);
  const hoerner = z() < .5, form = [3, 4, 4, 4, 4, 3].map((w, i) => i === 1 || i === 2 ? 4 : w - (z() < .3 ? 1 : 0));
  form.forEach((w, y) => { for (let x = 0; x < w; x++) { const s = z() < .28 && y !== 2; for (const X of [3 - x, 4 + x]) { q(X, y + 1, f); if (s) q(X, y + 1, '#fff', .28); if (y > 4) q(X, y + 1, '#000', .18); } } });
  for (const X of hoerner ? [1, 6] : [3, 4]) q(X, 0, f);
  for (const X of z() < .5 ? [1, 6] : [2, 5]) q(X, 7, f);
  for (const X of [2, 5]) { q(X, 3, '#fff'); R.push(`<rect x="${X + (X < 4 ? .45 : .05)}" y="3.35" width=".5" height=".6" fill="#111"/>`); }
  R.push(`<rect x="3" y="4.9" width="2" height=".6" fill="#111" opacity=".8"/>`);
  return `<svg viewBox="-.2 -.2 8.4 8.4" width="${px}" height="${px}" aria-hidden="true" shape-rendering="crispEdges">${gold ? '<rect x="-.2" y="-.2" width="8.4" height="8.4" fill="#fbb315" opacity=".35"/>' : ''}${R.join('')}</svg>`;
}

/** Säulen pro Tag. reihen: [{name, farbe (CSS-Variable), werte}] mit gemeinsamer Achse. */
export function saeulen(titel, tage, reihen, einheit = '', max = 0) {
  const B = 340, H = 150, l = 30, u = 22, o = 10, n = tage.length, b = (B - l - 4) / n;
  const hoch = Math.max(max, ...reihen.flatMap(r => r.werte.map(w => w ?? 0)), 1);
  const schritt = [1, 2, 5, 10, 20, 25, 50, 100].find(s => hoch / s <= 4) || 200, top = Math.ceil(hoch / schritt) * schritt;
  const y = w => o + (H - o - u) * (1 - w / top);
  let g = '';
  for (let w = 0; w <= top; w += schritt) g += `<line x1="${l}" x2="${B - 4}" y1="${y(w)}" y2="${y(w)}" class="${w ? 'gitter' : 'achse'}"/><text x="${l - 6}" y="${y(w) + 4}" text-anchor="end">${w}</text>`;
  const sb = Math.min(18, (b - 5 - 2 * (reihen.length - 1)) / reihen.length), ges = sb * reihen.length + 2 * (reihen.length - 1);
  tage.forEach((t, i) => {
    const x0 = l + i * b + (b - ges) / 2;
    reihen.forEach((r, j) => { const w = r.werte[i]; if (!w) return; const x = x0 + j * (sb + 2), Y = y(w), rr = Math.min(4, sb / 2, y(0) - Y); g += `<path d="M${x},${y(0)}V${Y + rr}q0,${-rr} ${rr},${-rr}h${sb - 2 * rr}q${rr},0 ${rr},${rr}V${y(0)}z" fill="var(${r.farbe})"/>`; });
    g += `<text x="${l + i * b + b / 2}" y="${H - 6}" text-anchor="middle">${+t.slice(8)}.</text>`;
    const txt = `${+t.slice(8)}.${+t.slice(5, 7)}.: ` + (reihen.every(r => r.werte[i] == null) ? 'nicht geübt' : reihen.map(r => `${reihen.length > 1 ? r.name + ' ' : ''}${r.werte[i] ?? 0}${einheit}`).join(', '));
    g += `<rect class="treffer" x="${l + i * b}" y="0" width="${b}" height="${H}" fill="transparent" tabindex="0" role="img" aria-label="${esc(txt)}" data-tipp="${esc(txt)}"/>`;
  });
  return `<figure class="diagramm"><figcaption>${esc(titel)}</figcaption>${reihen.length > 1 ? `<p class="legende">${reihen.map(r => `<span><i style="background:var(${r.farbe})"></i>${esc(r.name)}</span>`).join('')}</p>` : ''}<svg viewBox="0 0 ${B} ${H}" class="plot">${g}</svg><p class="tipp" aria-live="polite">Tippe auf einen Tag für den Wert.</p></figure>`;
}
