export const PRICE_TABLE = [
  { zone: "澳門", perTrip: 120, hourly: 230, rank: 1 },
  { zone: "港珠澳A區", perTrip: 160, hourly: 230, rank: 2 },
  { zone: "氹仔", perTrip: 190, hourly: 250, rank: 3 },
  { zone: "路氹城至路環市區", perTrip: 220, hourly: 260, rank: 4 },
  { zone: "竹灣、黑沙、九澳", perTrip: 240, hourly: 280, rank: 5 },
  { zone: "橫琴、澳大", perTrip: 320, hourly: 350, rank: 6 }
];

export const SERVICE_LABELS = {
  renovation: "裝修材料",
  motorcycle: "電單車運送",
  moving: "搬家／大小物件",
  event_hourly: "活動／商戶包鐘"
};

const VEHICLE_LABELS = {
  flatbed_35: "開篷平斗貨車",
  tail_35: "3.5噸升降尾板車"
};

const SLOT_LABELS = {
  morning: "早更（08:00–12:30）",
  afternoon: "午更（13:00–17:30）",
  evening: "晚更（18:00–22:00）",
  latenight: "凌晨撤場（22:30–03:30）"
};

const STATUS_META = {
  pending: { text: "待核價派單", cls: "badge-warn" },
  confirmed: { text: "已核價待派車", cls: "badge-accent" },
  assigned: { text: "已鎖定師傅", cls: "badge-success" },
  completed: { text: "已完成", cls: "badge" },
  cancelled: { text: "已取消", cls: "badge-danger" }
};

export function getServiceLabel(key) {
  return SERVICE_LABELS[key] || "搬運運送";
}

export function getVehicleLabel(key) {
  return VEHICLE_LABELS[key] || key;
}

export function getSlotLabel(key) {
  return SLOT_LABELS[key] || key;
}

export function getStatusBadge(status) {
  const m = STATUS_META[status] || { text: status, cls: "badge" };
  return `<span class="badge ${m.cls}">${m.text}</span>`;
}

export function getDepositBadge(status, amount) {
  const amt = amount ? ` MOP ${amount}` : "";
  if (status === "refunded") {
    return `<span class="badge badge-success tabular">本人已轉帳退還${amt}</span>`;
  }
  if (status === "verified_held") {
    return `<span class="badge badge-success tabular">已核實收妥${amt}（完工退還）</span>`;
  }
  if (status === "forfeited") {
    return `<span class="badge badge-danger tabular">爽約未退${amt}</span>`;
  }
  return `<span class="badge badge-warn tabular">待核中銀Cap圖${amt}</span>`;
}

