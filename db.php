<?php
$host = "localhost";
$user = "root";
$pass = "";          // Default password XAMPP kosong
$dbname = "azza_salon";

$conn = new mysqli($host, $user, $pass, $dbname);

if ($conn->connect_error) {
  http_response_code(500);
  die("Koneksi database gagal: " . $conn->connect_error);
}

$conn->set_charset("utf8mb4");

// Jika file db.php dibuka langsung di browser untuk tes koneksi:
if (basename(__FILE__) === basename($_SERVER["SCRIPT_FILENAME"])) {
  echo "Koneksi MySQL Azza Salon berhasil!";
}
?>