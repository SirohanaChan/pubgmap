// 두벌식 자판 기준 영타 ↔ 한글 변환
const KEY_MAP = {
  q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
  Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ',
};

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ',
  'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

const VOWEL_COMBO = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
const JONG_COMBO = {
  'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ',
  'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ',
};
const SPLIT = {};
for (const [k, v] of Object.entries({ ...VOWEL_COMBO, ...JONG_COMBO })) SPLIT[v] = k;

const isVowel = (j) => JUNG.includes(j);
const isConsonant = (j) => CHO.includes(j) || JONG.includes(j);

function compose(cho, jung, jong) {
  return String.fromCharCode(0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong || ''));
}

// 영타 → 한글
function engToKor(text) {
  let out = '';
  let cho = null, jung = null, jong = null;

  const flush = () => {
    if (cho && jung) out += compose(cho, jung, jong);
    else out += (cho || '') + (jung || '') + (jong || '');
    cho = jung = jong = null;
  };

  for (const ch of text) {
    const j = KEY_MAP[ch] || KEY_MAP[ch.toLowerCase()];
    if (!j) { flush(); out += ch; continue; }

    if (isVowel(j)) {
      if (jong) {
        // 받침이 다음 글자의 초성으로 넘어감 (예: 닭 + ㅏ → 달가)
        let next;
        if (SPLIT[jong]) { [jong, next] = SPLIT[jong]; }
        else { next = jong; jong = null; }
        flush();
        cho = next; jung = j;
      } else if (jung && VOWEL_COMBO[jung + j]) {
        jung = VOWEL_COMBO[jung + j];
      } else if (cho && !jung) {
        jung = j;
      } else {
        flush(); jung = j;
      }
    } else {
      if (cho && jung && !jong && JONG.includes(j)) {
        jong = j;
      } else if (jong && JONG_COMBO[jong + j]) {
        jong = JONG_COMBO[jong + j];
      } else {
        flush(); cho = j;
      }
    }
  }
  flush();
  return out;
}

// 한글 → 영타
const REVERSE = {};
for (const [k, v] of Object.entries(KEY_MAP)) if (!REVERSE[v]) REVERSE[v] = k;

function jamoToKeys(j) {
  if (REVERSE[j]) return REVERSE[j];
  if (SPLIT[j]) return [...SPLIT[j]].map(jamoToKeys).join('');
  return j;
}

function korToEng(text) {
  let out = '';
  for (const ch of text) {
    const code = ch.charCodeAt(0) - 0xac00;
    if (code >= 0 && code < 11172) {
      const cho = CHO[Math.floor(code / 588)];
      const jung = JUNG[Math.floor((code % 588) / 28)];
      const jong = JONG[code % 28];
      out += jamoToKeys(cho) + jamoToKeys(jung) + (jong ? jamoToKeys(jong) : '');
    } else if (isVowel(ch) || isConsonant(ch)) {
      out += jamoToKeys(ch);
    } else {
      out += ch;
    }
  }
  return out;
}

// UI
const $ = (id) => document.getElementById(id);
const input = $('input'), output = $('output');
let mode = 'e2k';

const LABELS = {
  e2k: { in: '영어', out: '한글', ph: '' },
  k2e: { in: '한글', out: '영어', ph: '' },
};

function render() {
  output.textContent = mode === 'e2k' ? engToKor(input.value) : korToEng(input.value);
}

function setMode(m) {
  mode = m;
  document.querySelectorAll('.mode').forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
  $('inLabel').textContent = LABELS[m].in;
  $('outLabel').textContent = LABELS[m].out;
  input.placeholder = LABELS[m].ph;
  render();
}

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 1400);
}

async function copy() {
  const text = output.textContent;
  if (!text) return toast('복사할 내용이 없어요');
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  toast('복사했어요');
}

input.addEventListener('input', render);
document.querySelectorAll('.mode').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
$('copy').addEventListener('click', copy);
$('clear').addEventListener('click', () => { input.value = ''; render(); input.focus(); });
$('swap').addEventListener('click', () => {
  input.value = output.textContent;
  setMode(mode === 'e2k' ? 'k2e' : 'e2k');
  input.focus();
});
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); copy(); }
});
