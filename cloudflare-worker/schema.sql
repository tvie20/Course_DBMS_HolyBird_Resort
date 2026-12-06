PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS TIEPTAN (
    MaTiepTan   TEXT PRIMARY KEY,
    HoTen       TEXT NOT NULL,
    TenDangNhap TEXT NOT NULL UNIQUE,
    MatKhau     TEXT NOT NULL,
    NoiLamViec  TEXT NOT NULL CHECK (NoiLamViec IN ('Đại lý', 'Resort'))
);

CREATE TABLE IF NOT EXISTS DAILY (
    MaDaiLy   TEXT PRIMARY KEY,
    TenDaiLy  TEXT NOT NULL,
    DiaChi    TEXT NOT NULL UNIQUE,
    MaTiepTan TEXT NOT NULL UNIQUE,
    FOREIGN KEY (MaTiepTan) REFERENCES TIEPTAN(MaTiepTan)
);

CREATE TABLE IF NOT EXISTS KHACHHANG (
    MaKhachHang TEXT PRIMARY KEY,
    HoTen       TEXT NOT NULL,
    CMND        TEXT NOT NULL UNIQUE,
    SoDienThoai TEXT NOT NULL UNIQUE,
    NgaySinh    TEXT NOT NULL,
    GioiTinh    TEXT NOT NULL CHECK (GioiTinh IN ('Nam', 'Nữ'))
);

CREATE TABLE IF NOT EXISTS GIAODICH (
    MaGiaoDich  TEXT PRIMARY KEY,
    TenDangNhap TEXT NOT NULL UNIQUE,
    MatKhau     TEXT NOT NULL,
    DaiDien     TEXT NOT NULL,
    SoNguoi     INTEGER NOT NULL CHECK (SoNguoi > 0),
    SoPhong     INTEGER NOT NULL CHECK (SoPhong >= 0),
    BatDau      TEXT NOT NULL,
    KetThuc     TEXT NOT NULL,
    TongTien    INTEGER NULL CHECK (TongTien IS NULL OR TongTien >= 0),
    TrangThai   TEXT NOT NULL CHECK (TrangThai IN ('Chưa bắt đầu', 'Đang diễn ra', 'Kết thúc')),
    CHECK (BatDau < KetThuc),
    FOREIGN KEY (DaiDien) REFERENCES KHACHHANG(MaKhachHang)
);

CREATE TABLE IF NOT EXISTS THANHTOAN (
    MaThanhToan       TEXT PRIMARY KEY,
    MaGiaoDich        TEXT NOT NULL,
    SoTien            INTEGER NOT NULL CHECK (SoTien >= 0),
    ThoiGianThanhToan TEXT NOT NULL,
    HinhThucThanhToan TEXT NOT NULL CHECK (HinhThucThanhToan IN ('Tiền mặt', 'Chuyển khoản')),
    FOREIGN KEY (MaGiaoDich) REFERENCES GIAODICH(MaGiaoDich)
);

CREATE TABLE IF NOT EXISTS KHACHHANG_GIAODICH (
    MaKhachHang TEXT NOT NULL,
    MaGiaoDich  TEXT NOT NULL,
    PRIMARY KEY (MaKhachHang, MaGiaoDich),
    FOREIGN KEY (MaKhachHang) REFERENCES KHACHHANG(MaKhachHang),
    FOREIGN KEY (MaGiaoDich) REFERENCES GIAODICH(MaGiaoDich)
);

CREATE TABLE IF NOT EXISTS HANGPHONG (
    MaHang  TEXT PRIMARY KEY,
    TenHang TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS HINHTHUCPHONG (
    MaHinhThuc TEXT PRIMARY KEY,
    LoaiGiuong TEXT NOT NULL CHECK (LoaiGiuong IN ('Đơn', 'Đôi')),
    SoGiuong   INTEGER NOT NULL CHECK (SoGiuong >= 1 AND SoGiuong <= 2)
);

CREATE TABLE IF NOT EXISTS LOAIPHONG (
    MaLoai       TEXT PRIMARY KEY,
    DonGia       INTEGER NOT NULL CHECK (DonGia > 0),
    MaHang       TEXT NOT NULL,
    MaHinhThuc   TEXT NOT NULL,
    SoPhongTrong INTEGER NOT NULL CHECK (SoPhongTrong >= 0),
    FOREIGN KEY (MaHang) REFERENCES HANGPHONG(MaHang),
    FOREIGN KEY (MaHinhThuc) REFERENCES HINHTHUCPHONG(MaHinhThuc)
);

CREATE TABLE IF NOT EXISTS PHONG (
    MaPhong   TEXT PRIMARY KEY,
    ViTriTang INTEGER NOT NULL CHECK (ViTriTang >= 1 AND ViTriTang <= 13),
    MaLoai    TEXT NOT NULL,
    TrangThai TEXT NOT NULL CHECK (TrangThai IN ('Rảnh', 'Bận')),
    FOREIGN KEY (MaLoai) REFERENCES LOAIPHONG(MaLoai)
);

CREATE TABLE IF NOT EXISTS CHITIETGIAODICH (
    MaCTGD      TEXT NOT NULL,
    MaKhachHang TEXT NOT NULL,
    MaGiaoDich  TEXT NOT NULL,
    MaPhong     TEXT NOT NULL,
    BatDau      TEXT NULL,
    KetThuc     TEXT NULL,
    DonGia      INTEGER NOT NULL CHECK (DonGia >= 0),
    ThanhTien   INTEGER NULL CHECK (ThanhTien IS NULL OR ThanhTien >= 0),
    PRIMARY KEY (MaCTGD, MaKhachHang, MaGiaoDich),
    CHECK (BatDau IS NULL OR KetThuc IS NULL OR BatDau < KetThuc),
    FOREIGN KEY (MaKhachHang) REFERENCES KHACHHANG(MaKhachHang),
    FOREIGN KEY (MaGiaoDich) REFERENCES GIAODICH(MaGiaoDich),
    FOREIGN KEY (MaPhong) REFERENCES PHONG(MaPhong)
);

CREATE TABLE IF NOT EXISTS BOITHUONG (
    TenThietBi    TEXT NOT NULL,
    MaPhong       TEXT NOT NULL,
    MaGiaoDich    TEXT NOT NULL,
    SoLuong       INTEGER NOT NULL CHECK (SoLuong > 0),
    TienBoiThuong INTEGER NOT NULL CHECK (TienBoiThuong > 0),
    PRIMARY KEY (TenThietBi, MaPhong, MaGiaoDich),
    FOREIGN KEY (MaPhong) REFERENCES PHONG(MaPhong),
    FOREIGN KEY (MaGiaoDich) REFERENCES GIAODICH(MaGiaoDich)
);

CREATE TABLE IF NOT EXISTS THETU (
    MaTheTu   TEXT PRIMARY KEY,
    MaPhong   TEXT NOT NULL,
    TrangThai TEXT NOT NULL CHECK (TrangThai IN ('Kích hoạt', 'Vô hiệu')),
    FOREIGN KEY (MaPhong) REFERENCES PHONG(MaPhong)
);
