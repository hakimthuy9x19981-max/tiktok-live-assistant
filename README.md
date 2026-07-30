# 📱 TikTok Live Assistant - Tool Chào & Cảm Ơn Tặng Quà (Hỗ Trợ APK Android)

Ứng dụng chuyên nghiệp dành cho **Streamer TikTok Live**: Tự động chọn ngẫu nhiên các mẫu câu chào người xem mới, cảm ơn người tặng quà bằng **Tên hiển thị (Nickname TikTok)**, phát giọng đọc Tiếng Việt chuẩn không bị đè âm thanh và ưu tiên luồng quà tặng.

---

## 🔥 Các Tính Năng Nổi Bật

1. **Hàng chờ âm thanh ƯU TIÊN (Priority Speech Queue)**:
   - **TẬP TRUNG TUYỆT ĐỐI**: Các câu đọc không bao giờ bị đè lên nhau. Phải đọc xong hoàn chỉnh người trước mới chuyển sang người sau (`onend` event).
   - **Ưu tiên cảm ơn quà**: Khi nhận được quà tặng, câu cảm ơn sẽ được đẩy lên vị trí **ưu tiên đọc trước** ngay khi câu hiện tại đọc xong.
2. **Dùng Tên Hiển Thị TikTok (Nickname)**:
   - Tự động lấy Nickname thân thiện của người xem (ví dụ: *"Hoàng Nam"*, *"Ngọc Trinh"*) để chào/cảm ơn thay vì đọc TikTok ID lằng nhằng.
3. **Mẫu Câu Chào & Cảm Ơn Ngẫu Nhiên (Random Templates)**:
   - Dễ dàng thêm/sửa/xóa các mẫu câu tùy thích.
   - Hỗ trợ các biến linh hoạt: `{user}` (Tên hiển thị), `{gift}` (Tên món quà), `{count}` (Số lượng quà).
4. **Bộ Giả Lập Live Stream (Simulator)**:
   - Thử nghiệm ngay lập tức các nút: *Giả lập người vào*, *Tặng hoa hồng*, *Tặng combo*, *Tặng quà khủng* mà không cần bật livestream thật.
5. **Giao Diện Chuẩn App Android**:
   - Phong cách Dark Mode Glassmorphism hiện đại, dễ thao tác trên điện thoại.

---

## 🚀 Cách Sử Dụng Ngay Trên Máy Tính / Điện Thoại

1. Mở file `index.html` trực tiếp trên trình duyệt Chrome / Cốc Cốc / Edge.
2. Tại tab **Livestream**: Nhập TikTok Username và bấm **Bắt đầu lắng nghe**.
3. Tại tab **Lời Chào** & **Cảm Ơn Quà**: Bạn có thể tùy chỉnh danh sách các câu ngẫu nhiên.
4. Bấm thử các nút **Giả lập** để kiểm tra giọng đọc Tiếng Việt!

---

## 🛠️ Hướng Dẫn Build Thành File APK Android

### Cách 1: Tự động Build bằng GitHub Actions (Khuyên dùng - Miễn Phí 100%)
1. Đẩy folder mã nguồn này lên một **Repository** trên GitHub của bạn.
2. Truy cập tab **Actions** trên GitHub, file workflow `build_apk.yml` sẽ tự động chạy trong khoảng 2 phút.
3. Khi chạy xong, bấm vào tab **Actions -> Build Android APK -> Artifacts** để tải trực tiếp file `TikTokLiveAssistant-APK.apk` về điện thoại để cài đặt!

### Cách 2: Cài đặt dạng PWA (Không cần build APK)
- Mở trang web trên trình duyệt Chrome của điện thoại Android.
- Nhấn vào menu 3 chấm **⋮** -> Chọn **"Thêm vào Màn hình chính" (Add to Home Screen)**.
- Ứng dụng sẽ hiển thị như 1 icon App trên điện thoại và chạy độc lập hoàn toàn.

---

## 📁 Cấu Trúc Mã Nguồn

- `index.html`: Giao diện ứng dụng dạng App di động.
- `styles.css`: Hệ thống CSS tối ưu với hiệu ứng chuyển động mượt mà.
- `app.js`: Động cơ xử lý hàng chờ âm thanh ưu tiên & chọn mẫu câu ngẫu nhiên.
- `.github/workflows/build_apk.yml`: Cấu hình tự động biên dịch file `.apk` Android.
- `capacitor.config.json` & `package.json`: Cấu hình nền tảng Android Native.
