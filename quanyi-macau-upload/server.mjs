import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));

// 載入可選 .env 設定檔（不覆蓋已存在之系統環境變數）
const DOTENV_PATH = path.join(ROOT, ".env");
if (fs.existsSync(DOTENV_PATH)) {
  for (const rawLine of fs.readFileSync(DOTENV_PATH, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx > 0) {
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

const PUBLIC_DIR = path.join(ROOT, "public");
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT, "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");
const PORT = Number(process.env.PORT || 4190);
const HOST = process.env.HOST || "0.0.0.0";
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "quanyi6227";
const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash("sha256").update(`quanyi-sid:${ADMIN_PASSWORD}`).digest("hex");
const ADMIN_COOKIE_NAME = "quanyi_admin_sid";

fs.mkdirSync(PUBLIC_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

function makeAdminToken() {
  return crypto.createHmac("sha256", SESSION_SECRET).update("quanyi-admin-v1").digest("hex");
}

function parseCookies(req) {
  const out = {};
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function isAdminAuthed(req) {
  const cookies = parseCookies(req);
  const provided = cookies[ADMIN_COOKIE_NAME] || "";
  const expected = makeAdminToken();
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(expected));
}

function isHttpsReq(req) {
  const proto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
  return proto === "https";
}

function makeCookieHeader(req, token, maxAge) {
  const parts = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${maxAge}`
  ];
  if (isHttpsReq(req)) parts.push("Secure");
  return parts.join("; ");
}

function digitsOnly(str) {
  return String(str || "").replace(/\D/g, "");
}

function getMacauDateStr(offsetDays = 0) {
  const macauNow = new Date(Date.now() + 8 * 3600 * 1000 + offsetDays * 86400 * 1000);
  const y = macauNow.getUTCFullYear();
  const m = String(macauNow.getUTCMonth() + 1).padStart(2, "0");
  const d = String(macauNow.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMacauTomorrowDateStr() {
  return getMacauDateStr(1);
}

const DEFAULT_CASES = [
  {
    id: "case-1",
    title: "黑沙環五金行 → 高士德裝修長料",
    tag: "裝修材料",
    dateLabel: "開篷平斗貨車・澳門區",
    summary: "8 呎夾板 15 塊、英泥及五金料準時送到樓下，全程防刮固定。",
    image: "/assets/img/service-renovation.jpg"
  },
  {
    id: "case-2",
    title: "氹仔海灣花園電單車拋錨拖運",
    tag: "電單車運送",
    dateLabel: "開篷平斗貨車・氹仔→澳門",
    summary: "配備木板斜台及橙色專業拉緊帶固定車身，安全直達車房。",
    image: "/assets/img/service-motorcycle.jpg"
  },
  {
    id: "case-3",
    title: "橫琴澳大宿舍搬遷與輕量傢俬",
    tag: "搬家／物件",
    dateLabel: "平斗／尾板車・澳大→澳門",
    summary: "明碼實價按區收費，協助同學及街坊搬運大件行李、梳化及紙箱。",
    image: "/assets/img/service-moving.jpg"
  },
  {
    id: "case-4",
    title: "路氹會展凌晨撤場與音響航空箱",
    tag: "活動／包鐘",
    dateLabel: "3.5噸升降尾板車・包鐘 4 小時",
    summary: "尾板穩陣裝卸燈箱鋁架及重型航空箱，配合商戶活動時間表。",
    image: "/assets/img/service-event.jpg"
  }
];

export const PRICE_TABLE = [
  { zone: "澳門", perTrip: 120, hourly: 230, rank: 1 },
  { zone: "港珠澳A區", perTrip: 160, hourly: 230, rank: 2 },
  { zone: "氹仔", perTrip: 190, hourly: 250, rank: 3 },
  { zone: "路氹城至路環市區", perTrip: 220, hourly: 260, rank: 4 },
  { zone: "竹灣、黑沙、九澳", perTrip: 240, hourly: 280, rank: 5 },
  { zone: "橫琴、澳大", perTrip: 320, hourly: 350, rank: 6 }
];

function makeCargoSvg(label, bgHex, accentHex) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320">
    <rect width="480" height="320" fill="${bgHex}"/>
    <rect x="40" y="54" width="400" height="212" rx="18" fill="#FFFFFF" stroke="${accentHex}" stroke-width="4"/>
    <rect x="78" y="96" width="136" height="118" rx="10" fill="${bgHex}" stroke="${accentHex}" stroke-width="3"/>
    <rect x="234" y="122" width="166" height="92" rx="10" fill="${bgHex}" stroke="${accentHex}" stroke-width="3"/>
    <path d="M78 135 H214 M146 96 V214" stroke="${accentHex}" stroke-width="2.5"/>
    <text x="240" y="250" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="700" fill="#16324F">${label}</text>
  </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const INITIAL_STORE = {
  settings: {
    bocAccountName: "陳*煒",
    bocPhone: "62270378",
    bocAccountNumber: "185000375238616",
    bocQrImage: null,
    wechatId: "62270378",
    wechatQrImage: "/assets/img/wechat-qr.jpg",
    facebookMessengerUrl: "https://m.me/109868321831581"
  },
  cases: DEFAULT_CASES,
  drivers: [
    {
      id: "c1",
      name: "陳師傅",
      tier: "core",
      vehicleType: "flatbed_35",
      vehicleLabel: "開篷平斗貨車",
      plate: "MW-7182",
      phone: "6686-0656",
      monthlyFee: 3500,
      rebatePoints: 3,
      shiftNote: "支援日夜兩更（夜更拍檔：阿軒）",
      twoShiftPartner: "阿軒（夜更・週末）"
    },
    {
      id: "c2",
      name: "李師傅",
      tier: "core",
      vehicleType: "tail_35",
      vehicleLabel: "3.5噸升降尾板車",
      plate: "MW-3905",
      phone: "6227-0378",
      monthlyFee: 3800,
      rebatePoints: 4,
      shiftNote: "熟悉路氹度假村卸貨區"
    },
    {
      id: "c3",
      name: "黃師傅",
      tier: "core",
      vehicleType: "flatbed_35",
      vehicleLabel: "開篷平斗貨車",
      plate: "MW-5218",
      phone: "6638-4420",
      monthlyFee: 3500,
      rebatePoints: 2,
      shiftNote: "專熟高士德及舊區窄巷"
    },
    {
      id: "c4",
      name: "梁師傅",
      tier: "core",
      vehicleType: "flatbed_35",
      vehicleLabel: "開篷平斗貨車",
      plate: "MW-6490",
      phone: "6641-7732",
      monthlyFee: 3600,
      rebatePoints: 2,
      shiftNote: "裝修長料及電單車運送主力"
    },
    {
      id: "c5",
      name: "何師傅",
      tier: "core",
      vehicleType: "tail_35",
      vehicleLabel: "3.5噸升降尾板車",
      plate: "MW-8841",
      phone: "6659-3108",
      monthlyFee: 3800,
      rebatePoints: 5,
      shiftNote: "重型傢俬及活動器材首選"
    },
    {
      id: "c6",
      name: "林師傅",
      tier: "core",
      vehicleType: "flatbed_35",
      vehicleLabel: "開篷平斗貨車",
      plate: "MW-2093",
      phone: "6674-5591",
      monthlyFee: 3500,
      rebatePoints: 1,
      shiftNote: "早午時段穩定接單"
    },
    {
      id: "c7",
      name: "鄭師傅",
      tier: "core",
      vehicleType: "flatbed_35",
      vehicleLabel: "開篷平斗貨車",
      plate: "MW-9430",
      phone: "6688-1265",
      monthlyFee: 3600,
      rebatePoints: 2,
      shiftNote: "港珠澳A區及北區常駐"
    },
    {
      id: "b1",
      name: "周師傅",
      tier: "backup",
      vehicleType: "flatbed_35",
      vehicleLabel: "開篷平斗貨車",
      plate: "MX-1402",
      phone: "6214-8901",
      monthlyFee: 0,
      commissionRate: 0.12,
      deposit: 800,
      shiftNote: "自備平斗貨車・免月費補位"
    },
    {
      id: "b2",
      name: "吳師傅",
      tier: "backup",
      vehicleType: "tail_35",
      vehicleLabel: "3.5噸升降尾板車",
      plate: "MX-5530",
      phone: "6239-4418",
      monthlyFee: 0,
      commissionRate: 0.15,
      deposit: 800,
      shiftNote: "個體尾板車・可夜間活動撤場"
    },
    {
      id: "b3",
      name: "譚師傅",
      tier: "backup",
      vehicleType: "flatbed_35",
      vehicleLabel: "開篷平斗貨車",
      plate: "MX-7098",
      phone: "6267-3310",
      monthlyFee: 0,
      commissionRate: 0.12,
      deposit: 800,
      shiftNote: "建材五金自備車・午間空檔補位"
    },
    {
      id: "b4",
      name: "區師傅",
      tier: "backup",
      vehicleType: "tail_35",
      vehicleLabel: "3.5噸升降尾板車",
      plate: "MX-8812",
      phone: "6285-9043",
      monthlyFee: 0,
      commissionRate: 0.12,
      deposit: 800,
      shiftNote: "週末及晚間彈性補位"
    },
    {
      id: "b5",
      name: "郭師傅",
      tier: "backup",
      vehicleType: "tail_35",
      vehicleLabel: "3.5噸升降尾板車",
      plate: "MX-9921",
      phone: "6291-6740",
      monthlyFee: 0,
      commissionRate: 0.15,
      deposit: 800,
      shiftNote: "演藝器材包車備援主力"
    }
  ],
  bookings: [
    {
      id: "MO-261214-01",
      createdAt: "2026-12-14T09:15:00+08:00",
      date: "2026-12-14",
      slot: "afternoon",
      slotLabel: "午更（13:00–17:30）",
      serviceCategory: "renovation",
      rateType: "per_trip",
      hours: 1,
      pickupZone: "澳門",
      pickupAddress: "黑沙環第五街聯發五金建材行",
      dropoffZone: "澳門",
      dropoffAddress: "高士德大馬路文華大廈3樓裝修單位",
      vehicleType: "flatbed_35",
      heightLimit19: false,
      needTailLift: false,
      stairsFloors: 0,
      helperCount: 0,
      cargoSummary: "裝修材料：夾板 12 塊（8呎長）、英泥 8 包及鋁材一批",
      cargoPhoto: makeCargoSvg("裝修材料：夾板12塊 + 英泥", "#FFF7ED", "#B54A24"),
      customerName: "張師傅（裝修判頭）",
      customerPhone: "6682-4190",
      companyTitle: "",
      estimatedMin: 120,
      estimatedMax: 160,
      finalPrice: null,
      billingMode: "driver_100",
      commissionRate: 0,
      driverId: null,
      status: "pending",
      podPhoto: null,
      depositAmount: 50,
      depositMethod: "中銀掃碼Cap圖",
      depositRef: "BOC-8821",
      refundAccount: "6682-4190",
      depositProof: makeCargoSvg("中銀轉帳成功 Cap圖 MOP50", "#EAF5EF", "#1F6B48"),
      depositStatus: "paid_pending_verify",
      depositRefundedAt: null,
      dispatcherNote: "澳門區每車起跳 MOP 120，須用平斗車載 8 呎長夾板"
    },
    {
      id: "MO-261214-02",
      createdAt: "2026-12-14T08:30:00+08:00",
      date: "2026-12-14",
      slot: "latenight",
      slotLabel: "凌晨撤場（22:30–03:30）",
      serviceCategory: "event_hourly",
      rateType: "hourly",
      hours: 4,
      pickupZone: "路氹城至路環市區",
      pickupAddress: "路氹金光會展展覽廳卸貨區 C 閘",
      dropoffZone: "澳門",
      dropoffAddress: "黑沙環工業大廈 4 期貨倉",
      vehicleType: "tail_35",
      heightLimit19: false,
      needTailLift: true,
      stairsFloors: 0,
      helperCount: 0,
      cargoSummary: "活動包鐘 4 小時：展覽燈箱鋁架 6 箱及音響航空箱 4 件",
      cargoPhoto: makeCargoSvg("會展包鐘4小時・燈箱音響", "#EFF6FF", "#1E3A8A"),
      customerName: "盛匯文化製作（黎先生）",
      customerPhone: "6690-1128",
      companyTitle: "盛匯文化製作有限公司",
      estimatedMin: 1190,
      estimatedMax: 1300,
      finalPrice: 1250,
      billingMode: "company_managed",
      commissionRate: 0.15,
      driverId: "c2",
      status: "assigned",
      podPhoto: null,
      depositAmount: 50,
      depositMethod: "中銀掃碼Cap圖",
      depositRef: "BOC-4410",
      refundAccount: "6690-1128",
      depositProof: makeCargoSvg("中銀轉帳成功 Cap圖 MOP50", "#EAF5EF", "#1F6B48"),
      depositStatus: "verified_held",
      depositRefundedAt: null,
      dispatcherNote: "路氹城包鐘 MOP 260×4 + 尾板夜間；已預報車牌 MW-3905"
    },
    {
      id: "MO-261214-03",
      createdAt: "2026-12-13T17:40:00+08:00",
      date: "2026-12-14",
      slot: "morning",
      slotLabel: "早更（08:00–12:30）",
      serviceCategory: "motorcycle",
      rateType: "per_trip",
      hours: 1,
      pickupZone: "氹仔",
      pickupAddress: "氹仔海灣花園對開巴士站旁",
      dropoffZone: "澳門",
      dropoffAddress: "澳門高士德車房修理門口",
      vehicleType: "flatbed_35",
      heightLimit19: false,
      needTailLift: false,
      stairsFloors: 0,
      helperCount: 0,
      cargoSummary: "電單車運送：150cc 綿羊仔半路拋錨連車匙拖運",
      cargoPhoto: makeCargoSvg("電單車運送（氹仔→澳門）", "#F0FDF4", "#1F6B48"),
      customerName: "周先生",
      customerPhone: "6635-9201",
      companyTitle: "",
      estimatedMin: 190,
      estimatedMax: 220,
      finalPrice: 190,
      billingMode: "driver_100",
      commissionRate: 0,
      driverId: "c1",
      status: "completed",
      podPhoto: makeCargoSvg("電單車已安全送達車房", "#ECFDF5", "#1F6B48"),
      depositAmount: 50,
      depositMethod: "中銀掃碼Cap圖",
      depositRef: "BOC-3309",
      refundAccount: "6635-9201",
      depositProof: makeCargoSvg("中銀轉帳成功 Cap圖 MOP50", "#EAF5EF", "#1F6B48"),
      depositStatus: "refunded",
      depositRefundedAt: "2026-12-14T11:45:00+08:00",
      dispatcherNote: "氹仔區每車起跳 MOP 190，街坊單 100% 歸陳師傅"
    },
    {
      id: "MO-261214-04",
      createdAt: "2026-12-14T11:10:00+08:00",
      date: "2026-12-14",
      slot: "evening",
      slotLabel: "晚更（18:00–22:00）",
      serviceCategory: "moving",
      rateType: "per_trip",
      hours: 1,
      pickupZone: "澳門",
      pickupAddress: "新口岸皇朝區大廈地面卸貨位",
      dropoffZone: "港珠澳A區",
      dropoffAddress: "港珠澳A區東創大廈B座大堂卸貨位",
      vehicleType: "flatbed_35",
      heightLimit19: false,
      needTailLift: false,
      stairsFloors: 0,
      helperCount: 1,
      cargoSummary: "輕搬家：紙箱 14 個、摺疊單車 1 架及電腦椅",
      cargoPhoto: makeCargoSvg("港珠澳A區輕搬家 14箱", "#FAF5FF", "#6B21A8"),
      customerName: "李小姐",
      customerPhone: "6344-9012",
      companyTitle: "",
      estimatedMin: 300,
      estimatedMax: 340,
      finalPrice: 300,
      billingMode: "driver_100",
      commissionRate: 0,
      driverId: "c1",
      status: "assigned",
      podPhoto: null,
      depositAmount: 50,
      depositMethod: "中銀掃碼Cap圖",
      depositRef: "BOC-7742",
      refundAccount: "6344-9012",
      depositProof: makeCargoSvg("中銀轉帳成功 Cap圖 MOP50", "#EAF5EF", "#1F6B48"),
      depositStatus: "verified_held",
      depositRefundedAt: null,
      dispatcherNote: "港珠澳A區每車 MOP 160 + 幫手搬運；陳師傅夜更拍檔阿軒接力"
    },
    {
      id: "MO-261214-05",
      createdAt: "2026-12-14T10:05:00+08:00",
      date: "2026-12-14",
      slot: "evening",
      slotLabel: "晚更（18:00–22:00）",
      serviceCategory: "renovation",
      rateType: "per_trip",
      hours: 1,
      pickupZone: "澳門",
      pickupAddress: "筷子基宏開大廈建材倉",
      dropoffZone: "竹灣、黑沙、九澳",
      dropoffAddress: "竹灣豪園別墅裝修工地",
      vehicleType: "tail_35",
      heightLimit19: false,
      needTailLift: true,
      stairsFloors: 0,
      helperCount: 0,
      cargoSummary: "裝修材料：雲石檯面 3 件及浴室櫃 2 座",
      cargoPhoto: makeCargoSvg("雲石檯面 + 浴室櫃（竹灣）", "#FFFBEB", "#B45309"),
      customerName: "創藝工程（吳生）",
      customerPhone: "6619-7780",
      companyTitle: "創藝室內設計工程",
      estimatedMin: 240,
      estimatedMax: 280,
      finalPrice: 240,
      billingMode: "company_managed",
      commissionRate: 0.15,
      driverId: "b2",
      status: "assigned",
      podPhoto: null,
      depositAmount: 50,
      depositMethod: "中銀掃碼Cap圖",
      depositRef: "BOC-6120",
      refundAccount: "6619-7780",
      depositProof: makeCargoSvg("中銀轉帳成功 Cap圖 MOP50", "#EAF5EF", "#1F6B48"),
      depositStatus: "verified_held",
      depositRefundedAt: null,
      dispatcherNote: "竹灣、黑沙、九澳每車 MOP 240（升降尾板免費配備），由外援吳師傅補位"
    },
    {
      id: "MO-261215-01",
      createdAt: "2026-12-14T14:20:00+08:00",
      date: "2026-12-15",
      slot: "morning",
      slotLabel: "早更（08:00–12:30）",
      serviceCategory: "moving",
      rateType: "per_trip",
      hours: 1,
      pickupZone: "橫琴、澳大",
      pickupAddress: "橫琴澳門大學 S8 研究生宿舍樓下",
      dropoffZone: "澳門",
      dropoffAddress: "澳門黑沙環海濱花園第5座",
      vehicleType: "flatbed_35",
      heightLimit19: false,
      needTailLift: false,
      stairsFloors: 0,
      helperCount: 0,
      cargoSummary: "澳大搬宿舍：大型行李箱 4 個、儲物膠箱 8 個及螢幕",
      cargoPhoto: makeCargoSvg("橫琴澳大搬宿舍・行李12件", "#FDF2F8", "#9D174D"),
      customerName: "何同學",
      customerPhone: "6643-0912",
      companyTitle: "",
      estimatedMin: 320,
      estimatedMax: 350,
      finalPrice: null,
      billingMode: "driver_100",
      commissionRate: 0,
      driverId: null,
      status: "pending",
      podPhoto: null,
      depositAmount: 50,
      depositMethod: "中銀掃碼Cap圖",
      depositRef: "BOC-9104",
      refundAccount: "6643-0912",
      depositProof: makeCargoSvg("中銀轉帳成功 Cap圖 MOP50", "#EAF5EF", "#1F6B48"),
      depositStatus: "paid_pending_verify",
      depositRefundedAt: null,
      dispatcherNote: "橫琴、澳大每車起跳 MOP 320，大廈地面上落優先派開篷平斗車"
    }
  ]
};

function readStore() {
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(INITIAL_STORE, null, 2), "utf8");
  }
  const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
  if (!parsed.settings) {
    parsed.settings = { ...INITIAL_STORE.settings };
  } else {
    if (parsed.settings.wechatId === undefined) parsed.settings.wechatId = "62270378";
    if (parsed.settings.wechatQrImage === undefined || !parsed.settings.wechatQrImage) {
      parsed.settings.wechatQrImage = "/assets/img/wechat-qr.jpg";
    }
    if (!parsed.settings.facebookMessengerUrl) {
      parsed.settings.facebookMessengerUrl = "https://m.me/109868321831581";
    }
    if (!parsed.settings.bocAccountNumber) {
      parsed.settings.bocAccountNumber = "185000375238616";
    }
    if (!parsed.settings.bocAccountName || parsed.settings.bocAccountName === "群益貨車（陳先生）") {
      parsed.settings.bocAccountName = "陳*煒";
    }
  }
  if (!Array.isArray(parsed.cases)) {
    parsed.cases = DEFAULT_CASES.map((c) => ({ ...c }));
  }
  return parsed;
}

function writeStore(store) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf8");
}

function computeSummary(store) {
  const today = "2026-12-14";
  const todayBookings = store.bookings.filter((b) => b.date === today);
  const pendingCount = store.bookings.filter((b) => b.status === "pending").length;
  const activeCoreIds = new Set(
    todayBookings
      .filter((b) => b.driverId && b.driverId.startsWith("c") && b.status !== "cancelled")
      .map((b) => b.driverId)
  );
  let companyManagedFeeTotal = 0;
  let totalGrossRevenue = 0;
  for (const b of store.bookings) {
    if (b.status === "cancelled") continue;
    const price = Number(b.finalPrice || b.estimatedMin || 0);
    totalGrossRevenue += price;
    if (b.billingMode === "company_managed" || (b.driverId && b.driverId.startsWith("b"))) {
      companyManagedFeeTotal += Math.round(price * Number(b.commissionRate || 0.15));
    }
  }
  const coreMonthlyFeeBase = store.drivers
    .filter((d) => d.tier === "core")
    .reduce((acc, d) => acc + d.monthlyFee, 0);
  const totalRebateCredits = store.drivers
    .filter((d) => d.tier === "core")
    .reduce((acc, d) => acc + Math.floor(Number(d.rebatePoints || 0) / 5) * 300, 0);

  const heldDepositTotal = store.bookings
    .filter((b) => b.depositStatus === "paid_pending_verify" || b.depositStatus === "verified_held")
    .reduce((acc, b) => acc + Number(b.depositAmount || 0), 0);

  const pendingRefundCount = store.bookings.filter(
    (b) => b.status === "completed" && b.depositStatus !== "refunded" && b.depositStatus !== "forfeited"
  ).length;

  return {
    todayCount: todayBookings.length,
    pendingCount,
    activeCoreCount: activeCoreIds.size,
    totalCoreDrivers: store.drivers.filter((d) => d.tier === "core").length,
    totalBackupDrivers: store.drivers.filter((d) => d.tier === "backup").length,
    companyManagedFeeTotal,
    totalGrossRevenue,
    coreMonthlyFeeBase,
    totalRebateCredits,
    heldDepositTotal,
    pendingRefundCount
  };
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "Pragma": "no-cache",
    "Expires": "0"
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 8 * 1024 * 1024) {
        reject(new Error("檔案過大，請壓縮圖片後再試"));
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

const SLOT_LABELS = {
  day: "日間營業（08:00–19:00）",
  after_19: "19:00 後夜間（雙倍起計・晚上無實價）",
  morning: "早更（08:00–12:30）",
  afternoon: "午更（13:00–17:30）",
  evening: "晚更（18:00–22:00）",
  latenight: "凌晨撤場（22:30–03:30）"
};

function isNightSlot(payload) {
  const t = String(payload.pickupTime || "").trim();
  if (/^\d{2}:\d{2}/.test(t)) {
    const h = Number(t.slice(0, 2));
    return h >= 19 || h < 8;
  }
  return payload.slot === "after_19" || payload.slot === "latenight";
}

function getHigherZoneRow(pickupZone, dropoffZone) {
  const p = PRICE_TABLE.find((r) => r.zone === pickupZone) || PRICE_TABLE[0];
  const d = PRICE_TABLE.find((r) => r.zone === dropoffZone) || PRICE_TABLE[0];
  return p.rank >= d.rank ? p : d;
}

function computeDeposit(payload) {
  return 50;
}

function estimateFare(payload) {
  const zoneRow = getHigherZoneRow(payload.pickupZone, payload.dropoffZone);
  const hours = Math.max(1, Math.min(8, Number(payload.hours || 1)));
  let base =
    payload.rateType === "hourly"
      ? zoneRow.hourly * hours
      : zoneRow.perTrip;

  base += Number(payload.stairsFloors || 0) * 45;
  if (payload.helperCount === "1" || payload.helperCount === 1) {
    base += 140;
  }

  if (isNightSlot(payload)) {
    const nightBase = Math.round(base * 2);
    return { min: nightBase, max: null, isNight: true };
  }

  const min = Math.round(base);
  const max = Math.round((base + 40) / 10) * 10;
  return { min, max, isNight: false };
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml"
};

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || "/", `http://127.0.0.1:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (req.method === "GET" && pathname === "/health") {
    return sendJson(res, 200, {
      ok: true,
      service: "quanyi-truck-dispatch",
      time: new Date().toISOString()
    });
  }

  // ===== Admin Session Auth =====
  if (req.method === "GET" && pathname === "/api/admin/session") {
    return sendJson(res, 200, {
      authenticated: isAdminAuthed(req),
      isProduction: IS_PRODUCTION
    });
  }

  if (req.method === "POST" && pathname === "/api/admin/login") {
    try {
      const payload = await readBody(req);
      const pw = String(payload.password || "");
      const a = Buffer.from(pw);
      const b = Buffer.from(ADMIN_PASSWORD);
      const match = a.length === b.length && crypto.timingSafeEqual(a, b);
      if (!match) {
        return sendJson(res, 401, { error: "台長密碼不正確，請重試" });
      }
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Set-Cookie": makeCookieHeader(req, makeAdminToken(), 604800),
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
      });
      res.end(JSON.stringify({ authenticated: true }));
      return;
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "登入失敗" });
    }
  }

  if (req.method === "POST" && pathname === "/api/admin/logout") {
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Set-Cookie": makeCookieHeader(req, "", 0),
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
    });
    res.end(JSON.stringify({ authenticated: false }));
    return;
  }

  if (req.method === "GET" && pathname === "/api/admin/export") {
    if (!isAdminAuthed(req)) {
      return sendJson(res, 401, { error: "請先登入台長密碼" });
    }
    const store = readStore();
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="quanyi-backup-${stamp}.json"`,
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
    });
    res.end(JSON.stringify(store, null, 2));
    return;
  }

  // ===== Public Privacy-Safe Endpoints =====
  if (req.method === "GET" && pathname === "/api/public/bootstrap") {
    const store = readStore();
    return sendJson(res, 200, {
      priceTable: PRICE_TABLE,
      settings: {
        bocAccountName: store.settings.bocAccountName,
        bocPhone: store.settings.bocPhone,
        bocAccountNumber: store.settings.bocAccountNumber || "185000375238616",
        bocQrImage: store.settings.bocQrImage,
        wechatId: store.settings.wechatId || "62270378",
        wechatQrImage: store.settings.wechatQrImage || null,
        facebookMessengerUrl: store.settings.facebookMessengerUrl || "https://m.me/109868321831581"
      },
      cases: store.cases,
      isProduction: IS_PRODUCTION
    });
  }

  if (req.method === "GET" && pathname === "/api/public/booking-status") {
    const qId = String(urlObj.searchParams.get("id") || "").trim().toUpperCase();
    const qTail = digitsOnly(urlObj.searchParams.get("phoneTail") || "");
    if (!qId || qTail.length !== 4) {
      return sendJson(res, 400, { error: "請輸入完整單號及聯絡電話尾 4 位" });
    }
    const store = readStore();
    const found = store.bookings.find((b) => {
      const idMatch = String(b.id || "").toUpperCase() === qId;
      const tail = digitsOnly(b.customerPhone).slice(-4);
      return idMatch && tail === qTail;
    });
    if (!found) {
      return sendJson(res, 404, { error: "找不到相符預約，請核對單號及電話尾 4 位" });
    }
    const drv = found.driverId ? store.drivers.find((d) => d.id === found.driverId) : null;
    return sendJson(res, 200, {
      booking: {
        id: found.id,
        date: found.date,
        slotLabel: found.slotLabel,
        serviceCategory: found.serviceCategory,
        pickupZone: found.pickupZone,
        dropoffZone: found.dropoffZone,
        vehicleType: found.vehicleType,
        estimatedMin: found.estimatedMin,
        estimatedMax: found.estimatedMax,
        finalPrice: found.finalPrice,
        status: found.status,
        depositAmount: found.depositAmount,
        depositStatus: found.depositStatus,
        assignedDriver: drv ? `${drv.name}（${drv.plate}）` : null
      }
    });
  }

  // ===== Protected Admin Endpoints =====
  if (req.method === "GET" && pathname === "/api/bootstrap") {
    if (!isAdminAuthed(req)) {
      return sendJson(res, 401, { error: "請先登入台長密碼" });
    }
    const store = readStore();
    return sendJson(res, 200, {
      priceTable: PRICE_TABLE,
      settings: store.settings,
      drivers: store.drivers,
      bookings: store.bookings,
      cases: store.cases,
      summary: computeSummary(store),
      isProduction: IS_PRODUCTION
    });
  }

  if (req.method === "PATCH" && pathname === "/api/settings") {
    if (!isAdminAuthed(req)) {
      return sendJson(res, 401, { error: "請先登入台長密碼" });
    }
    try {
      const patch = await readBody(req);
      const store = readStore();
      const next = { ...store.settings };
      if (patch.bocAccountName !== undefined) next.bocAccountName = String(patch.bocAccountName).trim();
      if (patch.bocPhone !== undefined) next.bocPhone = String(patch.bocPhone).trim();
      if (patch.bocQrImage !== undefined) {
        if (
          patch.bocQrImage === null ||
          (typeof patch.bocQrImage === "string" &&
            (patch.bocQrImage.startsWith("data:image/") || patch.bocQrImage.startsWith("/assets/img/")))
        ) {
          next.bocQrImage = patch.bocQrImage;
        }
      }
      if (patch.wechatId !== undefined) next.wechatId = String(patch.wechatId).trim();
      if (patch.wechatQrImage !== undefined) {
        if (
          patch.wechatQrImage === null ||
          (typeof patch.wechatQrImage === "string" &&
            (patch.wechatQrImage.startsWith("data:image/") || patch.wechatQrImage.startsWith("/assets/img/")))
        ) {
          next.wechatQrImage = patch.wechatQrImage;
        }
      }
      if (patch.facebookMessengerUrl !== undefined) {
        const fbUrl = String(patch.facebookMessengerUrl || "").trim();
        if (fbUrl === "" || /^https:\/\//i.test(fbUrl)) {
          next.facebookMessengerUrl = fbUrl;
        } else {
          return sendJson(res, 400, { error: "Facebook Messenger 連結必須以 https:// 開頭，或留空" });
        }
      }
      store.settings = next;
      writeStore(store);
      return sendJson(res, 200, { settings: store.settings });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "更新收款設定失敗" });
    }
  }

  if (req.method === "POST" && pathname === "/api/cases") {
    if (!isAdminAuthed(req)) {
      return sendJson(res, 401, { error: "請先登入台長密碼" });
    }
    try {
      const payload = await readBody(req);
      const title = String(payload.title || "").trim();
      if (!title) return sendJson(res, 400, { error: "請填寫案例標題" });
      const image =
        typeof payload.image === "string" &&
        (payload.image.startsWith("data:image/") || payload.image.startsWith("/assets/img/"))
          ? payload.image
          : "/assets/img/service-renovation.jpg";
      const store = readStore();
      const caseItem = {
        id: `case-${Date.now()}`,
        title,
        tag: String(payload.tag || "出車實錄").trim(),
        dateLabel: String(payload.dateLabel || "群益真實個案").trim(),
        summary: String(payload.summary || "").trim(),
        image
      };
      store.cases.unshift(caseItem);
      writeStore(store);
      return sendJson(res, 201, { caseItem, cases: store.cases });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "新增案例失敗" });
    }
  }

  if (req.method === "DELETE" && pathname.startsWith("/api/cases/")) {
    if (!isAdminAuthed(req)) {
      return sendJson(res, 401, { error: "請先登入台長密碼" });
    }
    const id = pathname.replace("/api/cases/", "");
    const store = readStore();
    store.cases = store.cases.filter((c) => c.id !== id);
    writeStore(store);
    return sendJson(res, 200, { cases: store.cases });
  }

  if (req.method === "GET" && pathname === "/api/price-table") {
    return sendJson(res, 200, { priceTable: PRICE_TABLE });
  }

  if (req.method === "POST" && pathname === "/api/bookings") {
    try {
      const payload = await readBody(req);
      if (!payload.pickupAddress || !payload.dropoffAddress || !payload.customerName || !payload.customerPhone) {
        return sendJson(res, 400, { error: "請填齊起點、終點、聯絡人及電話" });
      }
      if (!payload.depositProof || typeof payload.depositProof !== "string" || !payload.depositProof.startsWith("data:image/")) {
        return sendJson(res, 400, { error: "請先轉帳留車押金並上傳轉帳截圖" });
      }
      const store = readStore();
      const dateStr = String(payload.date || "").trim().slice(0, 10);
      const minDate = getMacauTomorrowDateStr();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || dateStr < minDate) {
        return sendJson(res, 400, {
          error: `僅接受預約明日（${minDate}）或之後的日期，今日及過去日期不可預約，請重新選擇用車日期。`
        });
      }
      const compactDate = dateStr.replace(/-/g, "").slice(2);
      const sameDayCount = store.bookings.filter((b) => b.date === dateStr).length + 1;
      const id = `MO-${compactDate}-${String(sameDayCount).padStart(2, "0")}`;
      const fare = estimateFare(payload);
      const depositAmount = computeDeposit(payload);
      const photo =
        typeof payload.cargoPhoto === "string" && payload.cargoPhoto.startsWith("data:image/")
          ? payload.cargoPhoto
          : makeCargoSvg(
              (payload.cargoSummary || "群益貨運預約").slice(0, 14),
              "#F8FAFC",
              "#16324F"
            );
      const depositProof = payload.depositProof;

      const nightFlag = isNightSlot(payload);
      const timeStr = String(payload.pickupTime || "").trim();
      const computedSlotLabel = timeStr
        ? `${timeStr}（${nightFlag ? "19:00後雙倍・晚上無實價" : "日間 08:00–19:00"}）`
        : SLOT_LABELS[payload.slot] || SLOT_LABELS.day;

      const newBooking = {
        id,
        createdAt: new Date().toISOString(),
        date: dateStr,
        pickupTime: timeStr || "",
        slot: nightFlag ? "after_19" : payload.slot || "day",
        slotLabel: computedSlotLabel,
        serviceCategory: payload.serviceCategory || "moving",
        rateType: payload.rateType === "hourly" ? "hourly" : "per_trip",
        hours: Math.max(1, Math.min(8, Number(payload.hours || 1))),
        pickupZone: payload.pickupZone || "澳門",
        pickupAddress: String(payload.pickupAddress).trim(),
        dropoffZone: payload.dropoffZone || "澳門",
        dropoffAddress: String(payload.dropoffAddress).trim(),
        vehicleType: payload.vehicleType === "tail_35" ? "tail_35" : "flatbed_35",
        heightLimit19: Boolean(payload.heightLimit19),
        needTailLift: Boolean(payload.needTailLift),
        stairsFloors: Number(payload.stairsFloors || 0),
        helperCount: payload.helperCount === "other" ? "other" : Number(payload.helperCount || 0),
        helperOtherNote: String(payload.helperOtherNote || "").trim(),
        cargoSummary: String(payload.cargoSummary || "標準貨物運送").trim(),
        cargoPhoto: photo,
        customerName: String(payload.customerName).trim(),
        customerPhone: String(payload.customerPhone).trim(),
        companyTitle: String(payload.companyTitle || "").trim(),
        estimatedMin: fare.min,
        estimatedMax: fare.max,
        isNightRate: Boolean(fare.isNight),
        finalPrice: null,
        billingMode: payload.companyTitle ? "company_managed" : "driver_100",
        commissionRate: payload.companyTitle ? 0.15 : 0,
        driverId: null,
        status: "pending",
        podPhoto: null,
        depositAmount,
        depositMethod: "直接轉帳截圖",
        depositRef: String(payload.depositRef || "").trim(),
        refundAccount: String(payload.refundAccount || payload.customerPhone).trim(),
        depositProof,
        depositStatus: "paid_pending_verify",
        depositRefundedAt: null,
        dispatcherNote: String(payload.notes || "").trim()
      };

      store.bookings.unshift(newBooking);
      writeStore(store);
      return sendJson(res, 201, { booking: newBooking, summary: computeSummary(store) });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "提交預約失敗" });
    }
  }

  if (req.method === "PATCH" && pathname.startsWith("/api/bookings/")) {
    if (!isAdminAuthed(req)) {
      return sendJson(res, 401, { error: "請先登入台長密碼" });
    }
    try {
      const id = pathname.replace("/api/bookings/", "");
      const patch = await readBody(req);
      const store = readStore();
      const idx = store.bookings.findIndex((b) => b.id === id);
      if (idx === -1) {
        return sendJson(res, 404, { error: "找不到該筆預約單" });
      }
      const prev = store.bookings[idx];
      const next = { ...prev };

      if (patch.finalPrice !== undefined) {
        next.finalPrice = patch.finalPrice === null || patch.finalPrice === "" ? null : Number(patch.finalPrice);
      }
      if (patch.driverId !== undefined) {
        next.driverId = patch.driverId || null;
      }
      if (patch.billingMode !== undefined) {
        next.billingMode = patch.billingMode === "company_managed" ? "company_managed" : "driver_100";
      }
      if (patch.commissionRate !== undefined) {
        next.commissionRate = Number(patch.commissionRate);
      } else if (next.driverId) {
        const drv = store.drivers.find((d) => d.id === next.driverId);
        if (drv && drv.tier === "backup") {
          next.commissionRate = drv.commissionRate || 0.15;
        } else if (next.billingMode === "company_managed") {
          next.commissionRate = 0.15;
        } else {
          next.commissionRate = 0;
        }
      }
      if (patch.dispatcherNote !== undefined) {
        next.dispatcherNote = String(patch.dispatcherNote);
      }
      if (patch.podPhoto !== undefined) {
        next.podPhoto = patch.podPhoto;
      }
      if (patch.depositStatus !== undefined) {
        next.depositStatus = patch.depositStatus;
        if (patch.depositStatus === "refunded") {
          next.depositRefundedAt = new Date().toISOString();
        }
      }
      if (patch.status !== undefined) {
        next.status = patch.status;
      } else if (next.driverId && prev.status === "pending") {
        next.status = "assigned";
      }

      if (prev.status !== "completed" && next.status === "completed" && next.driverId && next.billingMode === "company_managed") {
        const drv = store.drivers.find((d) => d.id === next.driverId && d.tier === "core");
        if (drv) {
          drv.rebatePoints = Number(drv.rebatePoints || 0) + 1;
        }
      }

      store.bookings[idx] = next;
      writeStore(store);
      return sendJson(res, 200, { booking: next, drivers: store.drivers, summary: computeSummary(store) });
    } catch (err) {
      return sendJson(res, 400, { error: err.message || "更新失敗" });
    }
  }

function getPublicOrigin(req) {
  const configured = String(process.env.PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || `127.0.0.1:${PORT}`).split(",")[0].trim();
  const forwardedProto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
  const proto = forwardedProto || (IS_PRODUCTION ? "https" : "http");
  return `${proto}://${host}`;
}

