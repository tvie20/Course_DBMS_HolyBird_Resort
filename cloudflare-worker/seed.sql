DELETE FROM BOITHUONG;
DELETE FROM THANHTOAN;
DELETE FROM KHACHHANG_GIAODICH;
DELETE FROM CHITIETGIAODICH;
DELETE FROM THETU;
DELETE FROM PHONG;
DELETE FROM LOAIPHONG;
DELETE FROM GIAODICH;
DELETE FROM DAILY;
DELETE FROM TIEPTAN;
DELETE FROM KHACHHANG;
DELETE FROM HINHTHUCPHONG;
DELETE FROM HANGPHONG;

INSERT INTO TIEPTAN (MaTiepTan, HoTen, TenDangNhap, MatKhau, NoiLamViec) VALUES
('TT001', 'Nguyễn Minh Khôi', 'ad_nmkhoi', '1008', 'Resort'),
('TT002', 'Trần Bảo Ngọc', 'ad_tbngoc', '1008', 'Đại lý');

INSERT INTO DAILY (MaDaiLy, TenDaiLy, DiaChi, MaTiepTan) VALUES
('DL001', 'Viettravel HCM', '190 Pasteur, Quận 3, Thành phố Hồ Chí Minh', 'TT002');

INSERT INTO KHACHHANG (MaKhachHang, HoTen, CMND, SoDienThoai, NgaySinh, GioiTinh) VALUES
('KH001', 'Vũ Văn Thanh', '081085012394', '0984521190', '1985-04-12', 'Nam'),
('KH002', 'Ngô Thị Bích Trâm', '079192005821', '0903827411', '1992-09-23', 'Nữ'),
('KH003', 'Đinh Quang Huy', '048201009123', '0919223845', '2001-01-15', 'Nam'),
('KH004', 'Hoàng Mai Anh', '092303001845', '0365942208', '2003-06-30', 'Nữ'),
('KH005', 'Lý Gia Hân', '075198023671', '0776105592', '1998-11-05', 'Nữ');

INSERT INTO HANGPHONG (MaHang, TenHang) VALUES
('HP001', 'Standard'),
('HP002', 'Deluxe'),
('HP003', 'VIP');

INSERT INTO HINHTHUCPHONG (MaHinhThuc, LoaiGiuong, SoGiuong) VALUES
('HT001', 'Đơn', 1),
('HT002', 'Đôi', 2),
('HT003', 'Đơn', 1),
('HT004', 'Đôi', 2);

INSERT INTO LOAIPHONG (MaLoai, DonGia, MaHang, MaHinhThuc, SoPhongTrong) VALUES
('LP001', 150000, 'HP001', 'HT001', 2),
('LP002', 200000, 'HP001', 'HT002', 2),
('LP003', 250000, 'HP001', 'HT003', 2),
('LP004', 300000, 'HP001', 'HT004', 2),
('LP005', 250000, 'HP002', 'HT001', 2),
('LP006', 300000, 'HP002', 'HT002', 2),
('LP007', 350000, 'HP002', 'HT003', 2),
('LP008', 400000, 'HP002', 'HT004', 2),
('LP009', 350000, 'HP003', 'HT001', 2),
('LP010', 400000, 'HP003', 'HT002', 2),
('LP011', 450000, 'HP003', 'HT003', 2),
('LP012', 500000, 'HP003', 'HT004', 2);

INSERT INTO PHONG (MaPhong, ViTriTang, MaLoai, TrangThai) VALUES
('P0101', 1, 'LP001', 'Rảnh'),
('P0102', 1, 'LP001', 'Rảnh'),
('P0201', 1, 'LP002', 'Rảnh'),
('P0202', 1, 'LP002', 'Rảnh'),
('P0301', 1, 'LP003', 'Rảnh'),
('P0302', 1, 'LP003', 'Rảnh'),
('P0401', 1, 'LP004', 'Rảnh'),
('P0402', 1, 'LP004', 'Rảnh'),
('P0501', 1, 'LP005', 'Rảnh'),
('P0502', 1, 'LP005', 'Rảnh'),
('P0601', 1, 'LP006', 'Rảnh'),
('P0602', 1, 'LP006', 'Rảnh'),
('P0701', 1, 'LP007', 'Rảnh'),
('P0702', 1, 'LP007', 'Rảnh'),
('P0801', 1, 'LP008', 'Rảnh'),
('P0802', 1, 'LP008', 'Rảnh'),
('P0901', 1, 'LP009', 'Rảnh'),
('P0902', 1, 'LP009', 'Rảnh'),
('P1001', 1, 'LP010', 'Rảnh'),
('P1002', 1, 'LP010', 'Rảnh'),
('P1101', 1, 'LP011', 'Rảnh'),
('P1102', 1, 'LP011', 'Rảnh'),
('P1201', 1, 'LP012', 'Rảnh'),
('P1202', 1, 'LP012', 'Rảnh');

INSERT INTO THETU (MaTheTu, MaPhong, TrangThai) VALUES
('T0101', 'P0101', 'Kích hoạt'),
('T0102', 'P0102', 'Kích hoạt'),
('T0201', 'P0201', 'Kích hoạt'),
('T0202', 'P0202', 'Kích hoạt'),
('T0301', 'P0301', 'Kích hoạt'),
('T0302', 'P0302', 'Kích hoạt'),
('T0401', 'P0401', 'Kích hoạt'),
('T0402', 'P0402', 'Kích hoạt'),
('T0501', 'P0501', 'Kích hoạt'),
('T0502', 'P0502', 'Kích hoạt'),
('T0601', 'P0601', 'Kích hoạt'),
('T0602', 'P0602', 'Kích hoạt'),
('T0701', 'P0701', 'Kích hoạt'),
('T0702', 'P0702', 'Kích hoạt'),
('T0801', 'P0801', 'Kích hoạt'),
('T0802', 'P0802', 'Kích hoạt'),
('T0901', 'P0901', 'Kích hoạt'),
('T0902', 'P0902', 'Kích hoạt'),
('T1001', 'P1001', 'Kích hoạt'),
('T1002', 'P1002', 'Kích hoạt'),
('T1101', 'P1101', 'Kích hoạt'),
('T1102', 'P1102', 'Kích hoạt'),
('T1201', 'P1201', 'Kích hoạt'),
('T1202', 'P1202', 'Kích hoạt');

INSERT INTO GIAODICH (MaGiaoDich, TenDangNhap, MatKhau, DaiDien, SoNguoi, SoPhong, BatDau, KetThuc, TongTien, TrangThai) VALUES
('GD001', 'gd001', '1008', 'KH001', 5, 0, '2026-01-10', '2026-01-31', NULL, 'Đang diễn ra');

INSERT INTO KHACHHANG_GIAODICH (MaKhachHang, MaGiaoDich) VALUES
('KH001', 'GD001'),
('KH002', 'GD001'),
('KH003', 'GD001'),
('KH004', 'GD001'),
('KH005', 'GD001');
