// Text clean-up for the offline Thai voice (Meta MMS). The model only knows Thai letters, so numbers and symbols are
// spelled out the way a Thai narrator would say them, ๆ repeats the word before it, and anything else is dropped.

const DIGIT = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
const PLACE = ["", "สิบ", "ร้อย", "พัน", "หมื่น", "แสน"];

/** Read a whole number (string of digits) in Thai: 21 -> ยี่สิบเอ็ด, 1000001 -> หนึ่งล้านเอ็ด */
export function readInt(digits) {
  const s = String(digits).replace(/^0+(?=\d)/, "");
  if (s === "0") return DIGIT[0];
  if (s.length > 6) {
    const head = s.slice(0, -6), tail = s.slice(-6);
    const rest = tail.replace(/^0+/, "");
    return readInt(head) + "ล้าน" + (rest ? below1m(rest, true) : "");
  }
  return below1m(s, false);
}

// up to 6 digits; afterMillion: a lone 1 in the units is still "เอ็ด" (หนึ่งล้านเอ็ด)
function below1m(s, afterMillion) {
  let out = "";
  const n = s.length;
  for (let i = 0; i < n; i++) {
    const d = +s[i], pos = n - 1 - i;
    if (!d) continue;
    if (pos === 1) out += (d === 1 ? "" : d === 2 ? "ยี่" : DIGIT[d]) + "สิบ";
    else if (pos === 0) out += d === 1 && (n > 1 || afterMillion) ? "เอ็ด" : DIGIT[d];
    else out += DIGIT[d] + PLACE[pos];
  }
  return out;
}

const readDigits = (s) => [...s].map((c) => DIGIT[+c]).join("");

/** One number as written: 1,250 · 0.5 · 3.25 · 0812345678 (long runs and leading zeros are read digit by digit) */
export function readNumber(raw) {
  const s = raw.replace(/,/g, "");
  const [int, frac] = s.split(".");
  let out = int.length > 1 && int.startsWith("0") || int.length > 12 ? readDigits(int) : readInt(int);
  if (frac) out += "จุด" + readDigits(frac);
  return out;
}

const SYMBOL = { "%": "เปอร์เซ็นต์", "฿": "บาท", "$": "ดอลลาร์", "+": "บวก", "=": "เท่ากับ", "&": "และ", "@": "แอท" };

const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "word" }) : null;

/** ๆ repeats the previous word: บ่อยๆ -> บ่อยบ่อย, เร็วๆนี้ -> เร็วเร็วนี้ */
function expandMaiYamok(text) {
  if (!text.includes("ๆ")) return text;
  if (!segmenter) return text.replace(/ๆ/g, "");
  let out = "", last = "";
  for (const { segment, isWordLike } of segmenter.segment(text)) {
    if (segment.trim() === "ๆ") { out += last; continue; }
    if (segment.includes("ๆ")) { const w = segment.replace(/ๆ/g, ""); out += w + w; last = w; continue; }
    out += segment;
    if (isWordLike) last = segment;
  }
  return out;
}

/**
 * Text for the MMS Thai model. `allowed` is the model's character set (from tokens.txt); characters outside it become
 * spaces. Returns "" when nothing speakable is left (the caller then makes a short silence).
 */
export function forMms(text, allowed) {
  let t = String(text || "").normalize("NFC");
  t = t.replace(/[๐-๙]/g, (c) => String(c.charCodeAt(0) - 0x0e50));
  // ฿100 / $5 / 100฿ -> number then the currency word
  t = t.replace(/([฿$])\s?(\d[\d,]*(?:\.\d+)?)/g, (_, cur, num) => `${num}${cur}`);
  t = t.replace(/(\d[\d,]*(?:\.\d+)?)\s?(%|฿|\$)/g, (_, num, sym) => ` ${readNumber(num)}${SYMBOL[sym]} `);
  t = t.replace(/(\d)\s*[-–]\s*(\d)/g, "$1 ถึง $2"); // 3-5 วัน -> สาม ถึง ห้า วัน
  t = t.replace(/\d[\d,]*(?:\.\d+)?/g, (m) => ` ${readNumber(m.replace(/,$/, ""))} `);
  t = t.replace(/[%฿$+=&@]/g, (c) => ` ${SYMBOL[c]} `);
  t = expandMaiYamok(t);
  t = t.replace(/ฯ/g, ""); // ฯลฯ / abbreviations: drop the mark rather than mispronounce it
  t = t.replace(/ำ/g, "ํา"); // the model was trained on ำ split into nikhahit + aa (its token set has no ำ)
  t = t.replace(/\bvs\.?\b/gi, " กับ ");
  if (allowed) t = [...t].map((c) => (allowed.has(c) ? c : " ")).join("");
  return t.replace(/\s+/g, " ").trim();
}

export function mmsPhrases(text, maxLength = 120) {
  const phrases = [];
  // A decimal point belongs to its number, not a sentence boundary.
  for (const sentence of String(text).split(/(?<!\d)\.|\.(?!\d)|[!?。！？\n]+/u)) {
    let phrase = "";
    const words = segmenter ? [...segmenter.segment(sentence)].map((s) => s.segment) : [sentence];
    for (const word of words) {
      if (phrase && phrase.length + word.length > maxLength) {
        if (phrase.trim()) phrases.push(phrase.trim());
        phrase = "";
      }
      phrase += word;
    }
    if (phrase.trim()) phrases.push(phrase.trim());
  }
  return phrases;
}
