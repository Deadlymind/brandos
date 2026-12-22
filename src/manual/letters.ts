// The letters of a type specimen in the language that the guide is read in. A
// typeface is chosen for the words it will carry, and those are not always
// written with A to Z.

export type Specimen = {
  /** The two letters that fill a page. */
  pair: string;
  /** The alphabet, line by line. A stroke marks where a line may break when a wide typeface needs two. */
  lines: readonly string[];
};

const latin = ["ABCDEFGHIJKLM|NOPQRSTUVWXYZ", "abcdefghijklm|nopqrstuvwxyz"];
const signs = "0123456789 &?!%@";

/** Languages in Latin letters: what they need beyond A to Z. */
const beyond: Record<string, string> = {
  de: "ÄÖÜ äöüß",
  es: "ÁÉÍÑÓÚÜ áéíñóúü",
  fr: "ÀÂÆÇÉÈÊËÎÏÔŒÙÛÜŸ àâæçéèêëîïôœùûüÿ",
  it: "ÀÈÉÌÒÙ àèéìòù",
  nl: "ÈÉËÏÓÖÜ èéëïóöü",
  pl: "ĄĆĘŁŃÓŚŹŻ ąćęłńóśźż",
  pt: "ÁÀÂÃÇÉÊÍÓÔÕÚ áàâãçéêíóôõú",
  tr: "ÇĞİÖŞÜ çğıöşü",
  vi: "ĂÂĐÊÔƠƯ ăâđêôơư áàảãạ",
};

/** Languages with a script of their own. A to Z follows, because names and addresses still need it. */
const scripts: Record<string, Specimen> = {
  ar: { pair: "أب", lines: ["ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي", "ء آ أ إ ؤ ئ ة ى"] },
  bn: { pair: "অআ", lines: ["অ আ ই ঈ উ ঊ ঋ এ ঐ ও ঔ", "ক খ গ ঘ ঙ চ ছ জ ঝ ঞ ট ঠ ড ঢ ণ ত থ দ ধ ন প ফ ব ভ ম য র ল শ ষ স হ"] },
  hi: { pair: "अआ", lines: ["अ आ इ ई उ ऊ ऋ ए ऐ ओ औ", "क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह"] },
  ja: { pair: "あア", lines: ["あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん", "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン"] },
  ko: { pair: "가나", lines: ["가나다라마바사아자차카타파하"] },
  ru: { pair: "Бб", lines: ["АБВГДЕЁЖЗИЙКЛМНО|ПРСТУФХЦЧШЩЪЫЬЭЮЯ", "абвгдеёжзийклмно|прстуфхцчшщъыьэюя"] },
  uk: { pair: "Єє", lines: ["АБВГҐДЕЄЖЗИІЇЙКЛ|МНОПРСТУФХЦЧШЩЬЮЯ", "абвгґдеєжзиіїйкл|мнопрстуфхцчшщьюя"] },
  ur: { pair: "اب", lines: ["ا ب پ ت ٹ ث ج چ ح خ د ڈ ذ ر ڑ ز ژ س ش ص ض ط ظ ع غ ف ق ک گ ل م ن ں و ہ ھ ء ی ے", "آ أ ؤ ئ ۂ"] },
  zh: { pair: "汉字", lines: ["天地玄黄宇宙洪荒|日月盈昃辰宿列张"] },
};

export function specimenOf(language: string): Specimen {
  const script = scripts[language];
  const extra = beyond[language];
  return { pair: script?.pair ?? "Aa", lines: [...(script?.lines ?? []), ...latin, ...(extra ? [extra] : []), signs] };
}
