export interface PasswordRuleResult {
  id: number;
  title: string;
  hint: string;
  passed: boolean;
}

export interface GauntletContext {
  country: string;
  mathQuestion: string;
  mathAnswer: string;
  dayOfWeek: string;
}

// 15 real countries with <=2 vowels and 0 adjacent alphabet pairs (guarantees solvability with every weekday + Jynx)
export const GAUNTLET_COUNTRIES = [
  'Peru',
  'Chad',
  'Egypt',
  'Togo',
  'Mali',
  'Iran',
  'Iraq',
  'Laos',
  'Qatar',
  'Oman',
  'Syria',
  'Yemen',
  'Kenya',
  'Nepal',
  'Japan',
];

export const MATH_QUESTIONS: { q: string; a: string }[] = [
  { q: 'What is 7 × 8?', a: '56' },
  { q: 'What is 6 × 9?', a: '54' },
  { q: 'What is 8 × 9?', a: '72' },
  { q: 'What is 12 × 4?', a: '48' },
  { q: 'What is 9 × 7?', a: '63' },
  { q: 'What is 15 + 17?', a: '32' },
  { q: 'What is 11 × 6?', a: '66' },
  { q: 'What is 8 × 8?', a: '64' },
  { q: 'What is 14 + 27?', a: '41' },
  { q: 'What is 13 × 3?', a: '39' },
  { q: 'What is 25 + 18?', a: '43' },
  { q: 'What is 9 × 9?', a: '81' },
];

// 56 Pokémon names (>= 50 as required), including 0-vowel Jynx for guaranteed exact-5-vowel solvability
export const POKEMON_LIST = [
  'Jynx', 'Pikachu', 'Bulbasaur', 'Charmander', 'Squirtle', 'Eevee', 'Snorlax', 'Gengar',
  'Lucario', 'Mew', 'Mewtwo', 'Ditto', 'Onix', 'Abra', 'Ekans', 'Arbok', 'Muk', 'Zubat',
  'Vulpix', 'Oddish', 'Gloom', 'Paras', 'Meowth', 'Psyduck', 'Machop', 'Geodude', 'Ponyta',
  'Slowbro', 'Seel', 'Grimer', 'Shellder', 'Gastly', 'Krabby', 'Voltorb', 'Cubone', 'Koffing',
  'Rhyhorn', 'Chansey', 'Tangela', 'Horsea', 'Goldeen', 'Staryu', 'Scyther', 'Pinsir', 'Tauros',
  'Lapras', 'Porygon', 'Omanyte', 'Kabuto', 'Dratini', 'Chikorita', 'Cyndaquil', 'Totodile',
  'Umbreon', 'Espeon', 'Shinx', 'Snom',
];

// Valid two-letter chemical element symbols (case-sensitive)
export const ELEMENT_SYMBOLS = [
  'He', 'Li', 'Be', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'Cl', 'Ar', 'Ca', 'Sc', 'Ti', 'Cr', 'Mn',
  'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr', 'Rb', 'Sr', 'Zr', 'Nb',
  'Mo', 'Tc', 'Ru', 'Rh', 'Pd', 'Ag', 'Cd', 'In', 'Sn', 'Sb', 'Te', 'Xe', 'Cs', 'Ba', 'La',
  'Ce', 'Pt', 'Au', 'Hg', 'Tl', 'Pb', 'Bi', 'Po', 'At', 'Rn', 'Fr', 'Ra', 'Th', 'Pa', 'Ur',
];

export const SARCASTIC_PASSWORD_TOASTS = [
  'Your password strength: still weak.',
  'Most people give up here. Just saying.',
  'My grandma types faster than this.',
  'Rule violation detected. Again.',
  'Have you tried turning your brain off and on again?',
  'Security experts are weeping right now.',
  'This is a college app, not Fort Knox... actually it is now.',
  'Take a deep breath. Now realize it didn’t help.',
  'Fun fact: nobody has ever remembered this password.',
  'Your keyboard is filing a restraining order.',
  'Progress: 2 steps forward, 14 steps backward.',
  'Even a quantum computer refuses to guess this.',
  'You call that entropy? Cute.',
  'Still thinking? The deadline isn’t waiting.',
  'Hint: the answer involves tears.',
  'Somewhere a UX designer is laughing maniacally.',
  'Did you forget Rule 7? Of course you did.',
  'This password won’t save your GPA.',
  'Bold of you to assume you’re close.',
  'Loading your dignity... failed.',
  'Congrats on hitting the backspace key for the 90th time.',
  'Are we there yet? No.',
  'Rule 20 sends its warmest regards.',
  'Your patience meter is silently judging you.',
];

