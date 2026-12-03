// Giả lập cổng thanh toán gửi kết quả giao dịch (UC-26), dùng để demo / kiểm thử tay.
// Cách dùng: npm run payment:simulate -- <số tiền> "<nội dung chuyển khoản>" [mã giao dịch]
// Ví dụ:     npm run payment:simulate -- 350000 "BM1A2B3C4D5E 1203"
import { createHmac, randomUUID } from 'node:crypto';

try {
  process.loadEnvFile();
} catch {
  // Không có .env: dùng biến môi trường sẵn có.
}

const [amountArg, content, externalId = `SIM-${randomUUID().slice(0, 8)}`] =
  process.argv.slice(2);
const secret = process.env.PAYMENT_WEBHOOK_SECRET;
if (!amountArg || !content || !secret) {
  console.error(
    'Cần PAYMENT_WEBHOOK_SECRET trong .env và tham số: <số tiền> "<nội dung>" [mã giao dịch]',
  );
  process.exit(1);
}

const payload = {
  externalId,
  amount: Number(amountArg),
  content,
  paidAt: new Date().toISOString(),
};
const signature = createHmac('sha256', secret)
  .update(
    [payload.externalId, payload.amount, payload.paidAt, payload.content].join(
      '|',
    ),
  )
  .digest('hex');
const url = `http://localhost:${process.env.PORT ?? 3000}/api/v1/payments/webhook`;
const response = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Signature': signature },
  body: JSON.stringify(payload),
});
console.log(response.status, await response.json());
