// Seasons are not themes here: everything is derived from the 30-year mean temperature
// curve for Otaniemi (data/climate.json) for the chosen day of the year.
export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const ML = [31,29,31,30,31,30,31,31,30,31,30,31];
export const doy = (m, d) => ML.slice(0, m - 1).reduce((a, b) => a + b, 0) + d - 1;
export const dateOf = D => { let m = 0; D = Math.floor((D % 366 + 366) % 366); while (D >= ML[m]) D -= ML[m++]; return [m + 1, D + 1]; };
export const label = D => { const [m, d] = dateOf(D); return d + ' ' + MONTHS[m - 1]; };
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const EVENTS = [
  { id: 'kyykka', d: doy(2, 13), n: 'Kyykkä season', h: 13 },
  { id: 'wappu', d: doy(4, 30), n: 'Wappu', h: 13.75 },
  { id: 'juhannus', d: doy(6, 21), n: 'Midsummer', h: 22.6 },
  { id: 'fuksit', d: doy(9, 3), n: 'New fuksis', h: 12 },
  { id: 'otatarha', d: doy(9, 30), n: 'Otatarhan ajot', h: 15 },
  { id: 'perinne', d: doy(11, 4), n: 'Tradition week', h: 18 },
];
export const near = (D, id, w = 1.5) => { const e = EVENTS.find(e => e.id === id); return Math.abs(D - e.d) <= w; };
// Caps come out as April turns to May and are lowered on 30 September.
export const capSeason = D => D >= doy(4, 30) && D <= doy(9, 30);

export class Climate {
  constructor(c) {
    this.c = c; const n = 366;
    this.pack = new Float32Array(n); this.ice = new Float32Array(n);
    let p = 0, f = 0;
    for (let y = 0; y < 3; y++) for (let i = 0; i < n; i++) {
      const t = this.at('mean', i), tx = this.at('max', i);
      p = Math.max(0, p * .985 + this.at('snow', i) - Math.max(0, tx) * .5);     // cm, simple degree-day model
      f = Math.max(0, f + (t < 0 ? -t : -6 * t));                                 // freezing degree-days
      this.pack[i] = p; this.ice[i] = 2.4 * Math.sqrt(f);
    }
    this.bounds = this.thermal();
  }
  at(k, D) {
    const a = this.c[k], s = this.c.step; D = (D % 366 + 366) % 366;
    const i = Math.min(a.length - 1, Math.floor(D / s)), j = (i + 1) % a.length, w = i === a.length - 1 ? 366 - i * s : s;
    return lerp(a[i], a[j], (D - i * s) / w);
  }
  thermal() { // Finnish thermal seasons: winter < 0, summer > 10
    const o = {}; for (let D = 1; D < 366; D++) {
      const a = this.at('mean', D - 1), b = this.at('mean', D);
      if (a < 0 && b >= 0 && D < 180) o.spring = D; if (a < 10 && b >= 10) o.summer = D;
      if (a >= 10 && b < 10) o.autumn = D; if (a >= 0 && b < 0 && D > 200) o.winter = D;
    } return o;
  }
  season(D) { const b = this.bounds; return D < b.spring || D >= b.winter ? 'Winter' : D < b.summer ? 'Spring' : D < b.autumn ? 'Summer' : 'Autumn'; }
  temp(D, h) { const lo = this.at('min', D), hi = this.at('max', D); return lerp(lo, hi, .5 - .5 * Math.cos((h - 3) / 24 * 2 * Math.PI)); }
  state(D) {
    const t = this.at('mean', D), spring = D < 200, i = Math.floor(D) % 366, pack = this.pack[i], ice = this.ice[i];
    return {
      t, pack, ice, season: this.season(D),
      snow: ss(1, 14, pack), frozen: ss(4, 14, ice),
      leaf: spring ? ss(4.6, 10.5, t) : ss(4.8, 8.6, t),
      gold: spring ? 0 : 1 - ss(9.4, 13.2, t),
      litter: spring ? 0 : (1 - ss(7, 12, t)) * (1 - ss(1, 10, pack)),
      green: spring ? ss(1.5, 9, t) : lerp(.45, 1, ss(2, 11, t)),
    };
  }
}
// Solar position for Otaniemi (60.185 N, 24.827 E); clock time incl. summer time.
export function sun(D, h) {
  const dst = D >= 88 && D < 300 ? 3 : 2, g = 2 * Math.PI / 366 * (D + (h - dst) / 24);
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g));
  const ha = ((h * 60 + eq + 4 * 24.827 - 60 * dst) / 4 - 180) * Math.PI / 180, la = 60.185 * Math.PI / 180;
  const el = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const x = -Math.cos(dec) * Math.sin(ha), n = Math.cos(la) * Math.sin(dec) - Math.sin(la) * Math.cos(dec) * Math.cos(ha); // east, north
  return { el, dir: [x, Math.sin(el), -n] };
}
