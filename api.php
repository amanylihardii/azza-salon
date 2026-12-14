<?php
session_start();
header("Content-Type: application/json; charset=utf-8");
require_once "db.php";

$ADMIN_PIN = "azza123";
$action = $_GET["action"] ?? "";
$method = $_SERVER["REQUEST_METHOD"];
$input = json_decode(file_get_contents("php://input"), true) ?? [];

function respond($data, $code = 200) {
  http_response_code($code);
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}

function requireAdmin() {
  if (empty($_SESSION["is_admin"])) {
    respond(["error" => "Akses ditolak. Silakan login Admin terlebih dahulu."], 401);
  }
}

// 1. Ambil daftar jam yang sudah terisi (Publik: hanya jam, tanpa data tamu)
if ($method === "GET" && $action === "slots") {
  $date = $_GET["date"] ?? "";
  $stylist = $_GET["stylist"] ?? "";

  $stmt = $conn->prepare(
    "SELECT booking_time FROM bookings WHERE booking_date = ? AND stylist = ? AND status != 'Dibatalkan'"
  );
  $stmt->bind_param("ss", $date, $stylist);
  $stmt->execute();
  $res = $stmt->get_result();

  $taken = [];
  while ($row = $res->fetch_assoc()) {
    $taken[] = $row["booking_time"];
  }
  respond(["takenSlots" => $taken]);
}

// 2. Cek 1 reservasi milik pelanggan berdasarkan kode booking persis
if ($method === "GET" && $action === "lookup") {
  $code = strtoupper(trim($_GET["code"] ?? ""));
  if ($code === "") {
    respond(["booking" => null]);
  }

  $stmt = $conn->prepare(
    "SELECT booking_code, client_name, stylist, booking_date, booking_time, services_text, total_price, status
     FROM bookings WHERE booking_code = ? LIMIT 1"
  );
  $stmt->bind_param("s", $code);
  $stmt->execute();
  $res = $stmt->get_result();
  $row = $res->fetch_assoc();

  respond(["booking" => $row ?: null]);
}

// 3. Simpan reservasi baru dari pelanggan
if ($method === "POST" && $action === "create") {
  $name = trim($input["clientName"] ?? "");
  $phone = trim($input["clientPhone"] ?? "");
  $stylist = trim($input["stylist"] ?? "");
  $date = trim($input["date"] ?? "");
  $time = trim($input["time"] ?? "");
  $servicesText = trim($input["servicesText"] ?? "");
  $totalPrice = intval($input["totalPrice"] ?? 0);

  if ($name === "" || $phone === "" || $stylist === "" || $date === "" || $time === "" || $servicesText === "") {
    respond(["error" => "Semua data wajib diisi."], 400);
  }

  // Cek ulang di database apakah jam sudah terisi
  $check = $conn->prepare(
    "SELECT id FROM bookings WHERE booking_date = ? AND booking_time = ? AND stylist = ? AND status != 'Dibatalkan' LIMIT 1"
  );
  $check->bind_param("sss", $date, $time, $stylist);
  $check->execute();
  if ($check->get_result()->num_rows > 0) {
    respond(["error" => "Maaf, jam tersebut baru saja terisi. Silakan pilih jam lain."], 409);
  }

  $bookingCode = "AZ-" . random_int(1000, 9999);
  $stmt = $conn->prepare(
    "INSERT INTO bookings (booking_code, client_name, client_phone, stylist, booking_date, booking_time, services_text, total_price, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Terjadwal')"
  );
  $stmt->bind_param("sssssssi", $bookingCode, $name, $phone, $stylist, $date, $time, $servicesText, $totalPrice);

  if (!$stmt->execute()) {
    respond(["error" => "Gagal menyimpan reservasi ke database."], 500);
  }

  respond([
    "success" => true,
    "booking" => [
      "booking_code" => $bookingCode,
      "client_name" => $name,
      "stylist" => $stylist,
      "booking_date" => $date,
      "booking_time" => $time,
      "services_text" => $servicesText,
      "total_price" => $totalPrice,
      "status" => "Terjadwal"
    ]
  ], 201);
}

// 4. Pelanggan membatalkan reservasinya sendiri dengan kode booking
if ($method === "POST" && $action === "cancel_by_code") {
  $code = strtoupper(trim($input["code"] ?? ""));
  $stmt = $conn->prepare(
    "UPDATE bookings SET status = 'Dibatalkan' WHERE booking_code = ? AND status = 'Terjadwal'"
  );
  $stmt->bind_param("s", $code);
  $stmt->execute();
  respond(["success" => true]);
}

// 5. Status & Login Admin (Session PHP)
if ($method === "GET" && $action === "admin_status") {
  respond(["loggedIn" => !empty($_SESSION["is_admin"])]);
}

if ($method === "POST" && $action === "admin_login") {
  $pin = $input["pin"] ?? "";
  if ($pin !== $ADMIN_PIN) {
    respond(["error" => "PIN Admin salah."], 401);
  }
  $_SESSION["is_admin"] = true;
  respond(["success" => true]);
}

if ($method === "POST" && $action === "admin_logout") {
  $_SESSION = [];
  session_destroy();
  respond(["success" => true]);
}

// 6. Daftar semua reservasi (Khusus Admin)
if ($method === "GET" && $action === "admin_list") {
  requireAdmin();
  $res = $conn->query(
    "SELECT booking_code, client_name, client_phone, stylist, booking_date, booking_time, services_text, total_price, status
     FROM bookings ORDER BY booking_date DESC, booking_time ASC"
  );
  $rows = [];
  while ($row = $res->fetch_assoc()) {
    $rows[] = $row;
  }
  respond(["bookings" => $rows]);
}

// 7. Update status reservasi (Khusus Admin)
if ($method === "POST" && $action === "admin_update_status") {
  requireAdmin();
  $code = strtoupper(trim($input["code"] ?? ""));
  $status = trim($input["status"] ?? "");
  $allowed = ["Terjadwal", "Check-In", "Selesai", "Dibatalkan"];

  if (!in_array($status, $allowed, true)) {
    respond(["error" => "Status tidak valid."], 400);
  }

  $stmt = $conn->prepare("UPDATE bookings SET status = ? WHERE booking_code = ?");
  $stmt->bind_param("ss", $status, $code);
  $stmt->execute();
  respond(["success" => true]);
}

respond(["error" => "Endpoint tidak ditemukan."], 404);
?>