export const DEFAULT_BOC_QR_SVG =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220">
    <rect width="220" height="220" rx="14" fill="#FFFFFF" stroke="#B3261E" stroke-width="4"/>
    <rect x="0" y="0" width="220" height="36" rx="12" fill="#B3261E"/>
    <text x="110" y="23" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">中國銀行澳門・掃碼轉帳</text>
    <g transform="translate(38,48)">
      <rect x="0" y="0" width="38" height="38" fill="none" stroke="#162436" stroke-width="6"/>
      <rect x="11" y="11" width="16" height="16" fill="#162436"/>
      <rect x="106" y="0" width="38" height="38" fill="none" stroke="#162436" stroke-width="6"/>
      <rect x="117" y="11" width="16" height="16" fill="#162436"/>
      <rect x="0" y="106" width="38" height="38" fill="none" stroke="#162436" stroke-width="6"/>
      <rect x="11" y="117" width="16" height="16" fill="#162436"/>
      <rect x="54" y="4" width="14" height="14" fill="#162436"/>
      <rect x="78" y="4" width="14" height="14" fill="#162436"/>
      <rect x="54" y="28" width="14" height="14" fill="#B3261E"/>
      <rect x="78" y="28" width="14" height="14" fill="#162436"/>
      <rect x="4" y="54" width="14" height="14" fill="#162436"/>
      <rect x="28" y="54" width="14" height="14" fill="#162436"/>
      <rect x="56" y="56" width="32" height="32" rx="6" fill="#B3261E"/>
      <text x="72" y="77" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="900" fill="#FFFFFF">中銀</text>
      <rect x="104" y="54" width="14" height="14" fill="#162436"/>
      <rect x="128" y="54" width="14" height="14" fill="#162436"/>
      <rect x="4" y="78" width="14" height="14" fill="#162436"/>
      <rect x="28" y="78" width="14" height="14" fill="#B3261E"/>
      <rect x="104" y="78" width="14" height="14" fill="#162436"/>
      <rect x="128" y="78" width="14" height="14" fill="#162436"/>
      <rect x="54" y="106" width="14" height="14" fill="#162436"/>
      <rect x="78" y="106" width="14" height="14" fill="#162436"/>
      <rect x="106" y="106" width="16" height="16" fill="#162436"/>
      <rect x="128" y="126" width="16" height="18" fill="#162436"/>
      <rect x="54" y="128" width="36" height="14" fill="#162436"/>
    </g>
    <text x="110" y="208" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#5C6673">台長後台可上載真實中銀收款碼</text>
  </svg>`);

export const DEFAULT_WECHAT_QR_SVG =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220">
    <rect width="220" height="220" rx="14" fill="#FFFFFF" stroke="#07C160" stroke-width="4"/>
    <rect x="0" y="0" width="220" height="36" rx="12" fill="#07C160"/>
    <text x="110" y="23" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">微信聯絡・群益貨車</text>
    <g transform="translate(38,48)">
      <rect x="0" y="0" width="38" height="38" fill="none" stroke="#162436" stroke-width="6"/>
      <rect x="11" y="11" width="16" height="16" fill="#162436"/>
      <rect x="106" y="0" width="38" height="38" fill="none" stroke="#162436" stroke-width="6"/>
      <rect x="117" y="11" width="16" height="16" fill="#162436"/>
      <rect x="0" y="106" width="38" height="38" fill="none" stroke="#162436" stroke-width="6"/>
      <rect x="11" y="117" width="16" height="16" fill="#162436"/>
      <rect x="54" y="6" width="14" height="14" fill="#07C160"/>
      <rect x="78" y="6" width="14" height="14" fill="#162436"/>
      <rect x="54" y="28" width="14" height="14" fill="#162436"/>
      <rect x="78" y="28" width="14" height="14" fill="#07C160"/>
      <rect x="4" y="54" width="14" height="14" fill="#162436"/>
      <rect x="28" y="54" width="14" height="14" fill="#162436"/>
      <rect x="56" y="56" width="32" height="32" rx="6" fill="#07C160"/>
      <text x="72" y="77" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="900" fill="#FFFFFF">微信</text>
      <rect x="104" y="54" width="14" height="14" fill="#162436"/>
      <rect x="128" y="54" width="14" height="14" fill="#162436"/>
      <rect x="4" y="78" width="14" height="14" fill="#07C160"/>
      <rect x="28" y="78" width="14" height="14" fill="#162436"/>
      <rect x="104" y="78" width="14" height="14" fill="#162436"/>
      <rect x="128" y="78" width="14" height="14" fill="#07C160"/>
      <rect x="54" y="106" width="14" height="14" fill="#162436"/>
      <rect x="78" y="106" width="14" height="14" fill="#162436"/>
      <rect x="106" y="106" width="16" height="16" fill="#162436"/>
      <rect x="128" y="126" width="16" height="18" fill="#162436"/>
      <rect x="54" y="128" width="36" height="14" fill="#162436"/>
    </g>
    <text x="110" y="208" text-anchor="middle" font-family="sans-serif" font-size="11" font-weight="700" fill="#5C6673">台長後台可上載真實微信二維碼</text>
  </svg>`);

export function getHigherZoneRow(pickupZone, dropoffZone) {
  const p = PRICE_TABLE.find((r) => r.zone === pickupZone) || PRICE_TABLE[0];
  const d = PRICE_TABLE.find((r) => r.zone === dropoffZone) || PRICE_TABLE[0];
  return p.rank >= d.rank ? p : d;
}

