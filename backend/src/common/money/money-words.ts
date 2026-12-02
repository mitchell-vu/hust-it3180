const DIGITS = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
];
const UNITS = ['', 'nghìn', 'triệu'];

/** Đọc một nhóm ba chữ số. `full`: nhóm không đứng đầu nên đọc cả "không trăm", "linh". */
const readGroup = (group: number, full: boolean): string[] => {
  const hundreds = Math.floor(group / 100);
  const tens = Math.floor((group % 100) / 10);
  const ones = group % 10;
  const words: string[] = [];
  if (hundreds || full) words.push(DIGITS[hundreds]!, 'trăm');
  if (tens === 0) {
    if (ones && words.length) words.push('linh');
  } else if (tens === 1) {
    words.push('mười');
  } else {
    words.push(DIGITS[tens]!, 'mươi');
  }
  if (ones === 0) return words;
  if (ones === 1 && tens >= 2) words.push('mốt');
  else if (ones === 4 && tens >= 2) words.push('tư');
  else if (ones === 5 && tens >= 1) words.push('lăm');
  else words.push(DIGITS[ones]!);
  return words;
};

/** Đọc số nhỏ hơn một tỷ. `full`: có phần đứng trước (hàng tỷ) nên đọc đủ nhóm đầu. */
const readBelowBillion = (value: number, full: boolean): string[] => {
  const groups = [
    Math.floor(value / 1_000_000),
    Math.floor(value / 1000) % 1000,
    value % 1000,
  ];
  const words: string[] = [];
  groups.forEach((group, index) => {
    if (!group) return;
    words.push(...readGroup(group, full || words.length > 0));
    const unit = UNITS[2 - index];
    if (unit) words.push(unit);
  });
  return words;
};

const readNumber = (value: number): string[] => {
  if (value < 1_000_000_000) return readBelowBillion(value, false);
  const billions = Math.floor(value / 1_000_000_000);
  const rest = value % 1_000_000_000;
  return [
    ...readNumber(billions),
    'tỷ',
    ...(rest ? readBelowBillion(rest, true) : []),
  ];
};

/** Số tiền nguyên (đồng) bằng chữ cho biên lai, ví dụ 362500 → "Ba trăm sáu mươi hai nghìn năm trăm đồng". */
export const moneyInWords = (amount: number): string => {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError('Số tiền phải là số nguyên không âm.');
  }
  const text = amount === 0 ? 'không' : readNumber(amount).join(' ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} đồng`;
};
