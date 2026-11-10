# Hướng dẫn đưa giao diện mới nhất sang máy công ty

> **Cảnh báo về bản vá cũ:** Bản clone hiện tại có commit nền
> `04cf4fd1d83cded11fff003b767ecf48e820106c`. File
> `HNM-KitchenOS-home-changes.patch` được tạo trước đó dựa trên
> `e721682a1d88b358b381c7d0426fbdd7a1507a83`, không phải commit này.
> Không áp dụng bản vá cũ vào clone `04cf4fd`: bản vá mới tương thích
> chưa được tạo và kiểm tra. Các bước áp dụng bản vá bên dưới chỉ mô tả
> bản vá cũ; cần cập nhật hướng dẫn khi bản vá mới sẵn sàng.

## Đọc phần này trước: bạn đang có hai loại dự án khác nhau

Ảnh Supabase cho thấy có **hai dự án cơ sở dữ liệu**:

| Tên trong Supabase | Vai trò | Dùng khi nào |
|---|---|---|
| `hnm-kitchenos` — `eu-west-1` | Dự án gốc/đang có | Không chọn để thử giao diện mới, trừ khi người phụ trách xác nhận rõ đây là môi trường được phép dùng. |
| `hnm-kitchenos-staging` — `ap-northeast-1` | Dự án staging mới | Dùng để kết nối thử giao diện, nếu người phụ trách xác nhận đây đúng là staging và cho phép bạn sử dụng. |

Hai mục trên là **hai cơ sở dữ liệu Supabase**, không phải hai bản mã nguồn. Mã nguồn được tải từ repository GitHub `TechSinh/hnm-kitchenos`. Ứng dụng sẽ kết nối tới một dự án Supabase khi bạn cấu hình file `.env.local`.

> **Cảnh báo go-live:** Tên `staging` trong ảnh không đủ để chứng minh môi trường đó an toàn. Tài liệu bàn giao hiện có ghi nhận nhãn môi trường từng không khớp tên dự án. Trước khi nhập URL/key, hãy nhờ người phụ trách xác nhận bằng project reference/URL rằng dự án bên phải thực sự là staging. Không chạy lệnh migration, `supabase link`, `supabase db push`, hoặc lệnh triển khai database trong lúc làm theo hướng dẫn này.

## Mục tiêu và các bước tổng quát

Bạn sẽ:

1. Mang **file bản vá mã nguồn** từ máy nhà sang máy công ty.
2. Clone một bản mã nguồn sạch từ GitHub trên máy công ty.
3. Áp dụng bản vá để có giao diện mới nhất đã làm ở nhà.
4. Chạy ứng dụng, kết nối staging đã được xác nhận, rồi kiểm tra giao diện.
5. Đẩy thay đổi lên một nhánh GitHub riêng để tiếp tục làm việc ở cả hai nơi.

Bản vá có mã nguồn cập nhật và hai component mới. Bản vá không chứa `node_modules`, `dist`, file `.env.local`, hay cấu hình kết nối Supabase cục bộ.

---

## A. Ở máy nhà: lấy và chuyển bản vá

### Bước A1 — Tải đúng file

Tải file **`HNM-KitchenOS-home-changes.patch`** được đính kèm trong cuộc trò chuyện này. Lưu vào thư mục dễ tìm, ví dụ `Downloads`.

Đây là file đưa các thay đổi chưa có trên GitHub sang máy công ty. Chỉ clone GitHub thôi sẽ không có những thay đổi đó.

### Bước A2 — Chuyển file sang máy công ty

Chép file `.patch` qua USB hoặc dịch vụ lưu trữ được công ty cho phép. Không cần chép cả thư mục dự án, `node_modules`, hay `dist`.

Không gửi kèm file `.env.local`, mật khẩu, hay khóa `service_role`. Giữ nguyên thư mục dự án cũ ở nhà cho tới khi xác nhận bản vá đã được đưa lên GitHub.

**Lưu ý:** Bản vá tương ứng với trạng thái mã nguồn lúc được tạo. Nếu sau đó bạn tiếp tục sửa ở nhà, những sửa đổi mới chưa nằm trong file này; cần tạo bản vá mới trước khi mang đi.

---

## B. Ở máy công ty: tải mã nguồn từ GitHub

### Bước B1 — Chuẩn bị công cụ

Cài Git for Windows và Node.js phiên bản 20 trở lên theo quy định IT. Sau đó mở **PowerShell**.

### Bước B2 — Clone repository vào một thư mục mới

Chạy từng lệnh:

```powershell
cd $HOME\Documents
git clone https://github.com/TechSinh/hnm-kitchenos.git
cd .\hnm-kitchenos
```

