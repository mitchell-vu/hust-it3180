/**
 * Mã VietQR (chuẩn EMVCo của NAPAS) để chuyển khoản đúng số tiền và nội dung (UC-25).
 * Sinh tại máy chủ, không gọi dịch vụ ngoài: số tài khoản và nội dung không rời hệ thống.
 */

const field = (id: string, value: string): string =>
  `${id}${String(value.length).padStart(2, '0')}${value}`;

/** CRC-16/CCITT-FALSE (đa thức 0x1021, giá trị đầu 0xFFFF), 4 ký tự hex in hoa. */
export const crc16 = (input: string): string => {
  let crc = 0xffff;
  for (const byte of Buffer.from(input, 'utf8')) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
};

/** Bỏ dấu tiếng Việt và ký tự lạ: nhiều ngân hàng chỉ nhận nội dung chuyển khoản ASCII. */
export const toTransferText = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^0-9A-Za-z ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Mã đối chiếu của một dòng phải thu: "BM" + 10 ký tự hex đầu của id. */
export const paymentReference = (chargeId: string): string =>
  `BM${chargeId.replace(/-/g, '').slice(0, 10).toUpperCase()}`;

/** Tìm mã đối chiếu trong nội dung chuyển khoản (ngân hàng có thể chèn thêm chữ, đổi hoa thường). */
export const findReference = (content: string): string | undefined => {
  const match = /BM([0-9A-F]{10})/i.exec(content.replace(/\s+/g, ''));
  return match ? `BM${match[1]!.toUpperCase()}` : undefined;
};

/** Nội dung chuyển khoản: mã đối chiếu rồi mã căn, ví dụ "BM1A2B3C4D5E 1203". */
export const transferContent = (chargeId: string, apartmentCode: string) =>
  toTransferText(`${paymentReference(chargeId)} ${apartmentCode}`).slice(0, 25);

export interface VietQrInput {
  bankBin: string;
  accountNo: string;
  /** Số tiền (đ); 0 = để người chuyển tự nhập. */
  amount: number;
  content: string;
}

export const vietQrPayload = ({
  bankBin,
  accountNo,
  amount,
  content,
}: VietQrInput): string => {
  const beneficiary = field('00', bankBin) + field('01', accountNo);
  const merchant =
    field('00', 'A000000727') +
    field('01', beneficiary) +
    field('02', 'QRIBFTTA');
  const body =
    field('00', '01') +
    // 12 = mã dùng một lần (có số tiền), 11 = mã tĩnh.
    field('01', amount > 0 ? '12' : '11') +
    field('38', merchant) +
    field('53', '704') +
    (amount > 0 ? field('54', String(amount)) : '') +
    field('58', 'VN') +
    field('62', field('08', toTransferText(content)));
  const withCrcTag = `${body}6304`;
  return withCrcTag + crc16(withCrcTag);
};
