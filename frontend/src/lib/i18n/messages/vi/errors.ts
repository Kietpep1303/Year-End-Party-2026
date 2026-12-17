import type { errors as en } from "../en/errors";

export const errors: typeof en = {
  generic: "Đã xảy ra lỗi. Vui lòng thử lại.",
  network: "Không kết nối được máy chủ. Kiểm tra kết nối rồi thử lại.",
  validation: "Có trường không hợp lệ. Kiểm tra lại rồi thử lại.",
  participantNotFound: "Người này không còn trong danh sách. Danh sách đã tải lại.",
  participantCodeExists: "Mã nhân viên này đã có trong danh sách.",
  rosterInvalid: "Có dòng trong danh sách không đọc được. Sửa lại rồi thử lại.",
  numberRangeInvalid: "Số nhỏ nhất không được lớn hơn số lớn nhất.",
  boardNotFound: "Chưa có bảng nào. Hãy tạo bảng mới trước.",
  boardHidden: "Bảng đang ẩn trên màn chiếu. Hãy hiện bảng trước.",
  rerollInProgress: "Đang quay lại. Hãy hoàn tất trước.",
  rerollPhaseInvalid: "Lượt quay lại đã sang bước khác. Màn hình đã cập nhật.",
  cellNotRevealed: "Chỉ quay lại được thẻ đã bốc.",
  notEnoughParticipants: "Không còn ai để bốc.",
  cellNotFound: "Thẻ này không có trên bảng.",
  showRunning: "Màn chiếu đang ở một scene show. Chuyển sang Scene 04 trước.",
};