`git clone` tạo thư mục mã nguồn mới, sạch; không ghi đè thư mục nào trên máy nhà. Nếu GitHub yêu cầu, đăng nhập bằng tài khoản có quyền truy cập repository.

### Bước B3 — Kiểm tra đúng phiên bản nền

Chạy:

```powershell
git rev-parse HEAD
```

Với bản vá hiện tại, kết quả phải là:

```text
e721682a1d88b358b381c7d0426fbdd7a1507a83
```

Nếu kết quả khác, **dừng lại, chưa chạy `git apply`**. GitHub có thể đã được cập nhật sau khi bản vá được tạo; khi đó cần tạo bản vá mới dựa trên phiên bản hiện tại để tránh xung đột hoặc áp dụng sai mã.

---

## C. Đưa giao diện mới nhất vào bản clone

### Bước C1 — Chép bản vá vào máy công ty

Chép `HNM-KitchenOS-home-changes.patch` vào `Downloads` trên máy công ty. Kiểm tra tên file không bị Windows đổi thành `.patch.txt`.

### Bước C2 — Tạo nhánh làm việc riêng

Trong PowerShell, bảo đảm đang ở thư mục dự án (`...\Documents\hnm-kitchenos`), rồi chạy:

```powershell
git switch -c transfer/home-latest-ui
```

Nhánh riêng giúp các thay đổi mới không ghi thẳng lên `main`; nếu cần review, có thể mở Pull Request.

### Bước C3 — Kiểm tra rồi áp dụng bản vá

```powershell
git apply --check "$HOME\Downloads\HNM-KitchenOS-home-changes.patch"
```

Nếu không hiện lỗi, kiểm tra đã thành công. Khi đó chạy:

```powershell
git apply "$HOME\Downloads\HNM-KitchenOS-home-changes.patch"
```

Nếu lệnh kiểm tra báo lỗi, dừng lại và gửi nguyên thông báo lỗi để xử lý. Không bỏ qua bằng `--reject`.

---

## D. Cài và chạy giao diện

### Bước D1 — Cài thư viện

```powershell
npm ci
```

Lệnh này cài các thư viện đúng theo lockfile của dự án. Nếu bị chặn bởi proxy/quyền truy cập mạng, nhờ IT hỗ trợ; không tắt xác minh TLS.

### Bước D2 — Xin xác nhận thông tin kết nối Supabase

Trước khi cấu hình, nhờ người phụ trách xác nhận:

1. Dự án bên phải `hnm-kitchenos-staging` có đúng là staging được phép thử không.
2. Project reference/URL của staging để tránh nhầm với `hnm-kitchenos` bên trái.
3. Public/anon key dành cho frontend và quyền sử dụng dữ liệu thử nghiệm.

Không suy đoán URL/key từ tên hiển thị. Nếu chưa xác nhận được môi trường, vẫn có thể cài và kiểm tra phần dựng ứng dụng, nhưng chưa kết nối hoặc thao tác dữ liệu.

### Bước D3 — Tạo cấu hình cục bộ

Tại thư mục dự án, chạy:

```powershell
notepad .env.local
```

Nhập URL và **public anon/publishable key** của staging đã được xác nhận:

```env
VITE_SUPABASE_URL=https://<project-ref-staging>.supabase.co
VITE_SUPABASE_ANON_KEY=<public-anon-key>
```

Lưu rồi đóng Notepad. File `.env.local` chỉ dùng trên máy này và không được commit lên GitHub. Không dùng `service_role` key hoặc secret key trong ứng dụng trình duyệt.

### Bước D4 — Khởi động ứng dụng

```powershell
npm run dev
```

PowerShell sẽ hiện địa chỉ cục bộ, thường là `http://localhost:5173`. Mở địa chỉ đó trong trình duyệt để kiểm tra giao diện. Giữ cửa sổ PowerShell mở trong lúc dùng ứng dụng; nhấn `Ctrl+C` để dừng.

**Vì giao diện có thể đọc/ghi dữ liệu:** chỉ dùng tài khoản và dữ liệu thử nghiệm được cho phép trên staging. Không thử thao tác nghiệp vụ thật, không nhập dữ liệu bệnh nhân/nhân sự thật nếu chưa được phê duyệt. Nếu staging chưa được xác nhận, không cấu hình `.env.local` và không thao tác dữ liệu.

### Bước D5 — Kiểm tra build (khuyến nghị)

Dừng máy chủ bằng `Ctrl+C`, rồi chạy:

```powershell
npm run build
```

