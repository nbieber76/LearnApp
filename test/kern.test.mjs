import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as K from '../js/kern.js';
import * as Y from '../js/sync.js';
const J = n => JSON.parse(readFileSync(new URL(`../content/franzoesisch/${n}.json`, import.meta.url)));
const plan = J('plan'), items = K.aufgaben(J('vokabeln'), J('grammatik'), J('texte'));
const zeit = d => new Date(d + 'T15:00:00').getTime();
const a = (d, i, o, x = {}) => ({ id: d + i + o + Math.random(), t: zeit(d), k: 'a', i, o, b: 'B', s: 5, ...x });
const v = (fr, alt) => ({ art: 'v', a: [fr, ...(alt || [])], typ: 'vokabel' }), g = (l, typ = 'partizip') => ({ art: 'g', a: [l], typ });

test('Antworten prüfen', () => {
  assert.deepEqual(K.pruefe(v('la vie'), 'La vie '), { ok: 1 });
  assert.equal(K.pruefe(v('la vie'), 'le vie').typ, 'artikel');
  assert.equal(K.pruefe(v('la vie'), 'vie').typ, 'artikel');
  assert.equal(K.pruefe(v('une veste'), 'la veste').ok, 1);
  assert.equal(K.pruefe(v('un anorak'), 'l’anorak').ok, 1);
  assert.deepEqual(K.pruefe(v('Ça me plaît.'), 'ca me plait'), { ok: 0.5, typ: 'akzent' });
  assert.deepEqual(K.pruefe(v('une chaussure'), 'une chausure'), { ok: 0.5, typ: 'schreibung' });
  assert.equal(K.pruefe(v('ne … que'), 'ne...que').ok, 1);
  assert.equal(K.pruefe(g("n'a pas pris"), 'n’a pas pris').ok, 1);
  assert.equal(K.pruefe(g("n'a pas pris"), "n'a pas prendu").typ, 'partizip');
  assert.equal(K.pruefe(g('avons dû'), 'avons du').typ, 'akzent');
  assert.equal(K.pruefe(g('au', 'jouer'), 'à le').typ, 'au');
  assert.equal(K.pruefe(g("à l'", 'au'), 'à l’').ok, 1);
  assert.equal(K.pruefe(v('la vie'), '').ok, 0);
});
test('Jede Musterlösung gilt als richtig', () => { for (const i of items.values()) assert.equal(K.pruefe(i, i.art === 'mc' ? i.r : i.a[0]).ok, 1, i.id); });
test('Kein passé composé mit être in Aufgaben und Texten', () => {
  const s = JSON.stringify([...items.values()]);
  assert.doesNotMatch(s, /\b(suis|es|est|sommes|êtes|sont) (all|ven|part|sort|rentr|arriv|mont|descend|tomb|rest|entr|retourn)(é|u|i)/);
});
test('Monster wird nach drei Treffern an drei Tagen gefangen', () => {
  const ev = [a('2027-01-02', 'g6-1', 0, { f: 'partizip' }), a('2027-01-02', 'g6-1', 1)];
  ev[1].t += 1000;
  let s = K.falte(ev, items, plan).items.get('g6-1');
  assert.equal(s.faenge, 0); assert.equal(s.due, '2027-01-03');
  for (const d of ['03', '05', '09']) ev.push(a('2027-01-' + d, 'g6-1', 1));
  const S = K.falte(ev, items, plan); s = S.items.get('g6-1');
  assert.ok(s.gefangen && s.sicher && !s.monster); assert.equal(S.gefangen, 1);
  assert.deepEqual(K.falte([...ev].reverse().concat(ev), items, plan).gefangen, 1);
});
test('Streak, Joker und Punkte', () => {
  const t = d => ({ id: 't' + d, t: zeit('2027-01-' + d), k: 'tag', s: [1] });
  const S = K.falte(['02', '03', '05'].map(t), items, plan);
  assert.deepEqual([K.streak(S, '2027-01-06').lauf, K.streak(S, '2027-01-06').joker], [3, 1]);
  assert.equal(K.punkte(S), 200);
  assert.equal(K.streak(S, '2027-01-10').lauf, 0);
});
test('Lernplan verteilt Offenes und hält die letzten beiden Tage frei', () => {
  const leer = K.falte([], items, plan), n = d => K.heuteSchritte(leer, plan, d).map(s => s.n);
  assert.deepEqual(n('2027-01-02'), [1]); assert.deepEqual(n('2027-01-07'), [1, 2]);
  assert.equal(n('2027-01-12')[0], 11); assert.deepEqual(n('2027-01-13'), [12]); assert.deepEqual(n('2027-01-20'), [12]);
});
test('Simulation: zwölf Tage laufen durch, jeder Block endet, der Stoff kommt vollständig dran', () => {
  const ev = []; let u = 7; const z = () => (u = u * 16807 % 2147483647) / 2147483647;
  for (let n = 2; n <= 13; n++) {
    const d = `2027-01-${String(n).padStart(2, '0')}`; let t = zeit(d), zahl = 0;
    for (const b of 'ABCD') {
      let l = K.block(b, K.falte(ev, items, plan), items, plan, d), schutz = 0;
      while (l.length) {
        assert.ok(++schutz < 300, 'Endlosschleife ' + d + b);
        const i = l.shift(), o = z() < .65 ? 1 : 0; zahl++;
        ev.push({ id: 'e' + ev.length, t: t += 1000, k: 'a', i: i.id, o, b, s: 8, ...(o ? {} : { f: i.typ }) });
        if (!l.length && 'BC'.includes(b)) l = K.block(b, K.falte(ev, items, plan), items, plan, d);
      }
      ev.push({ id: 'b' + d + b, t: t += 1000, k: 'block', b });
    }
    ev.push({ id: 't' + d, t: t += 1000, k: 'tag', s: K.heuteSchritte(K.falte(ev, items, plan), plan, d).map(s => s.n) });
    console.log(d, K.falte(ev, items, plan).fertig.get(d).join(), 'Antworten', zahl);
  }
  const S = K.falte(ev, items, plan);
  assert.equal(S.fertig.size, 12);
  for (const i of items.values()) if (i.art === 'v') assert.ok(S.items.has(i.id), i.id);
});
test('Verschlüsselung und Übertragungscode', async () => {
  const pw = Y.neuesPasswort(), salt = crypto.getRandomValues(new Uint8Array(16));
  const c = await Y.verschluessele([{ x: 'très privé' }], pw, salt);
  assert.ok(!c.includes('privé')); assert.deepEqual(await Y.entschluessele(c, pw), [{ x: 'très privé' }]);
  await assert.rejects(Y.entschluessele(c, pw + 'x'));
  assert.deepEqual(Y.ausCode(Y.codeAus({ token: 't', pw })), { token: 't', pw }); assert.equal(Y.ausCode('Unsinn'), null);
});
