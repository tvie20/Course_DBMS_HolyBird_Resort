# 🏨 HolyBird Resort Management
## GIỚI THIỆU DỰ ÁN (About The Project)
Đây là project xây dựng hệ thống quản lý việc đặt phòng dành cho khách hàng và nhân viên tại HolyBird Resort (Nha Trang). Hỗ trợ số hóa các quy trình nghiệp vụ thực tế, từ khâu tiếp nhận thông tin khách hàng, quản lý tình trạng phòng, đến xử lý hóa đơn và dịch vụ một cách nhanh chóng, đồng thời giải quyết bài toán tranh chấp dữ liệu (Concurrency Control) khi có nhiều người dùng thao tác cùng lúc.

Project còn là đồ án môn học **Hệ quản trị cơ sở dữ liệu (DBMS)** lớp 23_1/HCMUS với sự đóng góp của các thành viên:
* Kiều Đỗ Song Tinh - 23120373
* Văn Công Tính - 23120374
* Cao Thị Tú Vi - 23120402
* Đỗ Anh Khoa - 23120413
* Dương Trần Anh Tú - 23120417

## CÁC CHỨC NĂNG CHÍNH (Key Features)
Các role user chính:
* **Guest (Khách vãng lai):** Bất kỳ ai truy cập vào trang web để tham quan, xem thông tin resort và tra cứu phòng trống.
* **Customer (Khách hàng/Trưởng đoàn):** Khách du lịch đại diện cho một đoàn (có thể là đoàn 1 người), đã được cấp tài khoản hệ thống. Người này giữ mật khẩu, chịu trách nhiệm đặt phòng và phân bổ người vào phòng.
* **Receptionist (Tiếp tân):** Nhân viên làm việc tại resort hoặc các đại lý. Chịu trách nhiệm tạo tài khoản cho khách, xử lý thủ tục nhận/trả phòng thực tế.
* **Admin (Quản trị viên):** Người quản lý hệ thống, có toàn quyền can thiệp vào các danh mục phòng, giá cả và quy định của resort.
  
Trang web gồm các màn hình và phân hệ chính:
* **Trang chủ:** Hiện các bảng tin giới thiệu HolyBird Resort, hình ảnh, thông tin các hạng phòng (Thường, Trung bình, Sang, Rất sang, VIP) và các hình thức giường.
* **Tra cứu:** Cho phép bất kỳ ai tìm kiếm tình trạng phòng (Đang có khách, Đang trống, Đã đặt trước) dựa trên thời gian, loại phòng và tầng mong muốn.
* **Nghiệp vụ Khách hàng (Customer):**
  * **Đặt chỗ & Giữ phòng:** Thêm yêu cầu đặt phòng (chọn loại phòng, số lượng, khoảng thời gian lưu lại); hệ thống tự động lọc phòng và tính tổng giá. Khách hàng cập nhật chi tiết nhân thân (CMND) của từng người vào từng phòng tương ứng.
  * **Quản lý giao dịch:** Xem lại danh sách các phòng đã đặt; cho phép khách hàng chủ động hủy một phần (chi tiết giao dịch) hoặc toàn bộ giao dịch nếu chưa đến thời hạn mướn phòng.
* **Nghiệp vụ Lễ tân (Receptionist và Admin):**
  * **Đăng ký tài khoản đoàn:** Tiếp nhận CMND của các thành viên từ trưởng đoàn, tạo mới một "Giao dịch" và cấp tên đăng nhập/mật khẩu cho khách.
  * **Nhận phòng (Check-in):** Xử lý khi khách đến nhận phòng (đã đặt trước hoặc mướn trực tiếp). Tiếp tân đối chiếu CMND, kích hoạt tài khoản để khách sử dụng dịch vụ và kết xuất thẻ từ (chìa khóa) cho từng thành viên.
  * **Trả phòng (Check-out) & Xuất hóa đơn:** Nhân viên kiểm tra tình trạng thiết bị; hệ thống cập nhật chi phí bồi thường vào chi tiết giao dịch (nếu có hư hại); tính toán thanh toán tổng tiền và cập nhật lại trạng thái phòng thành "đang trống". Hệ thống tự động hủy giao dịch nếu khách đến trễ 120 phút.
* **Ngoài ra Admin còn có:**
  * **Quản lý danh mục:** Hiện tất cả danh sách phòng theo tầng; có thể chỉnh sửa thông tin phòng, phân loại hạng phòng, hình thức giường và thay đổi mức giá ấn định cho từng loại.
  * **Thay đổi quy định & Báo cáo:** Điều chỉnh các tham số nghiệp vụ của resort, giám sát toàn bộ các tài khoản giao dịch, tài khoản nhân viên và xử lý các vấn đề dữ liệu cấp cao.

