// Writes guide.html, the plain-text companion, from the same data the game uses.  node tools/build_guide.mjs
import { writeFileSync } from 'node:fs';
import { PLACES, LABS, EVENT_TEXT } from '../src/places.js';
import { howto } from '../src/howto.js';
import { EVENTS, label } from '../src/season.js';
const e = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const DO = { cryo: 'Put five cooling steps in order to take a refrigerator from room temperature to the laboratory’s 1999 record of 100 picokelvin.', quantum: 'Build a small simulated two-qubit circuit and entangle the qubits. VTT and IQM’s 50-qubit computer is housed in Micronova.', ice: 'Steer a model icebreaker across the 40 by 40 metre tank.', design: 'Choose guild overalls and see how birch becomes Ioncell fabric.', sound: 'Compare a clap in Finland’s largest anechoic chamber with one in a stone hall. Background noise measures about −2 decibels.', sauna: 'Throw water on the stove, then dip in the sea.', books: 'A white hall with round roof lights. Find three lost books between the shelves and return them to the desk.', hall: 'A cave-like hall of pine and boulders. Light all seven fireplaces.', guild: 'Sofas, board games, coffee and a wall of overall patches.', sitsit: 'A seated dinner at long tables with songs. Raise your glass on the beat.' };
const sec = (t, a) => `<h2>${t}</h2>\n` + a.map(([h, p, s]) => `<section><h3>${e(h)}</h3><p>${e(p)}</p>${s ? `<p class="s">Sources: ${e(s)}</p>` : ''}</section>`).join('\n');
writeFileSync(new URL('../guide.html', import.meta.url), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Otaniemi Explorer text guide</title>
<meta name="claude:search" content="Text guide to Otaniemi Explorer: every campus place, lab and yearly event from the 3D game, described in plain words.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>:root{color-scheme:light dark}body{margin:0 auto;padding:32px 20px 64px;max-width:680px;font:18px/1.6 "Schibsted Grotesk",system-ui,sans-serif;background:light-dark(#fbfaf7,#141415);color:light-dark(#141415,#fbfaf7)}h1{font-size:40px;line-height:1.05;margin:24px 0 12px}h2{font-size:28px;margin:44px 0 8px}dl{display:grid;grid-template-columns:auto 1fr;gap:4px 18px;margin:0 0 12px}dt{font-weight:700}dd{margin:0}li{margin-bottom:8px}h3{font-size:20px;margin:24px 0 4px}p{margin:0 0 8px}a{color:light-dark(#a51016,#ff9a9d)}.s{font-size:15px;color:light-dark(#5d5c59,#b9b6af)}a:focus-visible{outline:3px solid;outline-offset:3px}</style></head><body>
<a href="index.html">Open the 3D game</a><main><h1>Otaniemi Explorer, in words</h1><p>Every place, lab and event in the game, without the 3D view. This is an unofficial fan project, not made by Aalto University or AYY.</p>
<h2>How to play</h2>
${howto()}
${sec('Places', PLACES.map(p => [p[1], p[4], p[5]]))}
${sec('Indoors', LABS.map(l => [l[1], DO[l[0]]]))}
${sec('The year', EVENTS.map(v => [EVENT_TEXT[v.id][0] + ', ' + label(v.d), EVENT_TEXT[v.id][1]]))}
<p class="s">Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p></main></body></html>
`);
