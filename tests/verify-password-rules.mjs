// Exhaustive Node verification script for GoalPro's 20-Rule Password Gauntlet
// Run: node tests/verify-password-rules.mjs

const COUNTRIES = [
  'Peru','Chad','Egypt','Togo','Mali','Iran','Iraq','Laos','Qatar','Oman','Syria','Yemen','Kenya','Nepal','Japan',
];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MATHS = [
  { q: '7 × 8', a: '56' }, { q: '6 × 9', a: '54' }, { q: '8 × 9', a: '72' }, { q: '12 × 4', a: '48' },
  { q: '9 × 7', a: '63' }, { q: '15 + 17', a: '32' }, { q: '11 × 6', a: '66' }, { q: '8 × 8', a: '64' },
  { q: '14 + 27', a: '41' }, { q: '13 × 3', a: '39' }, { q: '25 + 18', a: '43' }, { q: '9 × 9', a: '81' },
];
const ELEMENTS = ['He','Li','Be','Ne','Na','Mg','Al','Si','Cl','Ar','Ca','Sc','Ti','Cr','Mn','Fe','Co','Ni','Cu','Zn'];
const POKEMON = ['Jynx','Pikachu','Bulbasaur','Mew','Ditto','Onix','Snorlax','Gengar'];

const rev = (s) => [...s].reverse().join('');
const vowels = (s) => (s.match(/[aeiou]/gi) || []).length;
const digitSum = (s) => (s.match(/\d/g) || []).reduce((a, c) => a + Number(c), 0);
const adjPairs = (s) => {
  let c = 0;
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i].toLowerCase(), b = s[i + 1].toLowerCase();
    if (/[a-z]/.test(a) && /[a-z]/.test(b) && Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) === 1) c++;
  }
  return c;
};
const romanRe = /(?<![A-Z])(?:M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3}))(?![A-Z])/g;
const hasRoman = (s) => (s.match(romanRe) || []).some((m) => m.length >= 2 || m === 'V' || m === 'X');
const hasBin = (s) => /(?<![01])[01]{8}(?![01])/.test(s);
const hasTok = (s, t, m) => s.toLowerCase().includes(t.toLowerCase()) || (m && s.toLowerCase().includes(rev(t).toLowerCase()));

function check19(pw, ctx, mirrored) {
  const sp = (pw.match(/[^a-zA-Z0-9]/g) || []).length;
  return [
    pw.length >= 10,
    /[A-Z]/.test(pw),
    /\d/.test(pw),
    sp >= 1,
    digitSum(pw) === 25,
    hasRoman(pw),
    vowels(pw) === 5,
    hasTok(pw, ctx.country, mirrored),
    pw.length >= 6 && pw.slice(3).includes(rev(pw.slice(0, 3))),
    adjPairs(pw) === 1,
    pw.length >= 2 && pw[0] === pw[pw.length - 1],
    POKEMON.some((p) => hasTok(pw, p, mirrored)),
    hasTok(pw, ctx.day, mirrored),
    /[+\-*/=<>%^]/.test(pw),
    sp >= Math.max(1, Math.floor(pw.length / 10)),
    hasTok(pw, ctx.math, mirrored),
    ELEMENTS.some((el) => pw.includes(el)),
    hasBin(pw),
    pw.length % 7 === 0,
  ];
}

function gen(ctx) {
  const c = ctx.country.toLowerCase();
  const d = ctx.day.toLowerCase();
  const base = [c, d, 'Jynx'].join('#');
  const vPad = vowels(base) < 5 ? '#' + 'a'.repeat(5 - vowels(base)) : '';
  const pPad = adjPairs(base) === 0 ? '#bc' : '';
  let left = 25 - digitSum(ctx.math), rem = '';
  while (left > 0) { const t = Math.min(9, left); rem += String(t); left -= t; }
  const core = `+!#${c}#${d}#Jynx#XX#CrrC#${ctx.math}#${rem}#00000000${vPad}${pPad}`;
  const suffix = '#!+';
  let pad = '';
  while ((core.length + pad.length + suffix.length) % 7 !== 0) pad += '#';
  return core + pad + suffix;
}

let total = 0, failures = 0;
for (const country of COUNTRIES) {
  for (const day of DAYS) {
    for (const math of MATHS) {
      total++;
      const ctx = { country, day, math: math.a };
      const pw = gen(ctx);
      const fwd = check19(pw, ctx, false);
      const bwd = check19(rev(pw), ctx, true);
      if (!fwd.every(Boolean) || !bwd.every(Boolean)) {
        failures++;
        console.error('FAIL', ctx, pw, { fwd, bwd });
      }
    }
  }
}

const sample = gen({ country: 'Peru', day: 'Friday', math: '56' });
console.log(`Tested ${total} combinations. Failures: ${failures}`);
console.log(`Sample valid password (Peru / Friday / 7×8=56):`);
console.log(sample);
console.log(`Length: ${sample.length} (mod 7 = ${sample.length % 7})`);
process.exit(failures > 0 ? 1 : 0);
