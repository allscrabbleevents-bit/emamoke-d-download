// EMAMOKE-D Scrabble Lexicon & 7-Level 365-Day Study Engine (Web/PWA)

export const LEXICONS = [
  { id: 'csw24', code: 'CSW24', fullName: 'Collins Scrabble Words 2024 (Default)', file: './lexicons/csw24.txt' },
  { id: 'nwl23', code: 'NWL23', fullName: 'NASPA Word List 2023 (USA/Canada)', file: './lexicons/nwl23.txt' },
  { id: 'nswl23', code: 'NSWL23', fullName: 'NASPA School Word List 2023', file: './lexicons/nswl23.txt' },
  { id: 'wwf', code: 'WWF', fullName: 'Words With Friends', file: './lexicons/wwf.txt' }
];

export const STUDY_LEVELS = [
  {
    id: 'beginner',
    title: 'Beginner',
    shortBadge: 'Beginner (2L+)',
    subtitle: 'Starts from 2-letter words & above',
    minWordLength: 2,
    phases: [
      { id: 'len2', title: '2-Letter Mastery', shortTitle: '2-Letter', startDay: 1, dayCount: 1 },
      { id: 'len3', title: '3-Letter Core', shortTitle: '3-Letter', startDay: 2, dayCount: 9 },
      { id: 'len4', title: '4-Letter Blocks', shortTitle: '4-Letter', startDay: 11, dayCount: 25 },
      { id: 'len5', title: '5-Letter Essentials', shortTitle: '5-Letter', startDay: 36, dayCount: 40 },
      { id: 'len6', title: '6-Letter Stems', shortTitle: '6-Letter', startDay: 76, dayCount: 55 },
      { id: 'len7', title: '7-Letter Bingos', shortTitle: '7-Letter', startDay: 131, dayCount: 75 },
      { id: 'len8', title: '8-Letter Bingos', shortTitle: '8-Letter', startDay: 206, dayCount: 80 },
      { id: 'len9plus', title: '9–15 Letter Extensions', shortTitle: '9+ Long', startDay: 286, dayCount: 80 }
    ]
  },
  {
    id: 'open',
    title: 'Open',
    shortBadge: 'Open (3L+)',
    subtitle: 'Starts from 3-letter words & above',
    minWordLength: 3,
    phases: [
      { id: 'len3', title: '3-Letter Core', shortTitle: '3-Letter', startDay: 1, dayCount: 10 },
      { id: 'len4', title: '4-Letter Blocks', shortTitle: '4-Letter', startDay: 11, dayCount: 25 },
      { id: 'len5', title: '5-Letter Essentials', shortTitle: '5-Letter', startDay: 36, dayCount: 40 },
      { id: 'len6', title: '6-Letter Stems', shortTitle: '6-Letter', startDay: 76, dayCount: 55 },
      { id: 'len7', title: '7-Letter Bingos', shortTitle: '7-Letter', startDay: 131, dayCount: 75 },
      { id: 'len8', title: '8-Letter Bingos', shortTitle: '8-Letter', startDay: 206, dayCount: 80 },
      { id: 'len9plus', title: '9–15 Letter Extensions', shortTitle: '9+ Long', startDay: 286, dayCount: 80 }
    ]
  },
  {
    id: 'intermediate',
    title: 'Intermediate',
    shortBadge: 'Intermediate (4L+)',
    subtitle: 'Starts from 4-letter words & above',
    minWordLength: 4,
    phases: [
      { id: 'len4', title: '4-Letter Blocks', shortTitle: '4-Letter', startDay: 1, dayCount: 30 },
      { id: 'len5', title: '5-Letter Essentials', shortTitle: '5-Letter', startDay: 31, dayCount: 45 },
      { id: 'len6', title: '6-Letter Stems', shortTitle: '6-Letter', startDay: 76, dayCount: 55 },
      { id: 'len7', title: '7-Letter Bingos', shortTitle: '7-Letter', startDay: 131, dayCount: 75 },
      { id: 'len8', title: '8-Letter Bingos', shortTitle: '8-Letter', startDay: 206, dayCount: 80 },
      { id: 'len9plus', title: '9–15 Letter Extensions', shortTitle: '9+ Long', startDay: 286, dayCount: 80 }
    ]
  },
  {
    id: 'master',
    title: 'Master',
    shortBadge: 'Master (5L+)',
    subtitle: 'Starts from 5-letter words & above',
    minWordLength: 5,
    phases: [
      { id: 'len5', title: '5-Letter Essentials', shortTitle: '5-Letter', startDay: 1, dayCount: 55 },
      { id: 'len6', title: '6-Letter Stems', shortTitle: '6-Letter', startDay: 56, dayCount: 65 },
      { id: 'len7', title: '7-Letter Bingos', shortTitle: '7-Letter', startDay: 121, dayCount: 80 },
      { id: 'len8', title: '8-Letter Bingos', shortTitle: '8-Letter', startDay: 201, dayCount: 85 },
      { id: 'len9plus', title: '9–15 Letter Extensions', shortTitle: '9+ Long', startDay: 286, dayCount: 80 }
    ]
  },
  {
    id: 'grand_master',
    title: 'Grand Master',
    shortBadge: 'Grand Master (6L+)',
    subtitle: 'Starts from 6-letter words & above',
    minWordLength: 6,
    phases: [
      { id: 'len6', title: '6-Letter Stems', shortTitle: '6-Letter', startDay: 1, dayCount: 80 },
      { id: 'len7', title: '7-Letter Bingos', shortTitle: '7-Letter', startDay: 81, dayCount: 95 },
      { id: 'len8', title: '8-Letter Bingos', shortTitle: '8-Letter', startDay: 176, dayCount: 100 },
      { id: 'len9plus', title: '9–15 Letter Extensions', shortTitle: '9+ Long', startDay: 276, dayCount: 90 }
    ]
  },
  {
    id: 'international_masters',
    title: 'International Masters',
    shortBadge: "Int'l Masters (7L+)",
    subtitle: 'Starts from 7-letter words & above (Alphagram)',
    minWordLength: 7,
    phases: [
      { id: 'len7', title: '7-Letter Bingos (Racks)', shortTitle: '7-Letter', startDay: 1, dayCount: 120 },
      { id: 'len8', title: '8-Letter Bingos (Racks)', shortTitle: '8-Letter', startDay: 121, dayCount: 130 },
      { id: 'len9plus', title: '9–15 Letter Extensions', shortTitle: '9+ Long', startDay: 251, dayCount: 115 }
    ]
  },
  {
    id: 'international_grand_masters',
    title: 'International Grand Masters',
    shortBadge: "Int'l GM (7L+ Elite)",
    subtitle: 'Starts from 7-letter words & above (High-Prob Elite)',
    minWordLength: 7,
    phases: [
      { id: 'len7_elite', title: '7-Letter High-Prob Bingos', shortTitle: '7L Elite', startDay: 1, dayCount: 120 },
      { id: 'len8_elite', title: '8-Letter High-Prob Bingos', shortTitle: '8L Elite', startDay: 121, dayCount: 130 },
      { id: 'len9plus', title: '9–15 Letter Extensions', shortTitle: '9+ Long', startDay: 251, dayCount: 115 }
    ]
  }
];

