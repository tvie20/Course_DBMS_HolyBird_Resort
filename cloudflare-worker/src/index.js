const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
    },
  });
}

function randomDigits(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += String(bytes[i] % 10);
  }
  return out;
}

function randomCode(length) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

function formatPrefixedId(prefix, num, pad = 3) {
  return `${prefix}${String(num).padStart(pad, "0")}`;
}

async function getNextPrefixedId(db, table, column, prefix) {
  const row = await db
    .prepare(`SELECT ${column} AS id FROM ${table} WHERE ${column} LIKE ? ORDER BY ${column} DESC LIMIT 1`)
    .bind(`${prefix}%`)
    .first();
  if (!row || !row.id) {
    return formatPrefixedId(prefix, 1);
  }
  const numPart = parseInt(String(row.id).slice(prefix.length), 10);
  const next = Number.isNaN(numPart) ? 1 : numPart + 1;
  return formatPrefixedId(prefix, next);
}

async function parseJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    try {
      if (method === "GET" && (path === "/" || path === "/api/health")) {
        return json({
          success: true,
          message: "HolyBird Resort API is running on Cloudflare Workers + D1",
        });
      }

      // 1. POST /api/login
      if (method === "POST" && path === "/api/login") {
        const { username, password } = await parseJsonBody(request);
        if (!username || !password) {
          return json({ success: false, message: "Incorrect username or password" }, 401);
        }

        const staff = await env.DB.prepare(
          "SELECT 'TIEP-TAN' AS Role, MaTiepTan, HoTen FROM TIEPTAN WHERE TenDangNhap = ? AND MatKhau = ?"
        )
          .bind(username, password)
          .first();

        if (staff) {
          return json({ success: true, data: staff });
        }

        const guest = await env.DB.prepare(
          "SELECT 'KHACH-HANG' AS Role, MaGiaoDich, TenDangNhap FROM GIAODICH WHERE TenDangNhap = ? AND MatKhau = ?"
        )
          .bind(username, password)
          .first();

        if (guest) {
          return json({ success: true, data: guest });
        }

        return json({ success: false, message: "Incorrect username or password" }, 401);
      }

      // 2. POST /api/create-visitor
      if (method === "POST" && path === "/api/create-visitor") {
        const { representative, cccd, members, startDate, endDate } = await parseJsonBody(request);
        if (!representative || !cccd || !startDate || !endDate) {
          return json({ success: false, message: "Missing required visitor account fields" }, 400);
        }

        const username = `RES${randomDigits(4)}`;
        const password = randomCode(8);
        const soNguoi = Math.max(1, parseInt(members, 10) || 1);

        let existingGuest = await env.DB.prepare("SELECT MaKhachHang FROM KHACHHANG WHERE CMND = ?")
          .bind(cccd)
          .first();

        let maKhachHang;
        const statements = [];

        if (existingGuest) {
          maKhachHang = existingGuest.MaKhachHang;
        } else {
          maKhachHang = await getNextPrefixedId(env.DB, "KHACHHANG", "MaKhachHang", "KH");
          const syntheticPhone = `09${randomDigits(8)}`;
          statements.push(
            env.DB.prepare(
              "INSERT INTO KHACHHANG (MaKhachHang, HoTen, CMND, SoDienThoai, NgaySinh, GioiTinh) VALUES (?, ?, ?, ?, ?, ?)"
            ).bind(maKhachHang, representative, cccd, syntheticPhone, "1990-01-01", "Nam")
          );
        }

        const maGiaoDich = await getNextPrefixedId(env.DB, "GIAODICH", "MaGiaoDich", "GD");
        statements.push(
          env.DB.prepare(
            "INSERT INTO GIAODICH (MaGiaoDich, TenDangNhap, MatKhau, DaiDien, SoNguoi, SoPhong, BatDau, KetThuc, TongTien, TrangThai) VALUES (?, ?, ?, ?, ?, 0, ?, ?, NULL, 'Đang diễn ra')"
          ).bind(maGiaoDich, username, password, maKhachHang, soNguoi, startDate, endDate)
        );
        statements.push(
          env.DB.prepare("INSERT INTO KHACHHANG_GIAODICH (MaKhachHang, MaGiaoDich) VALUES (?, ?)").bind(
            maKhachHang,
            maGiaoDich
          )
        );

        await env.DB.batch(statements);
        return json({ success: true, username, password, maGiaoDich });
      }

      // 3. POST /api/search-rooms
      if (method === "POST" && path === "/api/search-rooms") {
        const { roomClass, bedType, bedQuantity, isInitialLoad } = await parseJsonBody(request);

        let sqlQuery = `
          SELECT
            p.MaPhong, p.ViTriTang, p.MaLoai, p.TrangThai,
            lp.DonGia, lp.MaHang, lp.MaHinhThuc, lp.SoPhongTrong,
            hp.TenHang, htp.LoaiGiuong, htp.SoGiuong
          FROM PHONG p
          JOIN LOAIPHONG lp ON lp.MaLoai = p.MaLoai
          JOIN HANGPHONG hp ON hp.MaHang = lp.MaHang
          JOIN HINHTHUCPHONG htp ON htp.MaHinhThuc = lp.MaHinhThuc
        `;
        const binds = [];

        if (!isInitialLoad) {
          const classMap = { Standard: "Standard", Deluxe: "Deluxe", VIP: "VIP" };
          const dbClass = classMap[roomClass] || null;
          const bedTypeMap = { Single: "Đơn", Double: "Đôi" };
          const dbBedType = bedTypeMap[bedType] || null;
          const parsedQty = parseInt(bedQuantity, 10);

          const conditions = ["p.TrangThai = 'Rảnh'"];
          if (dbClass) {
            conditions.push("hp.TenHang = ?");
            binds.push(dbClass);
          }
          if (dbBedType) {
            conditions.push("htp.LoaiGiuong = ?");
            binds.push(dbBedType);
          }
          if (!Number.isNaN(parsedQty)) {
            conditions.push("htp.SoGiuong = ?");
            binds.push(parsedQty);
          }
          sqlQuery += " WHERE " + conditions.join(" AND ");
        }

        sqlQuery += " ORDER BY p.MaPhong";
        const { results } = await env.DB.prepare(sqlQuery).bind(...binds).all();
        return json({ success: true, data: results });
      }

      // 4. GET /api/rooms/:id and GET /api/lookup-room/:id
      if (method === "GET" && (path.startsWith("/api/rooms/") || path.startsWith("/api/lookup-room/"))) {
        const isLookup = path.startsWith("/api/lookup-room/");
        const id = decodeURIComponent(path.replace(isLookup ? "/api/lookup-room/" : "/api/rooms/", ""));
        const room = await env.DB.prepare(
          `SELECT p.MaPhong, p.ViTriTang, p.TrangThai, hp.TenHang, htp.LoaiGiuong, htp.SoGiuong, lp.DonGia
           FROM PHONG p
           JOIN LOAIPHONG lp ON lp.MaLoai = p.MaLoai
           JOIN HANGPHONG hp ON hp.MaHang = lp.MaHang
           JOIN HINHTHUCPHONG htp ON htp.MaHinhThuc = lp.MaHinhThuc
           WHERE p.MaPhong = ?`
        )
          .bind(id)
          .first();

        if (room) {
          return json({ success: true, data: room });
        }
        return json({ success: false, message: "Room not found" }, isLookup ? 200 : 404);
      }

      // 5. GET /api/bookings
      if (method === "GET" && path === "/api/bookings") {
        const { results } = await env.DB.prepare(
          "SELECT MaGiaoDich, TenDangNhap, BatDau, KetThuc, TrangThai FROM GIAODICH WHERE TrangThai = 'Đang diễn ra' ORDER BY MaGiaoDich DESC"
        ).all();
        return json({ success: true, data: results });
      }

      // 6. GET /api/booking/:id/members
      const membersMatch = path.match(/^\/api\/booking\/([^/]+)\/members$/);
      if (method === "GET" && membersMatch) {
        const maGiaoDich = decodeURIComponent(membersMatch[1]);
        const { results } = await env.DB.prepare(
          `SELECT KH.MaKhachHang, KH.HoTen, KH.CMND, KH.SoDienThoai, KH.NgaySinh, KH.GioiTinh
           FROM KHACHHANG KH
           JOIN KHACHHANG_GIAODICH KHGD ON KH.MaKhachHang = KHGD.MaKhachHang
           WHERE KHGD.MaGiaoDich = ?`
        )
          .bind(maGiaoDich)
          .all();
        return json({ success: true, data: results });
      }

      // 7. POST /api/booking/book-room
      if (method === "POST" && path === "/api/booking/book-room") {
        const { roomId, transactionId, members } = await parseJsonBody(request);
        if (!roomId || !transactionId || !Array.isArray(members) || members.length === 0) {
          return json({ success: false, message: "Lack infomation for booking" }, 400);
        }

        const room = await env.DB.prepare(
          `SELECT p.MaPhong, p.MaLoai, p.TrangThai, lp.DonGia
           FROM PHONG p
           JOIN LOAIPHONG lp ON lp.MaLoai = p.MaLoai
           WHERE p.MaPhong = ?`
        )
          .bind(roomId)
          .first();

        if (!room) {
          return json({ success: false, message: "Room not found" }, 404);
        }
        if (room.TrangThai !== "Rảnh") {
          return json({ success: false, message: "Room is already occupied" }, 400);
        }

        const maxCtRow = await env.DB.prepare(
          "SELECT MAX(MaCTGD) AS maxId FROM CHITIETGIAODICH WHERE MaGiaoDich = ?"
        )
          .bind(transactionId)
          .first();

        let nextCtNum = 1;
        if (maxCtRow && maxCtRow.maxId) {
          const parsed = parseInt(String(maxCtRow.maxId).slice(2), 10);
          if (!Number.isNaN(parsed)) nextCtNum = parsed + 1;
        }

        const statements = [
          env.DB.prepare("UPDATE PHONG SET TrangThai = 'Bận' WHERE MaPhong = ?").bind(roomId),
          env.DB.prepare(
            "UPDATE LOAIPHONG SET SoPhongTrong = CASE WHEN SoPhongTrong > 0 THEN SoPhongTrong - 1 ELSE 0 END WHERE MaLoai = ?"
          ).bind(room.MaLoai),
          env.DB.prepare("UPDATE GIAODICH SET SoPhong = SoPhong + 1 WHERE MaGiaoDich = ?").bind(transactionId),
        ];

        for (const member of members) {
          const newMaCTGD = formatPrefixedId("CT", nextCtNum++);
          statements.push(
            env.DB.prepare(
              "INSERT INTO CHITIETGIAODICH (MaCTGD, MaKhachHang, MaGiaoDich, MaPhong, BatDau, KetThuc, DonGia, ThanhTien) VALUES (?, ?, ?, ?, NULL, NULL, ?, NULL)"
            ).bind(newMaCTGD, member.id, transactionId, roomId, room.DonGia)
          );
        }

        await env.DB.batch(statements);
        return json({ success: true, message: "Successfully booking!" });
      }

      // 8. POST /api/customer/booking-new & POST /api/receptionist/booking (compat)
      if (method === "POST" && (path === "/api/customer/booking-new" || path === "/api/receptionist/booking")) {
        const body = await parseJsonBody(request);
        const roomId = body.roomId || body.maPhong;
        let maGiaoDich = body.maGiaoDich;

        if (!maGiaoDich && body.username) {
          const gd = await env.DB.prepare("SELECT MaGiaoDich, DaiDien FROM GIAODICH WHERE TenDangNhap = ?")
            .bind(body.username)
            .first();
          if (!gd) {
            return json({ success: false, message: "Booking transaction not found" }, 404);
          }
          maGiaoDich = gd.MaGiaoDich;
        }

        const gdInfo = await env.DB.prepare("SELECT MaGiaoDich, DaiDien FROM GIAODICH WHERE MaGiaoDich = ?")
          .bind(maGiaoDich)
          .first();
        const room = await env.DB.prepare(
          "SELECT p.MaPhong, p.MaLoai, p.TrangThai, lp.DonGia FROM PHONG p JOIN LOAIPHONG lp ON lp.MaLoai = p.MaLoai WHERE p.MaPhong = ?"
        )
          .bind(roomId)
          .first();

        if (!gdInfo || !room || room.TrangThai !== "Rảnh") {
          return json({ success: false, message: "Room unavailable or transaction not found" }, 400);
        }

        const maxCtRow = await env.DB.prepare(
          "SELECT MAX(MaCTGD) AS maxId FROM CHITIETGIAODICH WHERE MaGiaoDich = ?"
        )
          .bind(maGiaoDich)
          .first();
        const nextNum = maxCtRow?.maxId ? (parseInt(String(maxCtRow.maxId).slice(2), 10) || 0) + 1 : 1;
        const newMaCTGD = formatPrefixedId("CT", nextNum);

        await env.DB.batch([
          env.DB.prepare("UPDATE PHONG SET TrangThai = 'Bận' WHERE MaPhong = ?").bind(roomId),
          env.DB.prepare(
            "UPDATE LOAIPHONG SET SoPhongTrong = CASE WHEN SoPhongTrong > 0 THEN SoPhongTrong - 1 ELSE 0 END WHERE MaLoai = ?"
          ).bind(room.MaLoai),
          env.DB.prepare(
            "INSERT INTO CHITIETGIAODICH (MaCTGD, MaKhachHang, MaGiaoDich, MaPhong, BatDau, KetThuc, DonGia, ThanhTien) VALUES (?, ?, ?, ?, NULL, NULL, ?, NULL)"
          ).bind(newMaCTGD, gdInfo.DaiDien, maGiaoDich, roomId, room.DonGia),
        ]);

        return json({ success: true, message: "Successfully booking!" });
      }

      // 9. GET /api/my-bookings
      if (method === "GET" && path === "/api/my-bookings") {
        const username = url.searchParams.get("username");
        const { results } = await env.DB.prepare(
          `SELECT ct.MaCTGD, ct.MaGiaoDich, ct.MaPhong, ct.BatDau, ct.KetThuc, ct.DonGia, ct.ThanhTien,
                  hp.TenHang, htp.LoaiGiuong, htp.SoGiuong
           FROM GIAODICH gd
           JOIN CHITIETGIAODICH ct ON gd.MaGiaoDich = ct.MaGiaoDich
           JOIN PHONG p ON ct.MaPhong = p.MaPhong
           JOIN LOAIPHONG lp ON p.MaLoai = lp.MaLoai
           JOIN HANGPHONG hp ON lp.MaHang = hp.MaHang
           JOIN HINHTHUCPHONG htp ON lp.MaHinhThuc = htp.MaHinhThuc
           WHERE gd.TenDangNhap = ?`
        )
          .bind(username || "")
          .all();
        return json({ success: true, data: results });
      }

      // 10. GET /api/receptionist/bookings
      if (method === "GET" && path === "/api/receptionist/bookings") {
        const { results: rawData } = await env.DB.prepare(
          `SELECT
             GD.MaGiaoDich,
             KH.HoTen AS RepName,
             KH.CMND AS RepCCCD,
             CT.MaPhong,
             CT.MaCTGD,
             CT.BatDau,
             CT.KetThuc,
             CT.DonGia,
             CT.ThanhTien,
             HP.TenHang,
             HTP.LoaiGiuong,
             HTP.SoGiuong,
             TT.MaThanhToan
           FROM GIAODICH GD
           JOIN KHACHHANG KH ON GD.DaiDien = KH.MaKhachHang
           JOIN CHITIETGIAODICH CT ON GD.MaGiaoDich = CT.MaGiaoDich
           JOIN PHONG P ON CT.MaPhong = P.MaPhong
           JOIN LOAIPHONG LP ON P.MaLoai = LP.MaLoai
           JOIN HANGPHONG HP ON HP.MaHang = LP.MaHang
           JOIN HINHTHUCPHONG HTP ON LP.MaHinhThuc = HTP.MaHinhThuc
           LEFT JOIN THANHTOAN TT ON GD.MaGiaoDich = TT.MaGiaoDich
           ORDER BY GD.MaGiaoDich DESC`
        ).all();

        const groupsMap = new Map();
        for (const row of rawData) {
          if (!groupsMap.has(row.MaGiaoDich)) {
            groupsMap.set(row.MaGiaoDich, {
              groupId: row.MaGiaoDich,
              repName: row.RepName,
              repCCCD: row.RepCCCD,
              isPaid: row.MaThanhToan,
              roomsMap: new Map(),
            });
          }

          const group = groupsMap.get(row.MaGiaoDich);
          let status = "pending";
          if (row.BatDau && !row.KetThuc) status = "checked-in";
          if (row.KetThuc) status = "checked-out";

          if (!group.roomsMap.has(row.MaPhong)) {
            group.roomsMap.set(row.MaPhong, {
              id: row.MaCTGD,
              name: row.MaPhong,
              rating: "5.0",
              tags: [row.TenHang, `${row.SoGiuong} ${row.LoaiGiuong}`],
              checkIn: row.BatDau,
              checkOut: row.KetThuc,
              nights: 1,
              totalPrice: row.ThanhTien != null ? row.ThanhTien : row.DonGia,
              image:
                "https://images.unsplash.com/photo-1611892440504-42a792e24d32?q=80&w=300&auto=format&fit=crop",
              status,
              maGiaoDich: row.MaGiaoDich,
              maPhong: row.MaPhong,
            });
          }
        }

        const finalGroups = Array.from(groupsMap.values()).map((g) => ({
          groupId: g.groupId,
          repName: g.repName,
          repCCCD: g.repCCCD,
          isPaid: g.isPaid,
          rooms: Array.from(g.roomsMap.values()),
        }));

        return json({ success: true, data: finalGroups });
      }

      // 11. POST /api/receptionist/check-in
      if (method === "POST" && path === "/api/receptionist/check-in") {
        const { maPhong, maGiaoDich } = await parseJsonBody(request);
        if (!maPhong || !maGiaoDich) {
          return json({ success: false, message: "Missing maPhong or maGiaoDich" }, 400);
        }

        const nowIso = new Date().toISOString();
        await env.DB.batch([
          env.DB.prepare("UPDATE PHONG SET TrangThai = 'Bận' WHERE MaPhong = ?").bind(maPhong),
          env.DB.prepare(
            "UPDATE CHITIETGIAODICH SET BatDau = ? WHERE MaPhong = ? AND MaGiaoDich = ?"
          ).bind(nowIso, maPhong, maGiaoDich),
        ]);

        return json({ success: true, message: "Check-in successfully!" });
      }

      // 12. POST /api/receptionist/check-out
      if (method === "POST" && path === "/api/receptionist/check-out") {
        const { maPhong, maGiaoDich } = await parseJsonBody(request);
        if (!maPhong || !maGiaoDich) {
          return json({ success: false, message: "Missing maPhong or maGiaoDich" }, 400);
        }

        const { results: details } = await env.DB.prepare(
          "SELECT MaCTGD, MaKhachHang, BatDau, DonGia FROM CHITIETGIAODICH WHERE MaPhong = ? AND MaGiaoDich = ?"
        )
          .bind(maPhong, maGiaoDich)
          .all();

        const room = await env.DB.prepare("SELECT MaLoai, TrangThai FROM PHONG WHERE MaPhong = ?")
          .bind(maPhong)
          .first();

        const nowMs = Date.now();
        const statements = [env.DB.prepare("UPDATE PHONG SET TrangThai = 'Rảnh' WHERE MaPhong = ?").bind(maPhong)];

        if (room && room.TrangThai === "Bận") {
          statements.push(
            env.DB.prepare("UPDATE LOAIPHONG SET SoPhongTrong = SoPhongTrong + 1 WHERE MaLoai = ?").bind(
              room.MaLoai
            )
          );
        }

        for (const item of details) {
          let nights = 1;
          let ketThucIso = new Date(nowMs).toISOString();
          if (item.BatDau) {
            const startMs = Date.parse(item.BatDau);
            if (!Number.isNaN(startMs)) {
              const endMs = Math.max(nowMs, startMs + 1000);
              ketThucIso = new Date(endMs).toISOString();
              nights = Math.max(1, Math.ceil((endMs - startMs) / 86400000));
            }
          }
          const thanhTien = item.DonGia * nights;
          statements.push(
            env.DB.prepare(
              "UPDATE CHITIETGIAODICH SET KetThuc = ?, ThanhTien = ? WHERE MaCTGD = ? AND MaKhachHang = ? AND MaGiaoDich = ?"
            ).bind(ketThucIso, thanhTien, item.MaCTGD, item.MaKhachHang, maGiaoDich)
          );
        }

        await env.DB.batch(statements);
        return json({ success: true, message: "Check-out successfully!" });
      }

      // 13. POST /api/receptionist/cancel
      if (method === "POST" && path === "/api/receptionist/cancel") {
        const { maPhong, maGiaoDich } = await parseJsonBody(request);
        if (!maPhong || !maGiaoDich) {
          return json({ success: false, message: "Missing maPhong or maGiaoDich" }, 400);
        }

        const room = await env.DB.prepare("SELECT MaLoai, TrangThai FROM PHONG WHERE MaPhong = ?")
          .bind(maPhong)
          .first();

        const statements = [
          env.DB.prepare("UPDATE PHONG SET TrangThai = 'Rảnh' WHERE MaPhong = ?").bind(maPhong),
          env.DB.prepare("DELETE FROM CHITIETGIAODICH WHERE MaPhong = ? AND MaGiaoDich = ?").bind(
            maPhong,
            maGiaoDich
          ),
        ];

        if (room && room.TrangThai === "Bận") {
          statements.push(
            env.DB.prepare("UPDATE LOAIPHONG SET SoPhongTrong = SoPhongTrong + 1 WHERE MaLoai = ?").bind(
              room.MaLoai
            )
          );
        }

        await env.DB.batch(statements);
        return json({ success: true, message: "Cancel booking successfully!" });
      }

      // 14. POST /api/receptionist/payment
      if (method === "POST" && path === "/api/receptionist/payment") {
        const { maGiaoDich, paymentMethods } = await parseJsonBody(request);
        if (!maGiaoDich || !Array.isArray(paymentMethods) || paymentMethods.length === 0) {
          return json({ success: false, message: "Lack payment information" }, 400);
        }

        const hinhThucList = [];
        for (const pm of paymentMethods) {
          if (pm.amount > 0) {
            if (pm.method === "cash") hinhThucList.push("Tiền mặt");
            else if (pm.method === "credit" || pm.method === "checking") hinhThucList.push("Chuyển khoản");
          }
        }
        const hinhThucFinal = hinhThucList[0] || "Tiền mặt";

        const roomTotalRow = await env.DB.prepare(
          `SELECT COALESCE(SUM(TongTien), 0) AS roomTotal
           FROM (
             SELECT MAX(COALESCE(ThanhTien, DonGia, 0)) AS TongTien
             FROM CHITIETGIAODICH
             WHERE MaGiaoDich = ?
             GROUP BY MaPhong
           )`
        )
          .bind(maGiaoDich)
          .first();

        const compTotalRow = await env.DB.prepare(
          "SELECT COALESCE(SUM(TienBoiThuong), 0) AS compTotal FROM BOITHUONG WHERE MaGiaoDich = ?"
        )
          .bind(maGiaoDich)
          .first();

        const total = (roomTotalRow?.roomTotal || 0) + (compTotalRow?.compTotal || 0);
        const newMaThanhToan = await getNextPrefixedId(env.DB, "THANHTOAN", "MaThanhToan", "TT");
        const nowIso = new Date().toISOString();

        await env.DB.prepare(
          "INSERT INTO THANHTOAN (MaThanhToan, MaGiaoDich, SoTien, ThoiGianThanhToan, HinhThucThanhToan) VALUES (?, ?, ?, ?, ?)"
        )
          .bind(newMaThanhToan, maGiaoDich, total, nowIso, hinhThucFinal)
          .run();

        const data = {
          Success: 1,
          SoTienXacNhan: total,
          SoTienInBill: total,
          MaHoaDon: total > 0 ? newMaThanhToan : "N/A",
        };

        return json({
          success: true,
          message: "Successfully payment!",
          data,
        });
      }

      // 15. GET /api/receptionist/room-types
      if (method === "GET" && path === "/api/receptionist/room-types") {
        const { results } = await env.DB.prepare(
          `SELECT
             lp.MaLoai,
             lp.DonGia,
             lp.SoPhongTrong,
             hp.TenHang,
             htp.LoaiGiuong,
             htp.SoGiuong,
             (SELECT COUNT(*) FROM PHONG p WHERE p.MaLoai = lp.MaLoai) AS TongSoPhong
           FROM LOAIPHONG lp
           JOIN HANGPHONG hp ON lp.MaHang = hp.MaHang
           JOIN HINHTHUCPHONG htp ON lp.MaHinhThuc = htp.MaHinhThuc
           ORDER BY lp.MaLoai`
        ).all();
        return json({ success: true, data: results });
      }

      // 16. GET /api/receptionist/rooms
      if (method === "GET" && path === "/api/receptionist/rooms") {
        const { results } = await env.DB.prepare(
          `SELECT
             p.MaPhong,
             p.TrangThai,
             hp.TenHang,
             htp.LoaiGiuong,
             htp.SoGiuong
           FROM PHONG p
           JOIN LOAIPHONG lp ON p.MaLoai = lp.MaLoai
           JOIN HANGPHONG hp ON lp.MaHang = hp.MaHang
           JOIN HINHTHUCPHONG htp ON lp.MaHinhThuc = htp.MaHinhThuc
           ORDER BY p.MaPhong`
        ).all();
        return json({ success: true, data: results });
      }

      // 17. PUT /api/receptionist/update-price
      if (method === "PUT" && path === "/api/receptionist/update-price") {
        const { hangPhong, newPrice } = await parseJsonBody(request);
        const parsedPrice = parseInt(newPrice, 10);
        if (!hangPhong || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
          return json({ success: false, message: "Lack information for update" }, 400);
        }

        await env.DB.prepare(
          "UPDATE LOAIPHONG SET DonGia = ? WHERE MaHang = (SELECT MaHang FROM HANGPHONG WHERE TenHang = ?)"
        )
          .bind(parsedPrice, hangPhong)
          .run();

        const { results: unpaidDetails } = await env.DB.prepare(
          `SELECT ct.MaCTGD, ct.MaKhachHang, ct.MaGiaoDich, ct.BatDau, ct.KetThuc
           FROM CHITIETGIAODICH ct
           JOIN PHONG p ON ct.MaPhong = p.MaPhong
           JOIN LOAIPHONG lp ON p.MaLoai = lp.MaLoai
           JOIN HANGPHONG hp ON lp.MaHang = hp.MaHang
           WHERE hp.TenHang = ?
             AND NOT EXISTS (SELECT 1 FROM THANHTOAN tt WHERE tt.MaGiaoDich = ct.MaGiaoDich)`
        )
          .bind(hangPhong)
          .all();

        if (unpaidDetails.length > 0) {
          const stmts = unpaidDetails.map((ct) => {
            let thanhTien = null;
            if (ct.BatDau && ct.KetThuc) {
              const startMs = Date.parse(ct.BatDau);
              const endMs = Date.parse(ct.KetThuc);
              const nights =
                !Number.isNaN(startMs) && !Number.isNaN(endMs)
                  ? Math.max(1, Math.ceil((endMs - startMs) / 86400000))
                  : 1;
              thanhTien = parsedPrice * nights;
            }
            return env.DB.prepare(
              "UPDATE CHITIETGIAODICH SET DonGia = ?, ThanhTien = ? WHERE MaCTGD = ? AND MaKhachHang = ? AND MaGiaoDich = ?"
            ).bind(parsedPrice, thanhTien, ct.MaCTGD, ct.MaKhachHang, ct.MaGiaoDich);
          });
          await env.DB.batch(stmts);
        }

        return json({ success: true, message: "Update successfully!" });
      }

      // 18. POST /api/receptionist/add-compensation
      if (method === "POST" && path === "/api/receptionist/add-compensation") {
        const { tenThietBi, maPhong, maGiaoDich, soLuong, tienBoiThuong } = await parseJsonBody(request);
        const qty = parseInt(soLuong, 10) || 1;
        const amount = parseInt(tienBoiThuong, 10);

        if (!tenThietBi || !maPhong || !maGiaoDich || Number.isNaN(amount) || amount <= 0) {
          return json({ success: false, message: "Thiếu thông tin bồi thường" }, 400);
        }

        await env.DB.prepare(
          `INSERT INTO BOITHUONG (TenThietBi, MaPhong, MaGiaoDich, SoLuong, TienBoiThuong)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(TenThietBi, MaPhong, MaGiaoDich)
           DO UPDATE SET SoLuong = SoLuong + excluded.SoLuong, TienBoiThuong = TienBoiThuong + excluded.TienBoiThuong`
        )
          .bind(tenThietBi, maPhong, maGiaoDich, qty, amount)
          .run();

        return json({ success: true, message: "Ghi nhận bồi thường thành công!" });
      }

      return json({ success: false, message: "Not Found" }, 404);
    } catch (err) {
      console.error(
        JSON.stringify({
          level: "error",
          path,
          method,
          message: err?.message || String(err),
        })
      );
      return json({ success: false, message: err?.message || "Internal Server Error" }, 500);
    }
  },
};
