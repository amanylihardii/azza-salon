// Daftar layanan Azza Salon (Khusus Wanita)
const SALON_SERVICES = [
  {
    id: "hair-cut",
    category: "hair",
    categoryLabel: "Rambut & Hijab",
    name: "Potong Rambut & Blow Hijab",
    desc: "Potongan rapi khusus wanita dengan vitamin rambut dan blow-dry lembut.",
    duration: 45,
    price: 165000
  },
  {
    id: "hair-creambath",
    category: "hair",
    categoryLabel: "Rambut & Hijab",
    name: "Creambath Royal Ginseng & Lavender",
    desc: "Pijat kulit kepala rileks, uap hangat, dan krim anti-rontok ramah hijab.",
    duration: 60,
    price: 185000
  },
  {
    id: "facial-hydra",
    category: "facial",
    categoryLabel: "Wajah & Glow",
    name: "Amethyst Glow Hydrafacial",
    desc: "Pembersihan pori lembut, pijat roller dingin, dan infus serum glowing.",
    duration: 60,
    price: 275000
  },
  {
    id: "facial-totok",
    category: "facial",
    categoryLabel: "Wajah & Glow",
    name: "Totok Wajah Aura Muslimah",
    desc: "Akupresur titik wajah tradisional dengan masker mutiara pencerah.",
    duration: 45,
    price: 145000
  },
  {
    id: "spa-lulur",
    category: "spa",
    categoryLabel: "Body Spa & Lulur",
    name: "Lulur Lavender Jawa & Mandi Susu",
    desc: "Scrub aromatik dan mandi susu di ruang tertutup 100% privat.",
    duration: 90,
    price: 320000
  },
  {
    id: "spa-massage",
    category: "spa",
    categoryLabel: "Body Spa & Lulur",
    name: "Pijat Aromaterapi Relaksasi",
    desc: "Pijat seluruh tubuh dengan minyak lavender hangat oleh terapis wanita.",
    duration: 75,
    price: 245000
  }
];

// Pilihan jam operasional Azza Salon
const TIME_SLOTS = [
  "09:00",
  "10:00",
  "11:00",
  "13:00",
  "14:00",
  "15:30",
  "17:00",
  "18:30"
];