export const FAKE_LOADING_MESSAGES = [
  'Reticulating splines...',
  'Your password is being judged by the council...',
  'Consulting a suspiciously slow hamster wheel...',
  'Asking a Pokémon for approval...',
  'Double-checking that vowel count just to be petty...',
  'Still loading... or is it?',
  'Uploading vibes to nowhere...',
  'Almost done (legally cannot promise this)...',
  'Stuck at 99% for dramatic effect...',
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function createGauntletContext(): GauntletContext {
  const country = GAUNTLET_COUNTRIES[Math.floor(Math.random() * GAUNTLET_COUNTRIES.length)];
  const math = MATH_QUESTIONS[Math.floor(Math.random() * MATH_QUESTIONS.length)];
  const dayOfWeek = WEEKDAYS[new Date().getDay()];
  return { country, mathQuestion: math.q, mathAnswer: math.a, dayOfWeek };
}

export function reverseStr(s: string): string {
  return [...s].reverse().join('');
}

export function countVowels(s: string): number {
  return (s.match(/[aeiou]/gi) || []).length;
}

export function sumDigits(s: string): number {
  return (s.match(/\d/g) || []).reduce((acc, ch) => acc + Number(ch), 0);
}

export function countAdjacentAlphaPairs(s: string): number {
  let count = 0;
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i].toLowerCase();
    const b = s[i + 1].toLowerCase();
    if (/[a-z]/.test(a) && /[a-z]/.test(b)) {
      if (Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) === 1) {
        count += 1;
      }
    }
  }
  return count;
}

const ROMAN_RE = /(?<![A-Z])(?:M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3}))(?![A-Z])/g;

export function hasRomanNumeral(s: string): boolean {
  const matches = s.match(ROMAN_RE) || [];
  return matches.some((m) => m.length >= 2 || m === 'V' || m === 'X');
}

export function hasChemicalElement(s: string): boolean {
  return ELEMENT_SYMBOLS.some((sym) => s.includes(sym));
}

export function has8BitBinary(s: string): boolean {
  return /(?<![01])[01]{8}(?![01])/.test(s);
}

export function hasPokemon(s: string, allowMirrored = false): boolean {
  const low = s.toLowerCase();
  return POKEMON_LIST.some((p) => {
    const pl = p.toLowerCase();
    return low.includes(pl) || (allowMirrored && low.includes(reverseStr(pl)));
  });
}

function hasToken(s: string, token: string, allowMirrored = false, caseInsensitive = true): boolean {
  const hay = caseInsensitive ? s.toLowerCase() : s;
  const needle = caseInsensitive ? token.toLowerCase() : token;
  return hay.includes(needle) || (allowMirrored && hay.includes(reverseStr(needle)));
}

function evaluateCore19(pw: string, ctx: GauntletContext, allowMirroredTokens: boolean): boolean[] {
  const specialCount = (pw.match(/[^a-zA-Z0-9]/g) || []).length;
  const first3Rev = reverseStr(pw.slice(0, 3));
  return [
    pw.length >= 10, // 1
    /[A-Z]/.test(pw), // 2
    /\d/.test(pw), // 3
    specialCount >= 1, // 4
    pw.length > 0 && sumDigits(pw) === 25, // 5
    hasRomanNumeral(pw), // 6
    countVowels(pw) === 5, // 7
    hasToken(pw, ctx.country, allowMirroredTokens, true), // 8
    pw.length >= 6 && pw.slice(3).includes(first3Rev), // 9
    countAdjacentAlphaPairs(pw) === 1, // 10
    pw.length >= 2 && pw[0] === pw[pw.length - 1], // 11
    hasPokemon(pw, allowMirroredTokens), // 12
    hasToken(pw, ctx.dayOfWeek, allowMirroredTokens, true), // 13
    /[+\-*/=<>%^]/.test(pw), // 14
    pw.length > 0 && specialCount >= Math.max(1, Math.floor(pw.length / 10)), // 15
    hasToken(pw, ctx.mathAnswer, allowMirroredTokens, false), // 16
    hasChemicalElement(pw), // 17
    has8BitBinary(pw), // 18
    pw.length > 0 && pw.length % 7 === 0, // 19
  ];
}