export function computeDeposit(form) {
  return 50;
}

export function isNightTime(form) {
  const t = String(form.pickupTime || "").trim();
  if (/^\d{2}:\d{2}/.test(t)) {
    const h = Number(t.slice(0, 2));
    return h >= 19 || h < 8;
  }
  return form.slot === "after_19" || form.slot === "latenight";
}

export function estimatePrice(form) {
  const zoneRow = getHigherZoneRow(form.pickupZone, form.dropoffZone);
  const hours = Math.max(1, Math.min(8, Number(form.hours || 1)));
  let base = form.rateType === "hourly" ? zoneRow.hourly * hours : zoneRow.perTrip;
  base += Number(form.stairsFloors || 0) * 45;
  const hasCustomHelper = form.helperCount === "other";
  if (form.helperCount === "1" || form.helperCount === 1) {
    base += 140;
  }
  if (isNightTime(form)) {
    const nightBase = Math.round(base * 2);
    return { min: nightBase, max: null, isNight: true, baseZone: zoneRow.zone, hasCustomHelper };
  }
  const min = Math.round(base);
  const max = Math.round((base + 40) / 10) * 10;
  return { min, max, isNight: false, baseZone: zoneRow.zone, hasCustomHelper };
}

export async function apiPublicBootstrap() {
  const res = await fetch(`/api/public/bootstrap?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("無法載入價目表與公開資料");
  return res.json();
}

export async function apiLookupBooking(id, phoneTail) {
  const q = new URLSearchParams({ id: String(id || "").trim(), phoneTail: String(phoneTail || "").trim(), t: String(Date.now()) });
  const res = await fetch(`/api/public/booking-status?${q.toString()}`, { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || "查詢預約失敗");
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function apiAdminSession() {
  const res = await fetch(`/api/admin/session?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) return { authenticated: false };
  return res.json();
}

export async function apiAdminLogin(password) {
  const res = await fetch(`/api/admin/login?t=${Date.now()}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "密碼不正確");
  return data;
}

export async function apiAdminLogout() {
  const res = await fetch(`/api/admin/logout?t=${Date.now()}`, { method: "POST" });
  return res.json();
}

export async function apiAddCase(payload) {
  const res = await fetch(`/api/cases?t=${Date.now()}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "新增案例失敗");
  return data;
}

