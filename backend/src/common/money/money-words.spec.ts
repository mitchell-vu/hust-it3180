import { moneyInWords } from './money-words.js';

describe('moneyInWords', () => {
  it.each([
    [0, 'Không đồng'],
    [5, 'Năm đồng'],
    [10, 'Mười đồng'],
    [15, 'Mười lăm đồng'],
    [21, 'Hai mươi mốt đồng'],
    [24, 'Hai mươi tư đồng'],
    [55, 'Năm mươi lăm đồng'],
    [105, 'Một trăm linh năm đồng'],
    [110, 'Một trăm mười đồng'],
    [1000, 'Một nghìn đồng'],
    [70_000, 'Bảy mươi nghìn đồng'],
    [362_500, 'Ba trăm sáu mươi hai nghìn năm trăm đồng'],
    [1_005_000, 'Một triệu không trăm linh năm nghìn đồng'],
    [1_200_000, 'Một triệu hai trăm nghìn đồng'],
    [1_270_000, 'Một triệu hai trăm bảy mươi nghìn đồng'],
    [2_000_000_000, 'Hai tỷ đồng'],
    [1_000_000_001, 'Một tỷ không trăm linh một đồng'],
  ])('reads %i', (amount, words) => {
    expect(moneyInWords(amount)).toBe(words);
  });

  it('refuses negative and fractional amounts', () => {
    expect(() => moneyInWords(-1)).toThrow(RangeError);
    expect(() => moneyInWords(1.5)).toThrow(RangeError);
  });
});
