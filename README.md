# BandForge.ai — Static Web Project (v111)

Dự án web tĩnh hoàn chỉnh của **BandForge.ai — v111**, đã tách gọn `index.html`, `js/` và `data/*.json` — **không còn giới hạn 3,7 MB của Canvas**, sẵn sàng triển khai miễn phí lên **GitHub Pages** hoặc **Cloudflare Pages**, hỗ trợ cài như ứng dụng (PWA) trên iPhone & máy tính.

## Cấu trúc thư mục

```text
bandforge-ai-web/
├── index.html                        # Khung giao diện chính (~85 KB)
├── manifest.json                     # Cấu hình PWA (Add to Home Screen trên iPhone)
├── .nojekyll                         # Tắt Jekyll trên GitHub Pages
├── _headers                          # Cấu hình cache chuẩn trên Cloudflare Pages
├── data/                             # 7 gói dữ liệu JSON thuần (dễ mở rộng/bổ sung bản dịch)
│   ├── grammar-bank.json             # 3,264 câu Grammar + lý thuyết 32 bài học
│   ├── vocab-ielts-25-topics.json    # 5,000 từ vựng 25 chủ đề IELTS
│   ├── vocab-cefr-a1-b2.json         # 2,900 từ CEFR A1–B2
│   ├── vocab-cefr-c1-c2.json         # 2,022 từ CEFR C1–C2
│   ├── vocab-colloc-phrasal-t1.json  # 1,380 Collocations / Phrasal / Everyday / Prep / Task 1
│   ├── cambridge-1-10.json           # Ngân hàng Cambridge IELTS 1–10
│   └── cambridge-11-20.json          # Ngân hàng Cambridge IELTS 11–20 (đủ Cam 18 Reading T1–T4)
└── js/
    ├── ios-compat-shim.js            # Tương thích iOS Safari/WebKit
    ├── bootstrap.js                  # Nạp song song data/*.json + thanh tiến trình
    ├── app-core.js                   # Lõi ứng dụng BandForge.ai v111
    └── modules/                      # 14 mô-đun tính năng (Interview, WT1 SVG, Bridge, Word Portal...)
```

## Cách 1: Deploy lên Cloudflare Pages (Nhanh nhất — Kéo thả 1 phút)
1. Giải nén file `bandforge_ai_v111_static_web.zip` ra thư mục `bandforge-ai-web`.
2. Đăng nhập [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → chọn tab **Pages** → **Upload assets**.
3. Đặt tên dự án (ví dụ `bandforge-ai`), kéo thả toàn bộ thư mục `bandforge-ai-web` vào → bấm **Deploy site**.
4. Nhận link HTTPS ngay lập tức (dạng `https://bandforge-ai.pages.dev`). Mở trên iPhone Safari → bấm **Chia sẻ (Share)** → **Thêm vào Màn hình chính (Add to Home Screen)**.

## Cách 2: Deploy lên GitHub Pages (Miễn phí, dễ cập nhật phiên bản)
1. Tạo một repository mới trên GitHub (ví dụ `bandforge-ai`, chế độ Public).
2. Tải toàn bộ nội dung **bên trong** thư mục `bandforge-ai-web` (gồm `index.html`, `manifest.json`, `.nojekyll`, `data/`, `js/`) lên nhánh `main` (có thể kéo thả trực tiếp qua nút **Add file → Upload files** hoặc dùng `git push`).
3. Vào **Settings** → **Pages** → mục **Build and deployment**: chọn Source = **Deploy from a branch**, Branch = `main` / `/ (root)` → bấm **Save**.
4. Chờ ~1–2 phút, truy cập link `https://<ten-github>.github.io/bandforge-ai/`.

## Cách 3: Chạy thử trên máy tính (Local)
Do trình duyệt chặn `fetch('./data/*.json')` nếu mở trực tiếp bằng `file://`, hãy chạy 1 lệnh máy chủ cục bộ trong thư mục `bandforge-ai-web`:
```bash
python3 -m http.server 8080
```
Sau đó mở trình duyệt tại `http://localhost:8080`.