export const TOP_BINGO_STEMS = ['TISANE', 'SATIRE', 'RETINA', 'SENORA', 'STONER'];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const TILE_VALUES = [
  1, 3, 3, 2, 1, 4, 2, 4, 1, 8, 5, 1, 3,
  1, 1, 3, 10, 1, 1, 1, 1, 4, 4, 8, 4, 10
];
const TILE_FREQ = [
  9, 2, 2, 4, 12, 2, 3, 2, 9, 1, 1, 4, 2,
  6, 8, 2, 1, 6, 4, 6, 4, 2, 2, 1, 2, 1
];

export function getLexiconInfo(id) {
  return LEXICONS.find((l) => l.id === id) || LEXICONS[0];
}

export function getStudyLevel(id) {
  return STUDY_LEVELS.find((l) => l.id === id) || STUDY_LEVELS[0];
}

export function alphagram(word) {
  return word.toUpperCase().split('').sort().join('');
}

export function tileScore(word) {
  let score = 0;
  const u = word.toUpperCase();
  for (let i = 0; i < u.length; i++) {
    const idx = u.charCodeAt(i) - 65;
    if (idx >= 0 && idx < 26) score += TILE_VALUES[idx];
  }
  return score;
}

export function rackProbabilityScore(rack) {
  let score = 0;
  const u = rack.toUpperCase();
  for (let i = 0; i < u.length; i++) {
    const idx = u.charCodeAt(i) - 65;
    if (idx >= 0 && idx < 26) score += TILE_FREQ[idx];
  }
  return score;
}

