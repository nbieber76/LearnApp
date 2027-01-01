import * as K from './kern.js';
import * as Y from './sync.js';
import { esc, monster, saeulen } from './bild.js';

const $ = (s, r = document) => r.querySelector(s), app = $('#app'), nav = $('#nav');
const lies = (k, d) => { try { return JSON.parse(localStorage.getItem('la.' + k)) ?? d; } catch { return d; } };
let speicherFehler = false;
const merke = (k, v) => { try { localStorage.setItem('la.' + k, JSON.stringify(v)); speicherFehler = false; } catch { speicherFehler = true; } };
const zufall = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');

let plan, items, gram, S, seite = 'start', eltern = lies('eltern', false), syncText = '', laeuft = false, uebung = null;
let geraet = lies('geraet'); if (!geraet) merke('geraet', geraet = zufall(6));
let salt = lies('salt'); if (!salt) merke('salt', salt = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))));
let eigene = lies('eigene', []), fremd = lies('fremd', {}), shas = lies('shas', {}), hoch = lies('hoch', 0), zugang = lies('zugang');

const neuRechnen = () => { S = K.falte([...eigene, ...Object.values(fremd).flat()], items, plan); };
function ereignis(e) { eigene.push({ id: geraet + '-' + eigene.length + '-' + zufall(2), t: Date.now(), ...e }); merke('eigene', eigene); neuRechnen(); }

async function abgleich(laut) {
  if (!zugang || laeuft) return;
  laeuft = true; if (laut) { syncText = 'Gleiche ab …'; if (!uebung) zeige(); }
  try {
    const r = await Y.gleicheAb(zugang, { geraet, salt, eigene, fremd, shas, hoch });
    ({ fremd, shas, hoch } = r); merke('fremd', fremd); merke('shas', shas); merke('hoch', hoch);
    neuRechnen(); syncText = 'Zuletzt abgeglichen um ' + new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr.';
  } catch (e) { syncText = e.message; }
  laeuft = false; if (!uebung && seite !== 'mehr' || laut) zeige();
}

// ---------- Sprache ----------
let stimme;
const waehleStimme = () => { const l = speechSynthesis.getVoices().filter(v => /^fr([-_]FR)?/i.test(v.lang)); stimme = l.find(v => /fr[-_]FR/i.test(v.lang) && /premium|enhanced|erweitert|audrey|aurélie|thomas|amélie/i.test(v.name)) || l.find(v => /fr[-_]FR/i.test(v.lang)) || l[0]; };
if ('speechSynthesis' in window) { waehleStimme(); speechSynthesis.addEventListener?.('voiceschanged', waehleStimme); }
function sprich(text, tempo = .9) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/…/g, ' ')); u.lang = 'fr-FR'; u.rate = tempo; if (stimme) u.voice = stimme; speechSynthesis.speak(u);
}

// ---------- Seiten ----------
const BL = { A: ['Aufwärmen', 'Fällige Fehler und Wiederholungen', 5], B: ['Neuer Stoff', '', 10], C: ['Training', 'Wie in der Schulaufgabe', 10], D: ['Fehleranalyse', 'Die Fehler von heute', 5] };
function zeige(s = seite, oben) {
  seite = s; uebung = null; nav.hidden = false;
  nav.innerHTML = [['start', 'Heute'], ['monster', 'Monster'], ['stand', 'Stand'], ['mehr', 'Mehr']].map(([k, n]) => `<button data-s="${k}"${k === s ? ' aria-current="page"' : ''}>${n}</button>`).join('');
  app.innerHTML = { start: sStart, monster: sMonster, stand: sStand, mehr: sMehr }[s]();
  if (oben) { scrollTo(0, 0); app.focus({ preventScroll: true }); }
}
nav.onclick = e => { const b = e.target.closest('button'); if (b) zeige(b.dataset.s, true); };