Nếu build báo lỗi, lưu nguyên thông báo để xử lý. Không cần gửi thư mục `dist`; đó là đầu ra sinh tự động.

---

## E. Lưu thay đổi lên GitHub để chuyển qua lại giữa hai máy

Chỉ làm bước này sau khi đã xem giao diện và xác nhận đây là thay đổi cần giữ.

### Bước E1 — Kiểm tra các file đã thay đổi

```powershell
git status --short
git diff --check
git diff --stat
```

Repository hiện theo dõi một số file trong `node_modules`, nên danh sách `git status` có thể dài sau khi cài thư viện. Điều đó không có nghĩa là phải đưa tất cả lên GitHub.

### Bước E2 — Chỉ stage file dự án cần thiết

Chạy đúng lệnh sau; **không dùng `git add .`**:

```powershell
git add src package.json package-lock.json PROJECT_ROADMAP.md eslint.config.js .env.example
```

Kiểm tra nội dung chuẩn bị commit:

```powershell
git diff --cached --name-only
git diff --cached --check
```

Danh sách không được có `.env.local`, `node_modules`, `dist`, hoặc file trong `supabase/.temp`. Nếu thấy file ngoài dự kiến, chưa commit; hỏi người hỗ trợ để rà soát.

### Bước E3 — Commit và đẩy nhánh lên GitHub

```powershell
git commit -m "Bring home UI updates to company"
git push -u origin transfer/home-latest-ui
```

Đăng nhập/cho phép GitHub nếu được yêu cầu. Nhánh này lưu các thay đổi để máy nhà cũng tải được. Tạo Pull Request nếu quy trình công ty yêu cầu review; chỉ merge vào `main` khi đã được người có trách nhiệm duyệt.

---

## F. Tiếp tục làm việc ở máy nhà

Không cập nhật trực tiếp thư mục cũ bên máy nhà ngay: hiện trạng thư mục đó có repository lồng nhau và nhiều thay đổi cục bộ, gồm file build/thư viện. Chạy `git pull` hoặc `git add .` ở nhầm thư mục có thể gây rối hoặc đưa nhầm file lên GitHub.

Cách an toàn là tạo một **bản sao mới (clone)** của dự án từ GitHub vào một thư mục riêng trên máy nhà, sau khi đã push nhánh từ máy công ty. Bản sao mới này không đụng đến thư mục cũ đang có nhiều thay đổi; bạn sẽ tiếp tục làm việc trong thư mục mới:

```powershell
cd $HOME\Documents
git clone https://github.com/TechSinh/hnm-kitchenos.git hnm-kitchenos-cong-ty
cd .\hnm-kitchenos-cong-ty
git switch transfer/home-latest-ui
npm ci
```

Tạo `.env.local` riêng trên máy nhà bằng thông tin môi trường được phép, rồi chạy `npm run dev`. Như vậy, cả máy công ty và máy nhà đều làm trên cùng nhánh GitHub mà không phải chép nguyên thư mục `node_modules`.

Khi hoàn tất một phiên làm việc, ở máy đang dùng hãy lưu thay đổi bằng commit và push:

```powershell
git add <cac-file-da-chon>
git commit -m "Describe the changes"
git push
```

Trước khi tiếp tục trên máy còn lại, vào đúng thư mục clone và chạy:

```powershell
git pull --ff-only
```

Chỉ pull khi đã commit/push các thay đổi ở máy trước. Nếu Git báo xung đột hoặc có file chưa commit, dừng lại và xử lý trước; không dùng lệnh xóa/ghi đè để ép đồng bộ.

---

## Phân biệt các tên để tránh nhầm

- **Repository GitHub `TechSinh/hnm-kitchenos`:** nơi lưu mã nguồn; clone/push/branch/commit là thao tác với nơi này.
- **Supabase `hnm-kitchenos` bên trái:** dự án cơ sở dữ liệu gốc; không mặc định dùng để thử.
- **Supabase `hnm-kitchenos-staging` bên phải:** dự án cơ sở dữ liệu staging theo tên hiển thị; chỉ dùng sau khi xác nhận URL/project reference và quyền truy cập.
- **Thư mục máy nhà hiện có:** không phải nơi clone sạch để làm tiếp ngay; tránh commit từ thư mục cha hoặc chạy `git add .`.
- **`.env.local`:** chọn Supabase mà ứng dụng kết nối tới; phải tạo riêng trên từng máy và không đưa lên GitHub.

Hướng dẫn này chỉ chuyển mã nguồn và chạy giao diện. Nó **không** triển khai ứng dụng lên production, không nâng cấp schema, không chạy migration và không chuyển dữ liệu giữa hai dự án Supabase.
