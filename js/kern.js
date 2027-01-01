// Reine Lernlogik ohne Browser-Abhängigkeiten, damit sie sich testen lässt.
export const TYPEN = {
  vokabel: { name: 'Vokabel', monster: 'Vokabold', farbe: '#6a4ce2', tipp: 'Sprich das Wort laut und schreibe es einmal von Hand.' },
  artikel: { name: 'Artikel', monster: 'Artikelklops', farbe: '#d6407f', tipp: 'Lerne Nomen immer mit un oder une.' },
  akzent: { name: 'Akzent', monster: 'Akzentling', farbe: '#b97a00', tipp: 'Achte auf é, è, ê und ç. In der Schulaufgabe kostet das Punkte.' },
  schreibung: { name: 'Schreibung', monster: 'Buchstabix', farbe: '#00907f', tipp: 'Du kennst das Wort schon. Vergleiche Buchstabe für Buchstabe.' },
  partizip: { name: 'Partizip', monster: 'Partizipo', farbe: '#257de0', tipp: '-er wird zu -é, -dre zu -u. Die unregelmäßigen musst du auswendig können.' },
  verneinung: { name: 'Verneinung', monster: 'Nixpas', farbe: '#555f70', tipp: 'ne … pas steht im passé composé um die Form von avoir.' },
  verbform: { name: 'Verbform', monster: 'Verbix', farbe: '#008a17', tipp: 'Welche Person ist es? Die Endung muss dazu passen.' },
  reflexiv: { name: 'Reflexivpronomen', monster: 'Reflexo', farbe: '#1b8aa8', tipp: 'je me, tu te, il se, nous nous, vous vous, ils se.' },
  stellung: { name: 'Stellung', monster: 'Wirrwurm', farbe: '#a2542a', tipp: 'Das Pronomen steht direkt vor seinem Verb, beim bejahten Befehl dahinter.' },
  au: { name: 'à + le = au', monster: 'Aurex', farbe: '#dc3c3d', tipp: 'à + le wird zu au, à + les zu aux. Das „le“ fällt weg.' },
  jouer: { name: 'jouer à / de', monster: 'Jouijou', farbe: '#c65312', tipp: 'Sport mit à, Instrumente mit de.' },
  uhrzeit: { name: 'Uhrzeit', monster: 'Ticktack', farbe: '#7a5c00', tipp: 'et quart, et demie, aber moins le quart.' },
  hoeren: { name: 'Hören', monster: 'Lauschling', farbe: '#4b5fc4', tipp: 'Lies zuerst die Frage, dann höre gezielt danach.' },
  lesen: { name: 'Lesen', monster: 'Leselurch', farbe: '#3c7d4f', tipp: 'Suche die Stelle im Text, bevor du antwortest.' },
};
const PERSONEN = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];

export function tag(t = Date.now()) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function plus(d, n) { const [y, m, t] = d.split('-').map(Number); return tag(new Date(y, m - 1, t + n, 12)); }
export function abstand(a, b) { return Math.round((Date.parse(b + 'T12:00Z') - Date.parse(a + 'T12:00Z')) / 864e5); }