export function evaluatePasswordRules(pw: string, ctx: GauntletContext): PasswordRuleResult[] {
  const forward = evaluateCore19(pw, ctx, false);
  const rev = reverseStr(pw);
  const backward = evaluateCore19(rev, ctx, true);
  const rule20Pass = pw.length > 0 && backward.every(Boolean);

  const meta: { id: number; title: string; hint: string }[] = [
    { id: 1, title: 'At least 10 characters long', hint: `Current length: ${pw.length}` },
    { id: 2, title: 'At least one uppercase letter', hint: 'Include A–Z' },
    { id: 3, title: 'At least one number', hint: 'Include 0–9' },
    { id: 4, title: 'At least one special character', hint: 'e.g. ! @ # $ _' },
    { id: 5, title: 'All digits sum to exactly 25', hint: `Current digit sum: ${sumDigits(pw)}` },
    { id: 6, title: 'Contains a standalone Roman numeral', hint: 'e.g. IV, IX, XII, XX' },
    { id: 7, title: 'Contains EXACTLY 5 vowels (a,e,i,o,u)', hint: `Current vowels: ${countVowels(pw)}` },
    { id: 8, title: `Contains the country "${ctx.country}"`, hint: 'Re-rolls on page load' },
    { id: 9, title: 'Contains reverse of its first 3 chars after them', hint: pw.length >= 3 ? `Need "${reverseStr(pw.slice(0, 3))}" after pos 3` : 'Type 3+ chars' },
    { id: 10, title: 'Exactly 1 pair of adjacent alphabet letters', hint: `Pairs found: ${countAdjacentAlphaPairs(pw)} (e.g. ab, bc, ts)` },
    { id: 11, title: 'First and last characters must be identical', hint: pw.length >= 2 ? `"${pw[0]}" vs "${pw[pw.length - 1]}"` : 'Keep typing' },
    { id: 12, title: 'Contains a Pokémon name (56+ supported)', hint: 'e.g. Jynx, Mew, Pikachu' },
    { id: 13, title: `Contains today’s weekday ("${ctx.dayOfWeek}")`, hint: 'Case-insensitive' },
    { id: 14, title: 'Contains a math symbol (+ - * / = < > % ^)', hint: 'At least one' },
    { id: 15, title: '1 special char for every 10 characters', hint: `Need ≥ ${Math.max(1, Math.floor(pw.length / 10))}` },
    { id: 16, title: `Contains answer to: ${ctx.mathQuestion}`, hint: 'Math check!' },
    { id: 17, title: 'Contains a 2-letter chemical element (case-sensitive)', hint: 'e.g. Fe, Na, Cu, Cr' },
    { id: 18, title: 'Contains an 8-bit binary number', hint: 'Exactly 8 consecutive 0/1 digits' },
    { id: 19, title: 'Total length must be divisible by 7', hint: `Length ${pw.length} (mod 7 = ${pw.length % 7})` },
    { id: 20, title: 'Must ALSO satisfy Rules 1–19 when reversed', hint: 'Tip: mirror structure like +!#...#!+ and CrrC; word/math tokens may mirror in reverse' },
  ];

  return meta.map((m, i) => ({
    ...m,
    passed: i < 19 ? forward[i] : rule20Pass,
  }));
}

/**
 * Deterministic generator used by the dev-only "Cheat" button & verification tests.
 * Proven to satisfy ALL 20 rules simultaneously for every (country, dayOfWeek, mathQuestion).
 */
export function generateValidPassword(ctx: GauntletContext): string {
  const c = ctx.country.toLowerCase();
  const d = ctx.dayOfWeek.toLowerCase();
  const pokemon = 'Jynx'; // 0 vowels, 0 adjacent alpha pairs

  const baseWords = [c, d, pokemon];
  const vowelCount = countVowels(baseWords.join('#'));
  const neededVowels = Math.max(0, 5 - vowelCount);
  const vowelPad = neededVowels > 0 ? `#${'a'.repeat(neededVowels)}` : '';

  const pairCount = countAdjacentAlphaPairs(baseWords.join('#'));
  const pairPad = pairCount === 0 ? '#bc' : ''; // 0 vowels, 1 adjacent pair (b-c)

  const mathSum = sumDigits(ctx.mathAnswer);
  const rem = 25 - mathSum;
  let remDigits = '';
  let left = rem;
  while (left > 0) {
    const take = Math.min(9, left);
    remDigits += String(take);
    left -= take;
  }

  // Symmetric ends: +!# ... #!+  (satisfies Rule 9, 11, 14 forward AND backward)
  // XX = standalone Roman numeral (0 vowels, 0 adjacent pairs, palindrome!)
  // CrrC = contains case-sensitive "Cr" BOTH forward AND backward!
  // 00000000 = strict 8-bit binary (digit sum = 0)
  const core = `+!#${c}#${d}#${pokemon}#XX#CrrC#${ctx.mathAnswer}#${remDigits}#00000000${vowelPad}${pairPad}`;
  const suffix = '#!+';

  let pad = '';
  while ((core.length + pad.length + suffix.length) % 7 !== 0) {
    pad += '#';
  }
  return core + pad + suffix;
}