export function isHighValueWord(word) {
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    if (c === 'J' || c === 'Q' || c === 'X' || c === 'Z') return true;
  }
  return false;
}

export function isVowelHeavy(word) {
  if (!word.length) return false;
  let v = 0;
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    if (c === 'A' || c === 'E' || c === 'I' || c === 'O' || c === 'U') v++;
  }
  return v * 2 >= word.length && v >= 2;
}

export function isAllConsonant(word) {
  if (!word.length) return false;
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    if (c === 'A' || c === 'E' || c === 'I' || c === 'O' || c === 'U') return false;
  }
  return true;
}

export function isQWithoutU(word) {
  return word.includes('Q') && !word.includes('U');
}

export function phaseForDay(day, level) {
  const clamped = Math.max(1, Math.min(365, day));
  for (const p of level.phases) {
    if (clamped >= p.startDay && clamped <= p.startDay + p.dayCount - 1) {
      return p;
    }
  }
  return level.phases[0];
}

export class LexiconEngine {
  constructor(rawText = '') {
    this.wordSet = new Set();
    this.allWords = [];
    this.wordsByLength = new Map();
    this._anagramIndex = null;
    this._bucketCache = new Map();
    this._hookCache = new Map();

    if (rawText) {
      const lines = rawText.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const w = lines[i].trim().toUpperCase();
        if (w.length > 0 && !this.wordSet.has(w)) {
          this.wordSet.add(w);
          this.allWords.push(w);
        }
      }
      this.allWords.sort();
      for (let i = 0; i < this.allWords.length; i++) {
        const w = this.allWords[i];
        let arr = this.wordsByLength.get(w.length);
        if (!arr) {
          arr = [];
          this.wordsByLength.set(w.length, arr);
        }
        arr.push(w);
      }
    }
  }

  get totalCount() {
    return this.allWords.length;
  }

  contains(word) {
    return this.wordSet.has(word.trim().toUpperCase());
  }

  _ensureAnagramIndex() {
    if (this._anagramIndex) return this._anagramIndex;
    const map = new Map();
    for (let i = 0; i < this.allWords.length; i++) {
      const w = this.allWords[i];
      const a = alphagram(w);
      let list = map.get(a);
      if (!list) {
        list = [];
        map.set(a, list);
      }
      list.push(w);
    }
    this._anagramIndex = map;
    return map;
  }

  anagrams(word) {
    const upper = word.trim().toUpperCase();
    const map = this._ensureAnagramIndex();
    return map.get(alphagram(upper)) || [upper];
  }

  hooks(word) {
    const upper = word.toUpperCase();
    const cached = this._hookCache.get(upper);
    if (cached) return cached;

    let front = '';
    let back = '';
    const frontWords = [];
    const backWords = [];

    for (let i = 0; i < 26; i++) {
      const ch = ALPHABET[i];
      const fc = ch + upper;
      if (this.wordSet.has(fc)) {
        front += ch;
        frontWords.push(fc);
      }
      const bc = upper + ch;
      if (this.wordSet.has(bc)) {
        back += ch;
        backWords.push(bc);
      }
    }
    const res = { front, back, frontWords, backWords };
    if (this._hookCache.size < 40000) this._hookCache.set(upper, res);
    return res;
  }

  _getBucket(phaseId) {
    if (this._bucketCache.has(phaseId)) return this._bucketCache.get(phaseId);
    let list = [];
    if (phaseId === 'len2') list = this.wordsByLength.get(2) || [];
    else if (phaseId === 'len3') list = this.wordsByLength.get(3) || [];
    else if (phaseId === 'len4') list = this.wordsByLength.get(4) || [];
    else if (phaseId === 'len5') list = this.wordsByLength.get(5) || [];
    else if (phaseId === 'len6') list = this.wordsByLength.get(6) || [];
    else if (phaseId === 'len7' || phaseId === 'len8') {
      const len = phaseId === 'len7' ? 7 : 8;
      const src = this.wordsByLength.get(len) || [];
      const keyed = src.map((w) => [alphagram(w), w]);
      keyed.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1));
      list = keyed.map((k) => k[1]);
    } else if (phaseId === 'len7_elite' || phaseId === 'len8_elite') {
      const len = phaseId === 'len7_elite' ? 7 : 8;
      const src = this.wordsByLength.get(len) || [];
      const ana = this._ensureAnagramIndex();
      const keyed = src.map((w) => {
        const a = alphagram(w);
        return [ana.get(a)?.length || 1, rackProbabilityScore(a), a, w];
      });
      keyed.sort((x, y) => {
        if (x[0] !== y[0]) return y[0] - x[0];
        if (x[1] !== y[1]) return y[1] - x[1];
        if (x[2] !== y[2]) return x[2] < y[2] ? -1 : 1;
        return x[3] < y[3] ? -1 : 1;
      });
      list = keyed.map((k) => k[3]);
    } else if (phaseId === 'len9plus') {
      for (let len = 9; len <= 15; len++) {
        const sub = this.wordsByLength.get(len);
        if (sub) {
          for (let i = 0; i < sub.length; i++) list.push(sub[i]);
        }
      }
    }
    this._bucketCache.set(phaseId, list);
    return list;
  }

  dayPlan(day, level) {
    const clamped = Math.max(1, Math.min(365, day));
    const phase = phaseForDay(clamped, level);
    const bucket = this._getBucket(phase.id);
    if (!bucket.length) return { day: clamped, level, phase, words: [] };
    const offset = clamped - phase.startDay;
    const startIdx = Math.floor((offset * bucket.length) / phase.dayCount);
    const endIdx = Math.floor(((offset + 1) * bucket.length) / phase.dayCount);
    if (startIdx >= endIdx || endIdx > bucket.length) {
      return { day: clamped, level, phase, words: [] };
    }
    return { day: clamped, level, phase, words: bucket.slice(startIdx, endIdx) };
  }

  wordOfTheDay(day, level) {
    const plan = this.dayPlan(day, level);
    if (!plan.words.length) return this.allWords[0] || null;
    // Sample up to 60 evenly spaced candidates to stay instant on large days
    const step = Math.max(1, Math.floor(plan.words.length / 60));
    const interesting = [];
    for (let i = 0; i < plan.words.length; i += step) {
      const w = plan.words[i];
      const h = this.hooks(w);
      if (h.front.length > 0 || h.back.length > 0) interesting.push(w);
    }
    const pool = interesting.length ? interesting : plan.words;
    return pool[(day * 37) % pool.length];
  }

  makeQuizQuestion(pool) {
    if (!pool || !pool.length) return null;
    const base = pool[Math.floor(Math.random() * pool.length)];
    if (Math.random() < 0.5) {
      return { displayedWord: base, isValid: true, baseRealWord: base };
    }
    const vowels = 'AEIOU';
    const consonants = 'BCDFGHKLMNPRSTVWYZ';
    const chars = base.split('');
    for (let attempt = 0; attempt < 24; attempt++) {
      const mutated = chars.slice();
      const pos = Math.floor(Math.random() * mutated.length);
      const isV = vowels.includes(mutated[pos]);
      const repl = isV ? vowels : consonants;
      mutated[pos] = repl[Math.floor(Math.random() * repl.length)];
      const cand = mutated.join('');
      if (cand !== base && !this.wordSet.has(cand)) {
        return { displayedWord: cand, isValid: false, baseRealWord: base };
      }
    }
    return { displayedWord: base, isValid: true, baseRealWord: base };
  }

  qWithoutUWords() { return this.allWords.filter((w) => isQWithoutU(w)); }
  twoLetterWords() { return this.wordsByLength.get(2) || []; }
  allConsonantWords() { return this.allWords.filter((w) => w.length <= 7 && isAllConsonant(w)); }
  vowelDumpWords() { return this.allWords.filter((w) => w.length <= 6 && isVowelHeavy(w)); }
  bingoStemMatches(stem) { return this._searchAnagram(stem.toUpperCase() + '.'); }

  search(query, mode, sort, filter) {
    const raw = (query || '').trim().toUpperCase();
    const starts = (filter.startsWith || '').trim().toUpperCase();
    const ends = (filter.endsWith || '').trim().toUpperCase();
    const must = (filter.mustContain || '').trim().toUpperCase();
    const filterActive = filter.minLength != null || filter.maxLength != null || starts || ends || must;

    let matches = [];
    if (mode === 'PATTERN') {
      if (!raw && !filterActive) matches = (this.wordsByLength.get(2) || []).slice();
      else if (!raw) matches = this.allWords.slice();
      else matches = this._searchPattern(raw);
    } else if (mode === 'ANAGRAM') {
      if (!raw && !filterActive) matches = [];
      else if (!raw) matches = this.allWords.slice();
      else matches = this._searchAnagram(raw);
    } else if (mode === 'SUBANAGRAM') {
      if (!raw && !filterActive) matches = [];
      else if (!raw) matches = this.allWords.slice();
      else matches = this._searchSubanagram(raw);
    } else if (mode === 'LENGTH') {
      matches = this._searchLength(raw);
    }

    if (filterActive) {
      matches = matches.filter((w) => {
        if (filter.minLength != null && w.length < filter.minLength) return false;
        if (filter.maxLength != null && w.length > filter.maxLength) return false;
        if (starts && !w.startsWith(starts)) return false;
        if (ends && !w.endsWith(ends)) return false;
        if (must) {
          for (let i = 0; i < must.length; i++) {
            const c = must[i];
            if (c >= 'A' && c <= 'Z' && !w.includes(c)) return false;
          }
        }
        return true;
      });
    }

    return this._sortWords(matches, sort);
  }

  groupByRack(words, sort) {
    const map = new Map();
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const a = alphagram(w);
      let arr = map.get(a);
      if (!arr) {
        arr = [];
        map.set(a, arr);
      }
      arr.push(w);
    }
    const groups = [];
    for (const [k, v] of map.entries()) {
      v.sort();
      groups.push({ alphagram: k, words: v });
    }
    if (sort === 'DECREASING') {
      groups.sort((a, b) => b.alphagram.length - a.alphagram.length || b.words.length - a.words.length || (a.alphagram < b.alphagram ? -1 : 1));
    } else if (sort === 'INCREASING') {
      groups.sort((a, b) => a.alphagram.length - b.alphagram.length || (a.alphagram < b.alphagram ? -1 : 1));
    } else if (sort === 'ALPHA_ZA') {
      groups.sort((a, b) => (a.alphagram > b.alphagram ? -1 : 1));
    } else if (sort === 'SCORE_DESC') {
      groups.sort((a, b) => tileScore(b.alphagram) - tileScore(a.alphagram) || (a.alphagram < b.alphagram ? -1 : 1));
    } else {
      groups.sort((a, b) => (a.alphagram < b.alphagram ? -1 : 1));
    }
    return groups;
  }

  statistics(words) {
    const lenMap = new Map();
    const startMap = new Map();
    const racks = new Set();
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      lenMap.set(w.length, (lenMap.get(w.length) || 0) + 1);
      if (w.length) startMap.set(w[0], (startMap.get(w[0]) || 0) + 1);
      racks.add(alphagram(w));
    }
    const byLength = Array.from(lenMap.entries()).sort((a, b) => a[0] - b[0]).map(([length, count]) => ({ length, count }));
    const topStarts = Array.from(startMap.entries()).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 12).map(([letter, count]) => ({ letter, count }));
    return { totalWords: words.length, uniqueRacks: racks.size, byLength, topStarts };
  }

  _searchPattern(raw) {
    const hasMulti = raw.includes('@') || raw.includes('*');
    let pat = '^';
    let fixedLen = 0;
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (c === '.' || c === '?') { pat += '[A-Z]'; fixedLen++; }
      else if (c === '@' || c === '*') { pat += '[A-Z]*'; }
      else if (c >= 'A' && c <= 'Z') { pat += c; fixedLen++; }
    }
    pat += '$';
    let re;
    try { re = new RegExp(pat); } catch { return []; }
    const pool = (!hasMulti && fixedLen > 0) ? (this.wordsByLength.get(fixedLen) || []) : this.allWords;
    return pool.filter((w) => re.test(w));
  }

  _searchAnagram(raw) {
    const req = new Int32Array(26);
    let singleBlanks = 0;
    let hasMulti = false;
    let letterCount = 0;
    let lettersOnly = '';

    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (c >= 'A' && c <= 'Z') {
        req[c.charCodeAt(0) - 65]++;
        letterCount++;
        lettersOnly += c;
      } else if (c === '.' || c === '?') singleBlanks++;
      else if (c === '@' || c === '*') hasMulti = true;
    }

    const minLen = letterCount + singleBlanks;
    if (minLen === 0 && !hasMulti) return [];
    if (singleBlanks === 0 && !hasMulti) {
      const map = this._ensureAnagramIndex();
      return (map.get(alphagram(lettersOnly)) || []).slice();
    }

    const candidates = [];
    if (!hasMulti) {
      const list = this.wordsByLength.get(minLen);
      if (list) for (let i = 0; i < list.length; i++) candidates.push(list[i]);
    } else {
      for (let len = Math.max(2, minLen); len <= 15; len++) {
        const list = this.wordsByLength.get(len);
        if (list) for (let i = 0; i < list.length; i++) candidates.push(list[i]);
      }
    }

    const wc = new Int32Array(26);
    const out = [];
    for (let k = 0; k < candidates.length; k++) {
      const w = candidates[k];
      wc.fill(0);
      for (let i = 0; i < w.length; i++) {
        const idx = w.charCodeAt(i) - 65;
        if (idx >= 0 && idx < 26) wc[idx]++;
      }
      let ok = true;
      let extra = 0;
      for (let i = 0; i < 26; i++) {
        if (wc[i] < req[i]) { ok = false; break; }
        extra += wc[i] - req[i];
      }
      if (ok && (hasMulti ? extra >= singleBlanks : extra === singleBlanks)) out.push(w);
    }
    return out;
  }

  _searchSubanagram(raw) {
    const rack = new Int32Array(26);
    let singleBlanks = 0;
    let hasMulti = false;
    let letterCount = 0;

    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (c >= 'A' && c <= 'Z') { rack[c.charCodeAt(0) - 65]++; letterCount++; }
      else if (c === '.' || c === '?') singleBlanks++;
      else if (c === '@' || c === '*') hasMulti = true;
    }

    const maxLen = hasMulti ? 15 : Math.min(15, letterCount + singleBlanks);
    if (maxLen < 2) return [];
    if (hasMulti) return this.allWords.slice();

    const wc = new Int32Array(26);
    const out = [];
    for (let len = 2; len <= maxLen; len++) {
      const list = this.wordsByLength.get(len);
      if (!list) continue;
      for (let k = 0; k < list.length; k++) {
        const w = list[k];
        wc.fill(0);
        for (let i = 0; i < w.length; i++) {
          const idx = w.charCodeAt(i) - 65;
          if (idx >= 0 && idx < 26) wc[idx]++;
        }
        let needed = 0;
        for (let i = 0; i < 26; i++) {
          if (wc[i] > rack[i]) {
            needed += wc[i] - rack[i];
            if (needed > singleBlanks) break;
          }
        }
        if (needed <= singleBlanks) out.push(w);
      }
    }
    return out;
  }

  _searchLength(raw) {
    if (!raw) return (this.wordsByLength.get(2) || []).slice();
    const tokens = raw.split(/[\s,]+/).filter(Boolean);
    let minLen = null;
    let maxLen = null;
    let reqLetters = '';

    for (const t of tokens) {
      if (t.includes('-')) {
        const parts = t.split('-');
        const a = parseInt(parts[0], 10);
        const b = parseInt(parts[1], 10);
        if (!Number.isNaN(a) && !Number.isNaN(b)) {
          minLen = Math.min(a, b);
          maxLen = Math.max(a, b);
        }
      } else if (/^\d+$/.test(t)) {
        const exact = parseInt(t, 10);
        minLen = exact;
        maxLen = exact;
      } else {
        for (const c of t) if (c >= 'A' && c <= 'Z') reqLetters += c;
      }
    }

    const lo = Math.max(2, minLen == null ? 2 : minLen);
    const hi = Math.min(15, maxLen == null ? 15 : maxLen);
    if (lo > hi) return [];

    const out = [];
    for (let len = lo; len <= hi; len++) {
      const list = this.wordsByLength.get(len);
      if (!list) continue;
      if (!reqLetters) {
        for (let i = 0; i < list.length; i++) out.push(list[i]);
      } else {
        for (let i = 0; i < list.length; i++) {
          const w = list[i];
          let ok = true;
          for (let j = 0; j < reqLetters.length; j++) {
            if (!w.includes(reqLetters[j])) { ok = false; break; }
          }
          if (ok) out.push(w);
        }
      }
    }
    return out;
  }

  _sortWords(words, sort) {
    const arr = words.slice();
    if (sort === 'DECREASING') arr.sort((a, b) => b.length - a.length || (a < b ? -1 : a > b ? 1 : 0));
    else if (sort === 'INCREASING') arr.sort((a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0));
    else if (sort === 'ALPHA_ZA') arr.sort((a, b) => (a > b ? -1 : a < b ? 1 : 0));
    else if (sort === 'SCORE_DESC') arr.sort((a, b) => tileScore(b) - tileScore(a) || b.length - a.length || (a < b ? -1 : 1));
    else arr.sort();
    return arr;
  }
}