export function norm(s) {
  return String(s ?? '').normalize('NFC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/œ/g, 'oe').replace(/…/g, '...')
    .replace(/\s*\.{2,}\s*/g, ' ').replace(/[.!?;:,]/g, ' ').replace(/\s*'\s*/g, "'").replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').trim();
}
export const ohneAkzent = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const ART = /^(un |une |des |le |la |les |l')/;
const ARTGLEICH = { 'un ': 'm', 'le ': 'm', 'une ': 'f', 'la ': 'f', 'des ': 'p', 'les ': 'p', "l'": 'x' };
function lev(a, b) {
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let p = v[0]; v[0] = i; for (let j = 1; j <= b.length; j++) { const q = v[j]; v[j] = Math.min(v[j] + 1, v[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } }
  return v[b.length];
}
const artikel = s => { const m = s.match(ART); return m ? [ARTGLEICH[m[1]], s.slice(m[1].length)] : ['', s]; };

/** Liefert {ok: 1 | 0.5 | 0, typ}. 0.5 heißt fast richtig: nur Akzent oder ein Buchstabe. */
export function pruefe(item, eingabe) {
  if (item.art === 'mc') return eingabe === item.r ? { ok: 1 } : { ok: 0, typ: item.typ };
  const g = norm(eingabe), loes = item.a.map(norm);
  if (!g) return { ok: 0, typ: item.typ };
  if (loes.includes(g)) return { ok: 1 };
  if (item.art === 'v') {
    const [ga, gw] = artikel(g);
    for (const l of loes) {
      const [la, lw] = artikel(l);
      if (!la) continue;
      if (gw === lw) return ga === la || (ga === 'x' && /^[aeiouyhéèê]/.test(lw)) ? { ok: 1 } : { ok: 0, typ: 'artikel' };
    }
    for (const l of loes) if (ohneAkzent(l) === ohneAkzent(g)) return { ok: 0.5, typ: 'akzent' };
    for (const l of loes) {
      const [la, lw] = artikel(l);
      if (lw.length > 4 && lev(ohneAkzent(gw), ohneAkzent(lw)) === 1 && (!la || ga === la)) return { ok: 0.5, typ: 'schreibung' };
    }
    return { ok: 0, typ: 'vokabel' };
  }
  if (loes.some(l => ohneAkzent(l) === ohneAkzent(g))) return { ok: 0.5, typ: 'akzent' };
  if (loes.some(l => ohneAkzent(l).replace(/[- ]/g, '') === ohneAkzent(g).replace(/[- ]/g, ''))) return { ok: 0.5, typ: 'schreibung' };
  if (/(^| )à les?( |$)/.test(g)) return { ok: 0, typ: 'au' };
  return { ok: 0, typ: item.typ };
}

/** Baut aus den Inhaltsdateien eine flache Liste von Aufgaben. */
export function aufgaben(vok, gram, texte) {
  const m = new Map();
  for (const v of vok.woerter) m.set(v.id, { id: v.id, art: 'v', gruppe: v.teil, thema: v.teil.slice(0, 2), frage: v.de, a: [v.fr, ...(v.alt || [])], satz: v.satz, typ: 'vokabel' });
  for (const t of gram.themen) {
    for (const i of t.items) m.set(i.id, { id: i.id, art: 'g', gruppe: t.id, thema: t.id, frage: i.q, hilfe: i.h, a: i.a, warum: i.w, typ: i.e });
    for (const verb of t.verben || []) gram.verben[verb].forEach((f, n) => {
      const p = PERSONEN[n] === 'je' && /^[aeiouh]/.test(f) ? "j'" : PERSONEN[n];
      m.set(`k-${verb}-${n}`, { id: `k-${verb}-${n}`, art: 'g', form: 1, gruppe: t.id, thema: t.id, frage: `${p}${p === "j'" ? '' : ' '}___`, hilfe: `${verb}, Präsens`, a: [f], warum: `${p}${p === "j'" ? '' : ' '}${f}`, typ: /^s[e']/.test(verb) ? 'reflexiv' : 'verbform' });
    });
  }
  for (const art of ['hoeren', 'lesen']) for (const t of texte[art]) t.fragen.forEach((f, n) =>
    m.set(`${t.id}-${n}`, { id: `${t.id}-${n}`, art: 'mc', gruppe: t.id, thema: art, frage: f.q, optionen: f.o, r: f.r, warum: f.w, text: t, typ: art }));
  return m;
}

/** Faltet alle Ereignisse aller Geräte zum aktuellen Stand. Reihenfolge der Geräte spielt keine Rolle. */
export function falte(ereignisse, items, plan) {
  const ev = [...new Map(ereignisse.map(e => [e.id, e])).values()].sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  const letzter = plus(plan.pruefung, -1);
  const S = { items: new Map(), tage: new Map(), bloecke: new Map(), fertig: new Map(), gefangen: 0, name: '' };
  const T = d => { if (!S.tage.has(d)) S.tage.set(d, { ok: 0, n: 0, neu: 0, behoben: 0, sek: 0, typen: {}, sicher: 0 }); return S.tage.get(d); };
  let sicherV = 0;
  for (const e of ev) {
    if (e.k === 'name') { S.name = e.v; continue; }
    const d = tag(e.t);
    if (e.k === 'block') { if (!S.bloecke.has(d)) S.bloecke.set(d, new Set()); S.bloecke.get(d).add(e.b); T(d).sicher = sicherV; continue; }
    if (e.k === 'tag') { if (!S.fertig.has(d)) S.fertig.set(d, e.s); continue; }
    if (e.k !== 'a' || !items.has(e.i)) continue;
    const it = items.get(e.i), D = T(d);
    let s = S.items.get(e.i);
    if (!s) S.items.set(e.i, s = { okTage: 0, monster: false, faenge: 0, gefangen: false, sicher: false, due: d, tag: '', falschTag: '' });
    const erste = s.tag !== d; s.tag = d; s.block = e.b;
    D.sek += Math.min(e.s || 0, 90);
    if (erste) { D.n++; D.ok += e.o; }
    const warSicher = s.sicher;
    if (e.o < 1) {
      s.korrigiert = false; s.typ = e.f || it.typ; s.gegeben = e.g;
      if (s.falschTag !== d) {
        s.falschTag = d; D.typen[s.typ] = (D.typen[s.typ] || 0) + 1;
        if (!s.monster) { s.monster = true; s.seit = d; D.neu++; }
      }
      s.faenge = 0; s.gefangen = false; s.sicher = false; s.okTage = 0; s.due = plus(d, 1);
    } else {
      s.korrigiert = true;
      if (erste) {
        if (s.monster) {
          s.faenge++; s.due = plus(d, Math.max(1, Math.min(2, Math.floor(abstand(d, letzter) / (3 - s.faenge || 1)))));
          if (s.faenge >= 3) { s.monster = false; s.gefangen = true; s.sicher = true; S.gefangen++; D.behoben++; }
        } else { s.okTage++; s.due = plus(d, 2); if (s.okTage >= 2) s.sicher = true; }
      }
    }
    if (s.due > letzter && d < letzter) s.due = letzter;
    if (it.art === 'v' && warSicher !== s.sicher) sicherV += s.sicher ? 1 : -1;
    D.sicher = sicherV;
  }
  S.sicherV = sicherV;
  return S;
}

/** Streak mit zwei Jokern. Der heutige Tag zählt erst, wenn er geschafft ist, bricht aber nichts ab. */
export function streak(S, heute = tag()) {
  const tage = [...S.fertig.keys()].sort();
  let lauf = 0, joker = 2, vorher = null; const meilen = new Set();
  const luecke = (a, b) => { const f = abstand(a, b) - 1; if (f <= 0) return; if (f <= joker) joker -= f; else { lauf = 0; joker = 2; } };
  for (const d of tage) { if (vorher) luecke(vorher, d); lauf++; for (const m of [3, 7, 12]) if (lauf >= m) meilen.add(m); vorher = d; }
  if (vorher && vorher < heute) luecke(vorher, heute);
  return { lauf, joker, meilen };
}
export function punkte(S) {
  const w = { 3: 50, 7: 150, 12: 300 };
  return S.fertig.size * 50 + S.gefangen * 10 + [...streak(S).meilen].reduce((a, m) => a + w[m], 0);
}

/** Welche Lernplan-Schritte sind heute dran? Offenes wird auf die Resttage verteilt. */
export function heuteSchritte(S, plan, heute = tag()) {
  if (S.fertig.has(heute)) return S.fertig.get(heute).map(n => plan.schritte[n - 1]).filter(Boolean);
  const rest = abstand(heute, plan.pruefung);
  const fest = plan.schritte.filter(s => s.fest);
  if (rest <= 1) return [fest[1]];
  const erledigt = new Set([...S.fertig.entries()].filter(([d]) => d < heute).flatMap(([, s]) => s));
  const offen = plan.schritte.filter(s => !s.fest && !erledigt.has(s.n));
  if (rest === 2) return [fest[0], ...offen.filter(s => s.vok.length || s.gram.length)];
  if (!offen.length) return [fest[0]];
  return offen.slice(0, Math.max(1, Math.ceil(offen.length / (rest - 2))));
}

const streu = (id, d) => { let h = 2166136261; for (const c of id + d) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
/** Aufgaben eines Blocks. Schon Erledigtes von heute fehlt, dadurch lässt sich ein Block jederzeit fortsetzen. */
export function block(b, S, items, plan, heute = tag()) {
  const schritte = heuteSchritte(S, plan, heute), alle = [...items.values()], st = i => S.items.get(i.id);
  const heuteDran = i => st(i)?.tag === heute;
  const offenHeute = i => heuteDran(i) && st(i).falschTag === heute && !st(i).korrigiert;
  const misch = l => l.sort((x, y) => streu(x.id, heute) - streu(y.id, heute));
  const zahl = (bb, f) => alle.filter(i => heuteDran(i) && st(i).block === bb && f(i)).length;
  const schwach = i => { const s = st(i); return !s ? 1 : s.monster ? 0 : s.sicher ? 3 : 2; };
  const letzterSchritt = Math.max(...schritte.map(s => s.n));
  const themen = new Set([...S.fertig.values()].flat().concat(schritte.map(s => s.n)).flatMap(n => plan.schritte[n - 1].gram));
  if (!themen.size || letzterSchritt >= 11) for (const s of plan.schritte) for (const g of s.gram) themen.add(g);
  const nimm = (liste, n) => misch(liste.filter(i => !heuteDran(i))).sort((x, y) => schwach(x) - schwach(y)).slice(0, Math.max(0, n));
  if (b === 'A') return [...alle.filter(offenHeute).filter(i => st(i).block === 'A'), ...misch(alle.filter(i => st(i) && !heuteDran(i) && !st(i).sicher && st(i).due <= heute)).sort((x, y) => schwach(x) - schwach(y)).slice(0, Math.max(0, (letzterSchritt === 12 ? 20 : 15) - zahl('A', () => true)))];
  if (b === 'B') {
    const vok = new Set(schritte.flatMap(s => s.vok)), gram = new Set(schritte.flatMap(s => s.gram));
    const offen = alle.filter(offenHeute).filter(i => st(i).block === 'B');
    const neuV = misch(alle.filter(i => i.art === 'v' && vok.has(i.gruppe) && !st(i)));
    const ziel = gram.size ? 8 : 10, quelle = gram.size ? gram : themen;
    const rest = ziel - zahl('B', i => i.art === 'g');
    const g = alle.filter(i => i.art === 'g' && quelle.has(i.gruppe));
    const saetze = nimm(g.filter(i => !i.form), Math.min(rest, 6)), formen = nimm(g.filter(i => i.form), rest - saetze.length);
    return [...offen.filter(i => i.art === 'v'), ...neuV, ...offen.filter(i => i.art !== 'v'), ...formen, ...saetze];
  }
  if (b === 'C') {
    const offen = alle.filter(offenHeute).filter(i => st(i).block === 'C');
    const g = nimm(alle.filter(i => i.art === 'g' && themen.has(i.gruppe)), 8 - zahl('C', i => i.art === 'g'));
    const texte = [];
    for (const art of ['hoeren', 'lesen']) if (schritte.some(s => s[art])) {
      const qs = alle.filter(i => i.thema === art), begonnen = qs.find(i => heuteDran(i) && st(i).block === 'C');
      const grp = (begonnen || qs.find(i => !st(i)) || misch([...qs])[0])?.gruppe;
      texte.push(...qs.filter(i => i.gruppe === grp && !heuteDran(i)));
    }
    return [...offen, ...g, ...texte];
  }
  if (b === 'D') return misch(alle.filter(i => heuteDran(i) && st(i).falschTag === heute && st(i).block !== 'D')).slice(0, Math.max(0, 8 - zahl('D', () => true)));
  const pool = alle.filter(i => i.art !== 'mc' && (i.art === 'v' ? st(i) : themen.has(i.gruppe))), frisch = nimm(pool, 10);
  return [...frisch, ...misch(pool.filter(heuteDran)).sort((x, y) => schwach(x) - schwach(y)).slice(0, 10 - frisch.length)];
}