const sync = () => (speicherFehler ? '<p class="hinweis">Der Speicher des Geräts ist voll. Neue Antworten gehen verloren.</p>' : '') + (zugang ? '' : `<div class="hinweis">Dein Stand liegt bisher nur auf diesem Gerät.<br><button data-tu="mehr">Abgleich einrichten</button></div>`);
function themaText(schritte) {
  const g = schritte.flatMap(s => s.gram).map(id => gram.themen.find(t => t.id === id).name), v = schritte.some(s => s.vok.length);
  return [v && 'Vokabeln', ...g].filter(Boolean).join(', ') || schritte[0].titel || 'Mix';
}
function sStart() {
  const heute = K.tag(), rest = K.abstand(heute, plan.pruefung), st = K.streak(S, heute), schritte = K.heuteSchritte(S, plan, heute), fertig = S.bloecke.get(heute) || new Set(), ganz = S.fertig.has(heute);
  const naechster = ['A', 'B', 'C', 'D'].find(b => !fertig.has(b));
  const weg = Array.from({ length: 12 }, (_, i) => `<i class="${i < S.fertig.size ? 'da' : i === S.fertig.size && !ganz ? 'jetzt' : ''}"></i>`).join('');
  return `<h1>${S.name ? 'Salut, ' + esc(S.name) + ' !' : 'Salut !'}</h1>
  <p class="leise">${rest > 1 ? `Noch ${rest} Tage bis zur Schulaufgabe.` : rest === 1 ? 'Morgen ist die Schulaufgabe.' : rest === 0 ? 'Heute ist die Schulaufgabe. Bonne chance !' : 'Die Schulaufgabe ist geschafft.'}</p>
  <div class="werte"><div><b>${K.punkte(S)}</b>Punkte</div><div><b>${st.lauf}</b>${st.lauf === 1 ? 'Tag' : 'Tage'} in Folge</div><div><b>${st.joker}</b>Joker</div></div>
  <div class="weg" role="img" aria-label="${S.fertig.size} von 12 Lerntagen geschafft">${weg}</div>${sync()}
  <div class="karte"><h2 style="margin-top:0">${ganz ? 'Heute ist alles geschafft' : 'Dein Lerntag'}</h2>
  <ul class="bloecke">${Object.entries(BL).map(([k, [n, t, m]]) => `<li class="${fertig.has(k) ? 'ok' : ''}"><span class="k" aria-hidden="true">${fertig.has(k) ? '✓' : ''}</span><span>${n}${fertig.has(k) ? '<span class="leise"> erledigt</span>' : ''}<small>${k === 'B' ? esc(themaText(schritte)) : t}, etwa ${m} Minuten</small></span></li>`).join('')}</ul>
  ${ganz || !naechster ? `<button class="haupt" data-tu="bonus">Bonusrunde mit 10 Aufgaben</button>` : `<button class="haupt" data-tu="block" data-b="${naechster}">${fertig.size ? 'Weiter: ' : 'Los geht’s: '}${BL[naechster][0]}</button>`}</div>`;
}
const loesung = i => i.art === 'mc' ? i.optionen[i.r] : i.art === 'g' ? i.frage.replace('___', i.a[0]).replace(/' /g, "'") : i.a[0];
function sMonster() {
  const wild = [], da = []; for (const [id, s] of S.items) if (s.monster) wild.push([items.get(id), s]); else if (s.gefangen) da.push([items.get(id), s]);
  const k = (l, g) => `<div class="monster">${l.map(([i, s]) => `<div>${monster(i.id, s.typ, 56, g)}<br>${K.TYPEN[s.typ].monster}<small>${esc(i.art === 'v' ? i.frage : i.hilfe || i.frage)}</small>${g ? '' : `<small>${s.faenge} von 3 Treffern</small>`}</div>`).join('')}</div>`;
  return `<h1>Monster</h1><p class="leise">Jeder Fehler weckt ein Monster. Triff es an drei verschiedenen Tagen mit der richtigen Antwort, dann ist es gefangen und bringt 10 Punkte.</p>
  <h2>Noch wild: ${wild.length}</h2>${wild.length ? k(wild, false) : '<p>Gerade ist keins unterwegs.</p>'}<h2>Gefangen: ${da.length}</h2>${da.length ? k(da, true) : '<p>Das erste kannst du frühestens am dritten Tag nach dem Fehler fangen.</p>'}`;
}
function themen() {
  const z = new Map([['u2', 'Vokabeln Unité 2'], ['u3', 'Vokabeln Unité 3'], ...gram.themen.map(t => [t.id, t.name]), ['lesen', 'Lesen'], ['hoeren', 'Hören']].map(([k, n]) => [k, { n, s: 0, a: 0, g: 0 }]));
  for (const i of items.values()) { const t = z.get(i.thema), s = S.items.get(i.id); t.g++; if (s?.sicher) t.s++; else if (s) t.a++; }
  return [...z.values()].filter(t => t.g);
}
function sStand() {
  const heute = K.tag(), vok = [...items.values()].filter(i => i.art === 'v').length, H = S.tage.get(heute), typen = {};
  for (const t of S.tage.values()) for (const [k, n] of Object.entries(t.typen)) typen[k] = (typen[k] || 0) + n;
  const top = Object.entries(typen).sort((a, b) => b[1] - a[1]), sek = [...S.tage.values()].reduce((a, t) => a + t.sek, 0);
  const erster = [...S.tage.keys()].sort()[0]; const tage = [];
  if (erster) for (let d = erster; d <= heute; d = K.plus(d, 1)) tage.push(d);
  const zeig = tage.slice(-13), w = f => zeig.map(d => S.tage.has(d) ? f(S.tage.get(d)) : null);
  let sich = 0; const sicher = tage.map(d => S.tage.has(d) ? sich = S.tage.get(d).sicher : sich).slice(-13);
  const fehler = [...S.items].filter(([, s]) => s.monster).sort((a, b) => b[1].falschTag.localeCompare(a[1].falschTag));
  const min = s => Math.round(s / 60);
  return `<h1>Zwischenstand</h1><div class="umschalt" role="group" aria-label="Ansicht"><button data-tu="eltern" data-v="0" aria-pressed="${!eltern}">Für dich</button><button data-tu="eltern" data-v="1" aria-pressed="${eltern}">Für Eltern</button></div>
  <div class="karte"><p>${S.fertig.size} von 12 Lerntagen geschafft. ${S.sicherV} von ${vok} Vokabeln sicher.${H ? ` Heute ${H.neu} neue Fehler, ${H.behoben} behoben.` : ''}${top[0] ? ` Größte Baustelle: ${K.TYPEN[top[0][0]].name}.` : ''}</p>${eltern ? `<p style="margin:0">Lernzeit gesamt ${min(sek)} Minuten${H ? `, heute ${min(H.sek)}` : ''}.</p>` : ''}</div>
  ${zeig.length ? saeulen('Sichere Vokabeln', zeig, [{ name: 'sicher', farbe: '--r1', werte: sicher }]) + saeulen('Trefferquote im ersten Versuch, in Prozent', zeig, [{ name: 'Quote', farbe: '--r1', werte: w(t => t.n ? Math.round(100 * t.ok / t.n) : 0) }], ' %', 100) + saeulen('Fehlerverlauf', zeig, [{ name: 'Neue Fehler', farbe: '--r2', werte: w(t => t.neu) }, { name: 'Behoben', farbe: '--r1', werte: w(t => t.behoben) }]) : '<p>Nach der ersten Übung siehst du hier deinen Verlauf.</p>'}
  ${eltern && zeig.length ? saeulen('Lernzeit in Minuten', zeig, [{ name: 'Minuten', farbe: '--r1', werte: w(t => min(t.sek)) }], ' Min.') : ''}
  <h2>Stand je Thema</h2><div class="karte"><p class="legende"><span><i style="background:var(--akzent)"></i>sicher</span><span><i style="background:color-mix(in srgb,var(--akzent) 45%,var(--karte))"></i>in Arbeit</span><span><i style="background:var(--linie)"></i>offen</span></p>${themen().map(t => `<div class="thema"><div class="z"><span>${esc(t.n)}</span><span class="leise">${t.s} / ${t.a} / ${t.g - t.s - t.a}</span></div><div class="stapel"><i class="s" style="width:${100 * t.s / t.g}%"></i><i class="a" style="width:${100 * t.a / t.g}%"></i></div></div>`).join('')}</div>
  <h2>${eltern ? 'Fehlertypen' : 'Deine Top 3 Baustellen'}</h2><div class="karte">${top.length ? top.slice(0, eltern ? 99 : 3).map(([k, n]) => `<p><b>${K.TYPEN[k].name}: ${n}</b><br><span class="leise">${K.TYPEN[k].tipp}</span></p>`).join('') : 'Noch keine Fehler.'}</div>
  <h2>Offene Fehler: ${fehler.length}</h2><div class="karte">${fehler.length ? `<ul class="fehler">${fehler.slice(0, 60).map(([id, s]) => { const i = items.get(id); return `<li>${monster(id, s.typ, 34)}<span><span class="leise">${esc(i.frage)}</span><br><b${i.art === 'mc' ? '' : ' lang="fr"'}>${esc(loesung(i))}</b>${s.gegeben ? `<br><s>${esc(s.gegeben)}</s>` : ''}</span></li>`; }).join('')}</ul>` : 'Gerade ist nichts offen.'}</div>`;
}
function sMehr() {
  return `<h1>Mehr</h1><h2>Spielername</h2><div class="karte"><p class="leise">Nimm einen Fantasienamen, nicht deinen echten.</p><label for="name">Spielername</label><input id="name" maxlength="20" autocomplete="off" value="${esc(S.name)}"><button class="neben" data-tu="name">Speichern</button></div>
  <h2>Abgleich zwischen Geräten</h2><div class="karte">${zugang ? `<p>${esc(syncText || 'Der Abgleich ist eingerichtet.')}</p><button class="haupt" data-tu="sync">Jetzt abgleichen</button>
  <details><summary>Weiteres Gerät einrichten</summary><p class="leise">Kopiere den Code und füge ihn auf dem anderen Gerät hier ein. Er enthält den Zugangsschlüssel. Schicke ihn nur dir selbst und veröffentliche ihn nie.</p><button class="neben" data-tu="kopiere">Code kopieren</button><p id="kop" class="leise" aria-live="polite"></p></details>
  <details><summary>Abgleich auf diesem Gerät beenden</summary><p class="leise">Dein Lernstand bleibt erhalten. Zum erneuten Einrichten brauchst du Schlüssel und Passwort oder den Code vom anderen Gerät.</p><button class="neben" data-tu="trennen">Beenden</button></details>` : `
  <p>Am zweiten Gerät reicht der Code vom ersten.</p><label for="code">Code vom ersten Gerät</label><input id="code" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="neben" data-tu="code">Mit Code verbinden</button>
  <details><summary>Erstes Gerät einrichten</summary><label for="token">GitHub-Zugangsschlüssel</label><input id="token" type="password" autocomplete="off" placeholder="github_pat_…"><label for="pw">Passwort für den Lernstand</label><input id="pw" autocomplete="off" autocapitalize="off" spellcheck="false" value="${Y.neuesPasswort()}"><p class="leise" style="margin-top:8px">Dieses Passwort ist zufällig erzeugt. Notiere es. Ohne Passwort lässt sich der gespeicherte Stand nicht mehr lesen.</p><button class="haupt" data-tu="verbinde">Verbinden</button></details><p id="fehl" class="leise" role="alert">${esc(syncText)}</p>`}</div>
  <h2>Stimme testen</h2><div class="karte"><p class="leise">Kommt kein Ton, prüfe am iPhone den Stummschalter und die Lautstärke.</p><button class="neben" data-tu="stimme">Bonjour anhören</button></div>`;
}

// ---------- Üben ----------
const verb = b => K.block(b, S, items, plan);
function starte(b) {
  const l = verb(b); uebung = { b, n: 0, liste: l, regeln: new Set(), mc: new Set() }; nav.hidden = true; scrollTo(0, 0);
  if (!l.length) return blockEnde();
  if (b === 'D') return analyse(); karte();
}
const kopf = () => `<div class="kopf"><button data-tu="raus" aria-label="Übung unterbrechen">✕</button><div class="balken" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(100 * uebung.n / (uebung.n + uebung.liste.length || 1))}"><i style="width:${100 * uebung.n / (uebung.n + uebung.liste.length || 1)}%"></i></div></div>`;
function analyse() {
  const t = {}; for (const i of uebung.liste) { const s = S.items.get(i.id); (t[s.typ] ||= []).push([i, s]); }
  app.innerHTML = kopf() + `<h1>Deine Fehler von heute</h1><p>Schau sie dir kurz an. Danach kommen sie noch einmal dran.</p>` + Object.entries(t).map(([k, l]) => `<div class="karte"><h2 style="margin-top:0">${K.TYPEN[k].name}</h2><p>${K.TYPEN[k].tipp}</p><ul class="fehler">${l.map(([i, s]) => `<li>${monster(i.id, k, 34)}<span>${i.art === 'g' ? '' : `<span class="leise">${esc(i.frage)}</span><br>`}<b>${esc(loesung(i))}</b>${s.gegeben ? `<br><s>${esc(s.gegeben)}</s>` : ''}</span></li>`).join('')}</ul></div>`).join('') + `<button class="haupt" data-tu="karte">Noch einmal versuchen</button>`;
}
function karte() {
  speechSynthesis?.cancel?.();
  const i = uebung.liste[0]; if (!i) return blockEnde();
  const th = i.art === 'g' && uebung.b === 'B' && gram.themen.find(t => t.id === i.gruppe);
  if (th && !uebung.regeln.has(th.id)) {
    uebung.regeln.add(th.id);
    app.innerHTML = kopf() + `<h1>${esc(th.name)}</h1><div class="karte" style="margin-top:14px">${th.regel}</div><button class="haupt" data-tu="karte">Verstanden, üben</button>`; scrollTo(0, 0); return;
  }
  uebung.start = Date.now(); uebung.offen = true;
  let h = kopf();
  if (i.art === 'mc') {
    h += i.thema === 'hoeren' ? `<p class="leise">Hörverständnis. Du kannst den Text auch langsamer hören.</p><div class="karte"><button class="haupt" data-tu="hoer">▶ Text anhören</button><button class="neben" data-tu="hoer" data-l="1">Langsam anhören</button>${'speechSynthesis' in window ? '' : '<p>Dieses Gerät kann nicht vorlesen.</p>'}</div>` : `<div class="karte" lang="fr"><b>${esc(i.text.titel)}</b><p style="margin:6px 0 0">${esc(i.text.text)}</p></div>`;
    h += `<p class="frage" id="fr"${i.thema === 'lesen' ? ' lang="fr"' : ''}>${esc(i.frage)}</p><div class="optionen">${i.optionen.map((o, n) => `<button class="neben" data-tu="opt" data-n="${n}"${i.thema === 'lesen' ? ' lang="fr"' : ''}>${esc(o)}</button>`).join('')}</div><div id="echo" aria-live="polite"></div>`;
  } else {
    const neu = i.art === 'v' && !S.items.has(i.id), art = i.art === 'v' && /^(un|une|des|le|la|les) |^l'/.test(i.a[0]);
    h += `<p class="leise">${i.art === 'v' ? (neu ? 'Neue Vokabel. Kennst du sie schon?' : 'Auf Französisch') + (art ? ' Mit Artikel.' : '') : esc(i.hilfe)}</p><p class="frage" id="fr"${i.art === 'g' ? ' lang="fr"' : ''}>${i.art === 'v' ? esc(i.frage) : esc(i.frage).replace('___', '<span class="luecke">&nbsp;</span>')}</p>
    <form id="f"><input id="ein" aria-labelledby="fr" lang="fr" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><div class="zeichen">${[...'éèêàâçùûîô', "'"].map(c => `<button type="button" data-tu="z" aria-label="Zeichen ${c === "'" ? 'Apostroph' : c}">${c}</button>`).join('')}</div><button class="haupt" id="pr">Prüfen</button><button type="button" class="neben" data-tu="wn" id="wn">Weiß ich nicht</button></form><div id="echo" aria-live="polite"></div>`;
  }
  app.innerHTML = h; scrollTo(0, 0);
  const f = $('#f'); if (f) { f.onsubmit = e => { e.preventDefault(); const v = $('#ein').value; if (v.trim()) antwort(v); else $('#ein').focus(); }; $('#ein').focus({ preventScroll: true }); }
}
function antwort(wert) {
  if (!uebung?.offen) return; uebung.offen = false;
  const i = uebung.liste.shift(), r = K.pruefe(i, wert), vorher = S.items.get(i.id), war = vorher?.monster, vf = vorher?.faenge || 0, mc = i.art === 'mc';
  ereignis({ k: 'a', i: i.id, o: r.ok, b: uebung.b, s: Math.min(90, Math.round((Date.now() - uebung.start) / 1000)), ...(r.ok < 1 ? { f: r.typ, g: mc ? i.optionen[wert] : wert.trim().slice(0, 80) } : {}) });
  uebung.n++; const s = S.items.get(i.id);
  if (r.ok < 1 && 'BC'.includes(uebung.b) && !mc) uebung.liste.splice(Math.min(4, uebung.liste.length), 0, i);
  let m = '';
  if (s.gefangen && war) m = `<div class="m">${monster(i.id, s.typ, 48, true)}<span>${K.TYPEN[s.typ].monster} gefangen. 10 Punkte für dich.</span></div>`;
  else if (s.monster && !war) m = `<div class="m">${monster(i.id, s.typ, 48)}<span>Ein ${K.TYPEN[s.typ].monster} ist aufgetaucht.</span></div>`;
  else if (s.monster && s.faenge > vf) m = `<div class="m">${monster(i.id, s.typ, 48)}<span>Treffer ${s.faenge} von 3.</span></div>`;
  const c = r.ok === 1 ? 'e1' : r.ok ? 'e5' : 'e0', t = r.ok === 1 ? 'Richtig' : r.typ === 'akzent' ? 'Fast richtig, achte auf den Akzent' : r.typ === 'schreibung' ? 'Fast richtig, achte auf die Schreibung' : r.typ === 'artikel' && i.art === 'v' ? 'Wort richtig, Artikel falsch' : mc || wert ? 'Noch nicht richtig' : 'Merk sie dir jetzt';
  if (mc) document.querySelectorAll('.optionen button').forEach((b, n) => { b.disabled = true; if (n === i.r) b.classList.add('richtig'); else if (n === wert) b.classList.add('falsch'); });
  else { $('#f').querySelectorAll('button,input').forEach(x => x.disabled = true); $('#pr').hidden = $('#wn').hidden = $('.zeichen').hidden = true; }
  const letzteFrage = mc && !uebung.liste.some(x => x.gruppe === i.gruppe);
  $('#echo').innerHTML = `<div class="echo ${c}"><p><b>${t}</b></p>${mc ? (i.warum ? `<p lang="fr">${esc(i.warum)}</p>` : '') : `<b class="l" lang="fr">${esc(loesung(i))}</b>`}${i.warum && !mc && r.ok < 1 ? `<p>${esc(i.warum)}</p>` : ''}${i.satz ? `<p lang="fr">${esc(i.satz)}</p>` : ''}${i.thema === 'hoeren' && letzteFrage ? `<p lang="fr">${esc(i.text.text)}</p>` : ''}${m}</div><button class="haupt" data-tu="karte" id="wei">Weiter</button>${mc ? '' : `<button class="neben" data-tu="sag">▶ Anhören</button>`}`;
  uebung.letzte = i; if (!mc) sprich(loesung(i));
  $('#wei').focus({ preventScroll: true }); $('#echo').scrollIntoView({ block: 'nearest' });
}
function blockEnde() {
  const b = uebung.b, n = uebung.n;
  if (b !== 'X') {
    if (!S.bloecke.get(K.tag())?.has(b)) ereignis({ k: 'block', b });
    const f = S.bloecke.get(K.tag());
    if (['A', 'B', 'C', 'D'].every(x => f.has(x)) && !S.fertig.has(K.tag())) { const vor = K.punkte(S), sch = K.heuteSchritte(S, plan).map(s => s.n); ereignis({ k: 'tag', s: sch }); uebung.plus = K.punkte(S) - vor; }
  }
  const ganz = uebung.plus, nx = b !== 'X' && ['A', 'B', 'C', 'D'].find(x => !S.bloecke.get(K.tag()).has(x));
  abgleich();
  app.innerHTML = kopf() + (ganz ? `<h1>Lerntag geschafft</h1><p>Du bekommst ${ganz} Punkte. Dein Streak: ${K.streak(S).lauf} ${K.streak(S).lauf === 1 ? 'Tag' : 'Tage'}.</p>` : `<h1>${b === 'X' ? 'Bonusrunde' : BL[b][0]} fertig</h1><p>${n ? `${n} Antworten gegeben.` : b === 'A' ? 'Heute ist noch nichts zu wiederholen.' : b === 'D' ? 'Heute gibt es keine Fehler zu besprechen.' : 'Hier ist heute nichts mehr offen.'}</p>`) + (nx ? `<button class="haupt" data-tu="block" data-b="${nx}">Weiter: ${BL[nx][0]}</button><button class="neben" data-tu="raus">Pause machen</button>` : `<button class="haupt" data-tu="raus">Zur Übersicht</button>`);
  scrollTo(0, 0);
}
async function verbinde(z) {
  const f = $('#fehl'); f.textContent = 'Verbinde …'; const alt = zugang; zugang = z; syncText = '';
  try { const r = await Y.gleicheAb(z, { geraet, salt, eigene, fremd, shas: {}, hoch: -1 }); ({ fremd, shas, hoch } = r); merke('zugang', z); merke('fremd', fremd); merke('shas', shas); merke('hoch', hoch); neuRechnen(); syncText = 'Verbunden. Ab jetzt läuft der Abgleich automatisch.'; zeige(); }
  catch (e) { zugang = alt; f.textContent = e.message; }
}
const TU = {
  mehr: () => zeige('mehr', true), block: b => starte(b.dataset.b), bonus: () => starte('X'), raus: () => { speechSynthesis?.cancel?.(); zeige('start', true); abgleich(); }, karte, wn: () => antwort(''), opt: b => antwort(+b.dataset.n),
  hoer: b => sprich(uebung.liste[0]?.thema === 'hoeren' && uebung.offen ? uebung.liste[0].text.text : uebung.letzte.text.text, b.dataset.l ? .6 : .85), sag: () => sprich(loesung(uebung.letzte), .75), stimme: () => sprich('Bonjour ! Tu es en forme aujourd’hui ?'),
  z: b => { const e = $('#ein'), a = e.selectionStart ?? e.value.length, z = e.selectionEnd ?? a; e.value = e.value.slice(0, a) + b.textContent + e.value.slice(z); e.focus(); e.setSelectionRange(a + 1, a + 1); },
  eltern: b => { eltern = b.dataset.v === '1'; merke('eltern', eltern); zeige(); }, name: () => { ereignis({ k: 'name', v: $('#name').value.trim().slice(0, 20) }); zeige('start', true); abgleich(); }, sync: () => abgleich(true),
  kopiere: async () => { try { await navigator.clipboard.writeText(Y.codeAus(zugang)); $('#kop').textContent = 'Kopiert. Füge den Code jetzt auf dem anderen Gerät ein.'; } catch { $('#kop').innerHTML = `Kopieren ging nicht. Markiere den Code selbst: <code>${esc(Y.codeAus(zugang))}</code>`; } },
  code: () => { const z = Y.ausCode($('#code').value); if (z) verbinde(z); else $('#fehl').textContent = 'Der Code ist unvollständig. Kopiere ihn auf dem ersten Gerät noch einmal.'; },
  verbinde: () => { const token = $('#token').value.trim(), pw = $('#pw').value.trim(); if (!token || pw.length < 12) $('#fehl').textContent = 'Bitte Zugangsschlüssel und ein Passwort mit mindestens 12 Zeichen eintragen.'; else verbinde({ token, pw }); },
  trennen: () => { zugang = null; localStorage.removeItem('la.zugang'); syncText = ''; zeige(); },
};
app.addEventListener('pointerdown', e => { if (e.target.closest('[data-tu=z]')) e.preventDefault(); });
app.addEventListener('click', e => { const t = e.target.closest('[data-tipp]'); if (t) { t.closest('figure').querySelector('.tipp').textContent = t.dataset.tipp; return; } const b = e.target.closest('[data-tu]'); if (b) TU[b.dataset.tu](b); });
for (const typ of ['mouseover', 'focusin']) app.addEventListener(typ, e => { const t = e.target.closest?.('[data-tipp]'); if (t) t.closest('figure').querySelector('.tipp').textContent = t.dataset.tipp; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (eigene.length !== hoch) abgleich(); } else { if (!uebung && seite === 'start') zeige(); abgleich(); } });
addEventListener('online', () => abgleich());

(async () => {
  try {
    const [p, v, g, t] = await Promise.all(['plan', 'vokabeln', 'grammatik', 'texte'].map(async n => { const r = await fetch(`content/franzoesisch/${n}.json`); if (!r.ok) throw 0; return r.json(); }));
    plan = p; gram = g; items = K.aufgaben(v, g, t); neuRechnen(); zeige(); abgleich(); navigator.storage?.persist?.();
  } catch (e) { console.error(e); app.innerHTML = '<h1>Die App konnte nicht laden</h1><p>Prüfe die Internetverbindung und lade die Seite neu.</p>'; }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