export async function apiDeleteCase(id) {
  const res = await fetch(`/api/cases/${encodeURIComponent(id)}?t=${Date.now()}`, {
    method: "DELETE"
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "刪除案例失敗");
  return data;
}

export async function apiBootstrap() {
  const res = await fetch(`/api/bootstrap?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) {
    const err = new Error(res.status === 401 ? "請先登入台長密碼" : "無法載入車隊及預約資料");
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function apiCreateBooking(payload) {
  const res = await fetch(`/api/bookings?t=${Date.now()}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "預約提交失敗");
  return data;
}

export async function apiPatchBooking(id, patch) {
  const res = await fetch(`/api/bookings/${encodeURIComponent(id)}?t=${Date.now()}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "更新訂單失敗");
  return data;
}

export async function apiPatchSettings(patch) {
  const res = await fetch(`/api/settings?t=${Date.now()}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "更新收款碼設定失敗");
  return data;
}

export function getMacauTomorrowDateStr() {
  const macauNow = new Date(Date.now() + 8 * 3600 * 1000 + 86400 * 1000);
  const y = macauNow.getUTCFullYear();
  const m = String(macauNow.getUTCMonth() + 1).padStart(2, "0");
  const d = String(macauNow.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function initInfoPopovers() {
  const positionPopover = (wrap) => {
    const btn = wrap.querySelector(".info-btn");
    const pop = wrap.querySelector(".info-popover");
    if (!btn || !pop) return;
    const margin = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const popW = Math.min(320, Math.max(200, vw - margin * 2));
    pop.style.width = `${popW}px`;
    const btnRect = btn.getBoundingClientRect();
    let left = btnRect.left - 8;
    left = Math.max(margin, Math.min(left, vw - popW - margin));
    pop.style.left = `${left}px`;
    // 先放於可見位置以量度實際高度
    const popH = Math.min(pop.offsetHeight || 140, vh * 0.6);
    let top = btnRect.bottom + 8;
    if (top + popH > vh - margin && btnRect.top - popH - 8 >= margin) {
      top = btnRect.top - popH - 8;
    }
    top = Math.max(margin, Math.min(top, Math.max(margin, vh - popH - margin)));
    pop.style.top = `${top}px`;
  };

  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".info-btn");
    if (btn) {
      e.stopPropagation();
      const wrap = btn.closest(".info-wrap");
      const wasOpen = wrap.classList.contains("open");
      document.querySelectorAll(".info-wrap.open").forEach((el) => el.classList.remove("open"));
      if (!wasOpen) {
        wrap.classList.add("open");
        positionPopover(wrap);
      }
      return;
    }
    if (!e.target.closest(".info-popover")) {
      document.querySelectorAll(".info-wrap.open").forEach((el) => el.classList.remove("open"));
    }
  });

  window.addEventListener("resize", () => {
    document.querySelectorAll(".info-wrap.open").forEach((wrap) => positionPopover(wrap));
  });

  window.addEventListener(
    "scroll",
    () => {
      document.querySelectorAll(".info-wrap.open").forEach((wrap) => positionPopover(wrap));
    },
    true
  );

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".info-wrap.open").forEach((el) => el.classList.remove("open"));
    }
  });
}

export function getUiState() {
  const saved = JSON.parse(localStorage.getItem("macau_truck_ui_state") || "{}");
  return {
    viewMode: saved.viewMode || "normal",
    authMode: saved.authMode || "guest",
    theme: saved.theme || "light"
  };
}

export function saveUiState(next) {
  localStorage.setItem("macau_truck_ui_state", JSON.stringify(next));
}

export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "light");
}

export function mountStateToolbar(activeRoute, onStateChange, opts = {}) {
  const state = getUiState();
  applyTheme(state.theme);

  if (opts.hideInProduction && !window.location.search.includes("preview=1")) {
    return state;
  }

  const dock = document.createElement("div");
  dock.className = "state-dock";
  dock.innerHTML = `
    <div class="state-drawer" id="stateDrawer">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:13px;font-weight:800;">系統視圖與狀態切換</span>
        <button type="button" class="btn-sm" id="closeStateDrawer" style="min-height:30px;padding:0 8px;">收起</button>
      </div>
      <div>
        <div class="state-row-label">頁面角色</div>
        <div class="chip-row">
          <a class="chip ${activeRoute === "/" ? "active" : ""}" href="/" style="display:inline-flex;align-items:center;text-decoration:none;">客人預約</a>
          <a class="chip ${activeRoute === "/dispatch" ? "active" : ""}" href="/dispatch" style="display:inline-flex;align-items:center;text-decoration:none;">台長後台</a>
          <a class="chip ${activeRoute === "/driver" ? "active" : ""}" href="/driver" style="display:inline-flex;align-items:center;text-decoration:none;">司機輕量頁</a>
        </div>
      </div>
      <div>
        <div class="state-row-label">頁面狀態</div>
        <div class="chip-row" data-group="viewMode">
          <button type="button" class="chip ${state.viewMode === "normal" ? "active" : ""}" data-val="normal">正常</button>
          <button type="button" class="chip ${state.viewMode === "empty" ? "active" : ""}" data-val="empty">空狀態</button>
          <button type="button" class="chip ${state.viewMode === "loading" ? "active" : ""}" data-val="loading">載入中</button>
          <button type="button" class="chip ${state.viewMode === "error" ? "active" : ""}" data-val="error">網絡異常</button>
        </div>
      </div>
      <div>
        <div class="state-row-label">登入身份</div>
        <div class="chip-row" data-group="authMode">
          <button type="button" class="chip ${state.authMode === "guest" ? "active" : ""}" data-val="guest">未登入訪客</button>
          <button type="button" class="chip ${state.authMode === "member" ? "active" : ""}" data-val="member">已登入熟客</button>
        </div>
      </div>
      <div>
        <div class="state-row-label">配色主題</div>
        <div class="chip-row" data-group="theme">
          <button type="button" class="chip ${state.theme === "light" ? "active" : ""}" data-val="light">淺色模式</button>
          <button type="button" class="chip ${state.theme === "dark" ? "active" : ""}" data-val="dark">深色模式</button>
        </div>
      </div>
    </div>
    <button type="button" class="state-toggle-pill" id="toggleStateDock">視圖控制 ⚙</button>
  `;
  document.body.appendChild(dock);

  const toggleBtn = dock.querySelector("#toggleStateDock");
  const closeBtn = dock.querySelector("#closeStateDrawer");
  toggleBtn.onclick = () => dock.classList.toggle("open");
  closeBtn.onclick = () => dock.classList.remove("open");

  dock.querySelectorAll(".chip[data-val]").forEach((btn) => {
    btn.onclick = () => {
      const group = btn.closest("[data-group]").getAttribute("data-group");
      const val = btn.getAttribute("data-val");
      const cur = getUiState();
      cur[group] = val;
      saveUiState(cur);
      if (group === "theme") applyTheme(val);
      btn.closest("[data-group]").querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      if (onStateChange) onStateChange(cur);
    };
  });

  return state;
}

