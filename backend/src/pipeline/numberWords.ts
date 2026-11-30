// Best-effort multilingual number-word dictionary for the offline extractor.
// Covers digits plus common romanized Hindi, Tamil and Telugu number words
// used in everyday construction-site speech (worker counts, bag counts).
// This is NOT a full grammar for any language -- irregular/compound forms
// beyond what's listed here will simply not be recognised and the sentence
// falls back to "please repeat" / a blank field. See README "known limits".

// word -> absolute value. Mixed-language utterances are supported because we
// don't try to detect which language a word belongs to -- we just look it up.
export const NUMBER_WORDS: Record<string, number> = {
  // English
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
  eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
  fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90,

  // Hindi (romanized, common spellings)
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6,
  che: 6, saat: 7, aath: 8, nau: 9, das: 10, dus: 10, gyarah: 11, baarah: 12,
  barah: 12, terah: 13, chaudah: 14, pandrah: 15, solah: 16, satrah: 17,
  atharah: 18, unnees: 19, bees: 20, bis: 20, pachchees: 25, pachees: 25,
  tees: 30, chalis: 40, chaalis: 40, pachaas: 50, pachas: 50, saath: 60,
  sattar: 70, assi: 80, nabbe: 90, sau: 100,

  // Tamil (romanized)
  onnu: 1, oru: 1, rendu: 2, moonu: 3, moondru: 3, naalu: 4, anju: 5,
  aaru: 6, ezhu: 7, ettu: 8, onbathu: 9, pathu: 10, pannendu: 12,
  padhinainthu: 15, padinainthu: 15, irupathu: 20, irupathainthu: 25,
  muppathu: 30, nalpathu: 40, aimpathu: 50, aimbathu: 50, nooru: 100,

  // Telugu (romanized) -- "rendu" (2) and "pannendu" (12) are shared with
  // the Tamil entries above since both languages use the same romanized word.
  okati: 1, moodu: 3, naalugu: 4, aidu: 5, edu: 7, enimidi: 8,
  tommidi: 9, padi: 10, padihenu: 15, iravai: 20,
  muppai: 30, nalabhai: 40, yabhai: 50, vanda: 100,
};

// Multiplier words combine with an accumulated value, e.g. "two hundred".
export const MULTIPLIER_WORDS: Record<string, number> = {
  hundred: 100, sau: 100, nooru: 100, vanda: 100,
  thousand: 1000, hazaar: 1000, hazar: 1000,
};

export interface NumberMatch {
  value: number;
  startWordIndex: number;
  endWordIndex: number; // inclusive
  raw: string;
}

/**
 * Scans a lowercased, whitespace-tokenized word array and finds contiguous
 * runs of digits / number-words, composing them (e.g. "two hundred fifty",
 * or digit "50"). Returns matches in reading order.
 */
export function findNumbers(words: string[]): NumberMatch[] {
  const matches: NumberMatch[] = [];
  let i = 0;
  while (i < words.length) {
    const w = words[i].replace(/[.,!?]/g, "");
    const digitVal = /^\d+$/.test(w) ? parseInt(w, 10) : null;
    const wordVal = NUMBER_WORDS[w];
    const isMultiplier = MULTIPLIER_WORDS[w] !== undefined;

    if (digitVal !== null || wordVal !== undefined) {
      const start = i;
      let current = digitVal !== null ? digitVal : wordVal;
      let j = i + 1;
      while (j < words.length) {
        const nw = words[j].replace(/[.,!?]/g, "");
        if (MULTIPLIER_WORDS[nw] !== undefined) {
          current = (current === 0 ? 1 : current) * MULTIPLIER_WORDS[nw];
          j++;
        } else if (NUMBER_WORDS[nw] !== undefined && NUMBER_WORDS[nw] < 100) {
          current += NUMBER_WORDS[nw];
          j++;
        } else {
          break;
        }
      }
      matches.push({
        value: current,
        startWordIndex: start,
        endWordIndex: j - 1,
        raw: words.slice(start, j).join(" "),
      });
      i = j;
    } else if (isMultiplier) {
      // standalone "hundred" with no preceding number, e.g. "hundred bags"
      matches.push({ value: MULTIPLIER_WORDS[w], startWordIndex: i, endWordIndex: i, raw: w });
      i++;
    } else {
      i++;
    }
  }
  return matches;
}

/** Pairs of commonly confused spoken numbers, for validation-stage flags. */
export const CONFUSABLE_PAIRS: [number, number][] = [
  [15, 50],
  [13, 30],
  [16, 60],
  [17, 70],
  [18, 80],
  [19, 90],
];

export function isConfusable(n: number): boolean {
  return CONFUSABLE_PAIRS.some((pair) => pair.includes(n));
}
