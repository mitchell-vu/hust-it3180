/**
 * Tiện ích cho các `Mock*Repository` còn lại (hộ khẩu, nhân khẩu, tạm trú, thu phí) trong lúc backend
 * chưa có API cho chúng. Khi mọi feature đã gọi API thật, xoá cả thư mục `mocks/`.
 */

/**
 * Giả lập độ trễ mạng. Muốn xem kỹ trạng thái loading (skeleton…), đặt trong console:
 * `localStorage.setItem("bluemoon.mock.latency", "3000")` rồi tải lại trang; xoá key để về mặc định.
 */
export const simulateLatency = (ms = 400) => {
    const override = Number(localStorage.getItem("bluemoon.mock.latency"));
    return new Promise((resolve) => setTimeout(resolve, override > 0 ? override : ms));
};