## ĐIỂM NHẤN KỸ THUẬT: Xử lý Tranh chấp Dữ liệu (Concurrency Control)
Trọng tâm của dự án là giải quyết bài toán đồng thời ở cấp độ DBMS bằng cách sử dụng Stored Procedures, kết hợp thiết lập Mức cô lập (Isolation Levels) và Cơ chế khóa (Locking) phù hợp. Nhóm đã trực tiếp cài đặt, giả lập và giải quyết thành công 7 kịch bản tranh chấp thực tế:
* **Dirty Read (2 kịch bản):** Xử lý khi Khách hàng/Tiếp tân thực hiện Đặt phòng hoặc Trả phòng cùng lúc với thao tác Tra cứu phòng của người khác.
* **Phantom Read (2 kịch bản):** Khắc phục hiện tượng bóng ma khi thao tác Xem danh sách phòng diễn ra đồng thời với thao tác Hủy đặt phòng hoặc Trả phòng.
* **Unrepeatable Read:** Đảm bảo tính nhất quán của hóa đơn khi Tiếp tân đang thực hiện Thanh toán nhưng Quản lý lại Cập nhật giá phòng.
* **Lost Update:** Xử lý mất mát dữ liệu số lượng phòng trống khi hai giao tác Đặt phòng và Hủy đặt phòng diễn ra song song.
* **Deadlock:** Ngăn chặn và phân giải tình trạng khóa chéo vòng lặp khi thao tác Nhận phòng và Trả phòng cho cùng một tài nguyên diễn ra đồng thời.

## CÔNG NGHỆ SỬ DỤNG (Tech Stack)
* **Frontend:** React, Vite, JavaScript, CSS.
* **Backend:** Node.js, Express.
* **Database:** SQL Server / MySQL (Tập trung thiết kế Stored Procedure, Trigger, Transaction).
* **Quản lý mã nguồn:** GitHub.

## CẤU TRÚC THƯ MỤC (Folder Structure)
```
Course_DBMS_HolyBird_Resort/
├── backend/          # Chứa mã nguồn API (Node.js/Express) và cấu hình kết nối DB
├── frontend/         # Chứa mã nguồn giao diện người dùng (React/Vite)
├── .vscode/          # Cấu hình không gian làm việc cục bộ
├── .gitignore        # Các file/thư mục không đưa lên Git (node_modules, .env)
└── package.json      # Tệp quản lý thông tin dự án tổng thể
```

## DEMO
* **Website trải nghiệm (Live Demo):** **[HolyBird Resort](https://course-dbms-holy-bird-resort.vercel.app)**
* **Video demo Lỗi & Xử lý tranh chấp dữ liệu:** **[demo-tranh-chap](https://drive.google.com/drive/u/5/folders/1cuGb23c1sASyhIVN9qcM1_1v6dmJtFDo)**

### Tài khoản dùng thử
Bạn có thể truy cập trang đăng nhập tại **Log in** và sử dụng các tài khoản được tạo sẵn dưới đây:

| Vai trò | Tên đăng nhập | Mật khẩu | Ghi chú |
| :--- | :--- | :--- | :--- |
| **Lễ tân / Quản lý (Staff)** | `ad_nmkhoi` | `1008` | Nhân viên Resort (Nguyễn Minh Khôi) — dùng được cả chức năng Lễ tân & Quản lý phòng/giá phòng |
| **Lễ tân Đại lý (Staff)** | `ad_tbngoc` | `1008` | Nhân viên Đại lý Viettravel HCM (Trần Bảo Ngọc) |
| **Khách hàng / Trưởng đoàn (Customer)** | `gd001` | `1008` | Đại diện đoàn `GD001` (Vũ Văn Thanh, gồm 5 thành viên `KH001`–`KH005`) |

> **Lưu ý khi trải nghiệm:**
> - Các chức năng quản trị danh mục phòng và cập nhật giá phòng (`/receptionist/manage-rooms`) được tích hợp chung trong tài khoản **Staff** (`ad_nmkhoi` hoặc `ad_tbngoc`).
> - Bạn cũng có thể tự tạo thêm tài khoản khách hàng mới bằng cách đăng nhập **Staff** → vào mục tạo tài khoản đoàn (`/receptionist/create-account`) để hệ thống tự sinh `username` (`RESxxxx`) và `password` mới.