const NOINDEX_ROUTES = new Set([
  "/dispatch",
  "/driver",
  "/poster",
  "/redesign-preview",
  "/mobile-preview"
]);

  if (req.method === "GET" && pathname === "/robots.txt") {
    const origin = getPublicOrigin(req);
    const body = [
      "User-agent: *",
      "Allow: /",
      "Disallow: /dispatch",
      "Disallow: /driver",
      "Disallow: /redesign-preview",
      "Disallow: /mobile-preview",
      "Disallow: /poster",
      "Disallow: /api/",
      `Sitemap: ${origin}/sitemap.xml`
    ].join("\n") + "\n";
    res.writeHead(200, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
    });
    res.end(body);
    return;
  }

  if (req.method === "GET" && pathname === "/sitemap.xml") {
    const origin = getPublicOrigin(req);
    const lastmod = getMacauDateStr(0);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
    res.writeHead(200, {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
    });
    res.end(xml);
    return;
  }

  let relFile = null;
  if (pathname === "/") relFile = "index.html";
  else if (pathname === "/dispatch") relFile = "dispatch.html";
  else if (pathname === "/driver") relFile = "driver.html";
  else if (pathname === "/poster") relFile = "poster.html";
  else if (pathname === "/redesign-preview") relFile = "redesign-preview.html";
  else if (pathname === "/mobile-preview") relFile = "mobile-preview.html";
  else if (pathname.startsWith("/assets/")) relFile = pathname.replace("/assets/", "");

  if (!relFile) {
    res.writeHead(404, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
    });
    res.end("Not Found");
    return;
  }

  const fullPath = path.normalize(path.join(PUBLIC_DIR, relFile));
  if (!fullPath.startsWith(PUBLIC_DIR) || !fs.existsSync(fullPath)) {
    res.writeHead(404, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"
    });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const headers = {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "Pragma": "no-cache",
    "Expires": "0"
  };
  if (NOINDEX_ROUTES.has(pathname)) {
    headers["X-Robots-Tag"] = "noindex, nofollow";
  }
  res.writeHead(200, headers);
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Quanyi Truck Dispatch running at http://127.0.0.1:${PORT}/ (bind ${HOST}, prod=${IS_PRODUCTION})`);
});
