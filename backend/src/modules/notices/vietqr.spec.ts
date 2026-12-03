import {
  crc16,
  findReference,
  paymentReference,
  transferContent,
  vietQrPayload,
} from './vietqr.js';

const CHARGE_ID = '1a2b3c4d-5e6f-4000-8000-000000000001';

describe('VietQR', () => {
  it('computes CRC-16/CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1');
  });

  it('builds a dynamic EMVCo payload with amount and content', () => {
    const payload = vietQrPayload({
      bankBin: '970436',
      accountNo: '0011001234567',
      amount: 1_250_000,
      content: 'BM1A2B3C4D5E 1203',
    });
    expect(payload).toBe(
      '000201010212' +
        '38570010A000000727' +
        '0127' +
        '0006970436' +
        '01130011001234567' +
        '0208QRIBFTTA' +
        '5303704' +
        '54071250000' +
        '5802VN' +
        '62210817BM1A2B3C4D5E 1203' +
        '6304' +
        crc16(payload.slice(0, -4)),
    );
    expect(payload.slice(-8, -4)).toBe('6304');
  });

  it('uses a static code when there is no amount', () => {
    const payload = vietQrPayload({
      bankBin: '970436',
      accountNo: '123',
      amount: 0,
      content: 'Phí dịch vụ',
    });
    expect(payload.startsWith('000201010211')).toBe(true);
    expect(payload).not.toContain('5400');
    expect(payload).toContain('0811Phi dich vu');
  });

  it('derives and finds the payment reference', () => {
    expect(paymentReference(CHARGE_ID)).toBe('BM1A2B3C4D5E');
    expect(transferContent(CHARGE_ID, 'A-1203')).toBe('BM1A2B3C4D5E A 1203');
    expect(findReference('MBVCB.123 bm1a2b3c4d5e a1203 chuyen tien')).toBe(
      'BM1A2B3C4D5E',
    );
    expect(findReference('BM 1A2B 3C4D 5E')).toBe('BM1A2B3C4D5E');
    expect(findReference('tien phi thang 11')).toBeUndefined();
  });
});