export function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 720;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w > h) {
            h = Math.round((h * maxSide) / w);
            w = maxSide;
          } else {
            w = Math.round((w * maxSide) / h);
            h = maxSide;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.onerror = () => reject(new Error("圖片讀取失敗"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("檔案讀取失敗"));
    reader.readAsDataURL(file);
  });
}

export function buildWeChatCardText(booking, driver) {
  const price = booking.finalPrice || booking.estimatedMin;
  const rateDesc =
    booking.rateType === "hourly"
      ? `包鐘 ${booking.hours || 1} 小時`
      : `每車計費`;
  const modeText =
    booking.billingMode === "company_managed"
      ? `公司月結統籌單（平台收款，司機保證結算 MOP ${Math.round(price * (1 - (booking.commissionRate || 0.15)))}）`
      : `街坊直收單（司機 100% 實收 MOP ${price}）`;
  const depText = `（客人已中銀掃碼付 MOP ${booking.depositAmount || 50} 留車押金，完工後由負責人轉帳退還）`;
  return [
    `【群益貨車・預約派單】單號 ${booking.id}`,
    `司機：${driver ? `${driver.name}（${driver.plate}）` : "待指定"}`,
    `時間：${booking.date} ${booking.slotLabel}`,
    `服務：${getServiceLabel(booking.serviceCategory)}・${rateDesc}`,
    `起點：${booking.pickupZone}｜${booking.pickupAddress}`,
    `終點：${booking.dropoffZone}｜${booking.dropoffAddress}`,
    `車型條件：${getVehicleLabel(booking.vehicleType)}${booking.heightLimit19 ? "｜標記1.9m限高（僅地面裝卸）" : ""}${booking.needTailLift ? "｜須用尾板" : ""}${booking.stairsFloors > 0 ? `｜唐樓${booking.stairsFloors}樓` : ""}${booking.helperCount === "other" ? `｜搬運需求：其他（${booking.helperOtherNote || "待台長溝通"}）` : booking.helperCount === 1 || booking.helperCount === "1" ? "｜司機幫手搬運" : ""}`,
    `貨物：${booking.cargoSummary}`,
    `客人：${booking.customerName}（電話 ${booking.customerPhone}）`,
    `收費：${modeText}`,
    depText,
    booking.dispatcherNote ? `台長備註：${booking.dispatcherNote}` : ""
  ]
    .filter(Boolean)
    .join("\n");
}
