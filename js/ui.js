/* ============================================================
   介面核心：路由、首頁、每日行程、美食、預算、待辦、天氣、待確認
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const fmt = n => Math.round(n).toLocaleString("en-US");
const mapUrl = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
const dirUrl = (o, d, wps, mode) => "https://www.google.com/maps/dir/?api=1&origin=" + encodeURIComponent(o) + "&destination=" + encodeURIComponent(d) +
  (wps && wps.length ? "&waypoints=" + encodeURIComponent(wps.join("|")) : "") + "&travelmode=" + (mode || "transit");
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

/* ---------- 簡單圖示 ---------- */
const ICON = {
  spot: '<path d="M12 21s-6-5.6-6-10a6 6 0 1 1 12 0c0 4.4-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
  meal: '<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',
  shop: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  move: '<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 12h14M8 20l1-3M16 20l-1-3"/>',
  hotel: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
  cam: '<rect x="3" y="7" width="18" height="12" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8 7l1.5-2h5L16 7"/>'
};
const svgIcon = (k, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${ICON[k] || ICON.spot}</svg>`;

/* ---------- 照片（只存在這台裝置） ---------- */
const Photos = {
  all: LS.get("tokyo.photos.v1", {}),
  get(k) { return this.all[k]; },
  put(k, v) { this.all[k] = v; if (!LS.set("tokyo.photos.v1", this.all)) toast("儲存空間已滿，照片未保存"); },
  del(k) { delete this.all[k]; LS.set("tokyo.photos.v1", this.all); }
};
function photoSlot(key, kind, label) {
  const src = Photos.get(key);
  return `<div class="ph ${src ? "has" : ""}" data-act="photo" data-key="${esc(key)}" title="${src ? "點擊放大" : "點擊上傳這個地點的照片"}">
    ${src ? `<img src="${src}" alt="${esc(label)}" loading="lazy">` : `<div class="ph-empty">${svgIcon(kind || "spot")}<small>上傳照片</small></div>`}
  </div>`;
}
function resizeImage(file, max = 800, q = 0.72) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onerror = rej;
    fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => {
      const r = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement("canvas");
      c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", q));
    }; im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
function pickFile(cb) {
  const i = document.createElement("input"); i.type = "file"; i.accept = "image/*";
  i.onchange = () => i.files[0] && cb(i.files[0]); i.click();
}

/* ---------- 彈窗 / 提示 ---------- */
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); }
function openModal(title, body, onSubmit, opts = {}) {
  const m = $("#modal");
  m.innerHTML = `<div class="sheet"><div class="sheet-h"><b>${esc(title)}</b><button class="x" data-act="closeModal" aria-label="關閉">×</button></div>
    <form class="sheet-b" autocomplete="off">${body}<div class="row end gap"><button type="button" class="btn ghost" data-act="closeModal">取消</button><button class="btn" type="submit">${opts.ok || "儲存"}</button></div></form></div>`;
  m.classList.add("open");
  m.querySelector("form").onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target); const o = {}; fd.forEach((v, k) => o[k] = v); if (onSubmit(o) !== false) closeModal(); };
  const f = m.querySelector("input,select,textarea"); if (f && !opts.noFocus) setTimeout(() => f.focus(), 50);
}
function closeModal() { const m = $("#modal"); const was = m.classList.contains("open"); m.classList.remove("open"); m.innerHTML = ""; if (was) render(); }
function lightbox(src, key) {
  const m = $("#modal");
  m.innerHTML = `<div class="lb"><img src="${src}" alt=""><div class="row gap center"><button class="btn" data-act="photoReplace" data-key="${esc(key)}">更換</button><button class="btn ghost" data-act="photoDel" data-key="${esc(key)}">刪除</button><button class="btn ghost" data-act="closeModal">關閉</button></div></div>`;
  m.classList.add("open");
}
function editGate() {
  if (Store.canEdit()) return true;
  toast("目前是唯讀模式，請先按右上角 🔒 輸入編輯密碼"); return false;
}

/* ---------- 路由 ---------- */
const ROUTES = [
  ["home", "首頁"], ["day", "每日行程"], ["food", "美食"], ["mall", "逛街"], ["budget", "記帳"], ["pay", "支付優惠"], ["shop", "購物清單"], ["todo", "待辦・行李"], ["weather", "天氣"], ["check", "注意事項"]
];
function route() { const h = (location.hash || "#/home").replace(/^#\/?/, "").split("/"); return { name: h[0] || "home", arg: h[1] }; }
function render() {
  const r = route(); const v = $("#view");
  const fn = { home: vHome, day: vDay, food: vFood, mall: vMall, budget: vBudget, pay: vPay, shop: vShop, todo: vTodo, weather: vWeather, check: vCheck }[r.name] || vHome;
  v.innerHTML = fn(r.arg);
  document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("on", a.dataset.r === r.name));
  const lk = $("#lockbtn"); lk.textContent = Store.canEdit() ? "✏️ 編輯中" : "🔒 唯讀";
  $("#syncbar").innerHTML = syncBar();
  if (fn.after) fn.after(r.arg);
  if (r.name === "weather") loadWeather();
}
function syncBar() {
  if (Store.error) return `<span class="warn">同步錯誤：${esc(Store.error)}</span>`;
  if (!Store.fb) return `<span>${Store.canEdit() ? "尚未啟用即時同步：改動只存在這台裝置" : "唯讀模式"}</span>`;
  return `<span class="${Store.online ? "ok" : "warn"}">${Store.online ? "● 即時同步中" : "○ 離線（顯示最後一次資料）"}</span>`;
}

/* ---------- 首頁 ---------- */
function heroSVG() {
  return `<svg viewBox="0 0 400 190" class="hero-svg" role="img" aria-label="東京天際線插畫">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe7ee"/><stop offset="1" stop-color="#f4eddf"/></linearGradient></defs>
  <rect width="400" height="190" fill="url(#sky)"/>
  <circle cx="318" cy="46" r="20" fill="#f6efd9"/>
  <g fill="#fff" opacity=".8"><ellipse cx="70" cy="36" rx="34" ry="8"/><ellipse cx="96" cy="30" rx="22" ry="7"/><ellipse cx="210" cy="26" rx="28" ry="6"/></g>
  <path d="M60 140 L128 70 Q140 58 152 70 L220 140z" fill="#a9b8c9"/><path d="M118 82 L128 70 Q140 58 152 70 L162 82 Q150 90 140 84 Q128 92 118 82z" fill="#fbf8f1"/>
  <g fill="#c9b8a0"><rect x="20" y="118" width="26" height="40"/><rect x="48" y="102" width="20" height="56"/><rect x="236" y="104" width="24" height="54"/><rect x="262" y="120" width="30" height="38"/><rect x="296" y="96" width="22" height="62"/><rect x="322" y="116" width="30" height="42"/><rect x="356" y="108" width="24" height="50"/></g>
  <g fill="#8a6e58"><path d="M200 38 L192 150 H208z" opacity=".0"/></g>
  <g stroke="#8a6e58" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M180 150 L194 52 L200 28 L206 52 L220 150"/><path d="M186 104 H214 M190 80 H210 M183 128 H217"/><path d="M188 104 L214 128 M212 104 L186 128" opacity=".6"/><path d="M200 28 V16"/></g>
  <rect x="190" y="52" width="20" height="5" fill="#8a6e58"/>
  <g fill="#6f5846"><rect x="0" y="156" width="400" height="34" fill="#f1e8d6"/></g>
  <path d="M0 160 H400" stroke="#d9ccb3" stroke-width="2" stroke-dasharray="10 8"/>
  <g transform="translate(70 150)"><rect x="0" y="-9" width="34" height="11" rx="5" fill="#6b5444"/><rect x="7" y="-15" width="18" height="9" rx="3" fill="#6b5444"/><circle cx="9" cy="3" r="4" fill="#4a3a30"/><circle cx="26" cy="3" r="4" fill="#4a3a30"/></g>
  <g fill="#b7c3a8"><path d="M345 150 l8 -22 l8 22z"/><path d="M12 150 l7 -18 l7 18z"/></g>
</svg>`;
}
function countdownHTML() {
  const t0 = new Date(CFG.startISO).getTime(), now = Date.now(), end = new Date("2026-12-25T23:00:00+08:00").getTime();
  if (now > end) return `<div class="cd-msg">旅程結束，歡迎回家</div>`;
  if (now >= t0) { const day = Math.min(6, Math.floor((new Date(todayISO()) - new Date("2026-12-20")) / 864e5) + 1); return `<div class="cd-msg">旅行中・DAY ${day}</div>`; }
  let s = Math.floor((t0 - now) / 60000); const d = Math.floor(s / 1440), h = Math.floor(s % 1440 / 60), m = s % 60;
  return `<div class="cd"><span class="lb">距離出發</span><div class="cd-box"><b>${d}</b><small>天</small></div><div class="cd-box"><b>${h}</b><small>時</small></div><div class="cd-box"><b>${m}</b><small>分</small></div></div>`;
}
function vHome() {
  return `<section class="hero card">
    ${heroSVG()}
    <div class="hero-t"><h1>TOKYO<br>TRAVEL JOURNAL <em>2026</em></h1><p class="dates">2026.12.20 — 2026.12.25</p><div id="cdwrap">${countdownHTML()}</div></div>
  </section>
  <section class="info-grid">
    <div class="card info"><small>旅行天數</small><b>6 天 5 夜</b></div>
    <div class="card info"><small>住宿</small><b>${esc(TRIP.city)}</b><em>${esc(HOTEL.name)}</em></div>
    <div class="card info"><small>同行</small><b>${TRIP.people.length} 人</b><em>${TRIP.people.join("・")}</em></div>
    <div class="card info"><small>交通</small><b>JR・地鐵・包車</b><em>${esc(TRIP.transport)}</em></div>
  </section>
  <section class="card flight"><h3>航班</h3>
    <div class="fl"><span>去程</span><b>${esc(TRIP.flightsOut)}</b></div>
    <div class="fl"><span>回程</span><b>${esc(TRIP.flightsBack)}</b></div></section>
  <h2 class="sec">六天行程</h2>
  <section class="daygrid">${DAYS.map(d => `<a class="card daycard" href="#/day/${d.no}"><div class="dn">DAY ${d.no}</div><div class="dd">${d.date.slice(5).replace("-", "/")}（${d.dow}）</div><div class="dt">${esc(d.title)}</div><div class="da">${esc(d.area)}</div></a>`).join("")}</section>
  <section class="card hotel"><h3>住宿</h3><b>${esc(HOTEL.name)}</b><p>${esc(HOTEL.addr)}</p><p class="muted">${esc(HOTEL.note)}</p><a class="btn small" target="_blank" rel="noopener" href="${mapUrl(HOTEL.q)}">Google Maps</a></section>
  ${Store.canEdit() ? "" : `<p class="muted center pad">這是唯讀模式，可以放心瀏覽；要修改的人請按右上角輸入編輯密碼。</p>`}`;
}
vHome.after = () => { clearInterval(vHome.t); vHome.t = setInterval(() => { const w = $("#cdwrap"); if (w) w.innerHTML = countdownHTML(); else clearInterval(vHome.t); }, 30000); };

/* ---------- 每日行程 ---------- */
let mapSel = {};
/* 行程可在網站上直接編輯：第一次編輯某一天時，把原始行程複製成「共用資料」(plan)，之後大家看到的是即時同步的版本 */
function dayItems(no) {
  const pre = "d" + no + "_", c = Store.col("plan");
  const own = Object.entries(c).filter(([k]) => k.startsWith(pre)).map(([k, v]) => ({ ...v, id: k.slice(pre.length) }));
  if (own.length) return own.sort((a, b) => (a.o || 0) - (b.o || 0));
  return DAYS[no - 1].items.map((it, i) => ({ ...it, id: "b" + i, o: i }));
}
const hasPlan = no => Object.keys(Store.col("plan")).some(k => k.startsWith("d" + no + "_"));
function ensurePlan(no) { if (hasPlan(no)) return; DAYS[no - 1].items.forEach((it, i) => { const { id, ...v } = { ...it, o: i }; Store.set("plan", "d" + no + "_b" + i, clean(v)); }); }
const clean = o => { const r = {}; Object.entries(o).forEach(([k, v]) => { if (v !== undefined && v !== "") r[k] = v; }); return r; };
/* ---------- 行程時間：解析與順延 ----------
   時間欄可以是「09:40–10:55」「14:15」「約21:30」。改時間或插入新行程時，後面的行程會自動跟著移動。 */
const T_RE = /(\d{1,2}):(\d{2})(?:\s*[–\-~～—－﹣−〜至到]\s*(\d{1,2}):(\d{2}))?/;
const normT = t => String(t || "").replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0)).replace(/[：∶﹕]/g, ":");   // 手機中文鍵盤常打出全形冒號「：」
const padN = n => String(n).padStart(2, "0"), mmT = n => padN(Math.floor(n / 60)) + ":" + padN(n % 60);
function parseT(t) { t = normT(t); const m = T_RE.exec(t); if (!m) return null; return { pre: t.slice(0, m.index), post: t.slice(m.index + m[0].length), s: +m[1] * 60 + +m[2], e: m[3] != null ? +m[3] * 60 + +m[4] : null }; }
const tEnd = p => p.e != null ? p.e : p.s;
function canonT(t) { const p = parseT(t); return p ? p.pre + mmT(p.s) + (p.e != null ? "–" + mmT(p.e) : "") + p.post : t; }   // 統一成 09:00–10:00
function shiftT(t, d) {
  const p = parseT(t); if (!p || !d) return t; const c = x => Math.max(0, Math.min(23 * 60 + 59, x));
  return p.pre + mmT(c(p.s + d)) + (p.e != null ? "–" + mmT(c(p.e + d)) : "") + p.post;
}
function sugT(list, afterId) {            // 新增行程時，預設從上一項結束時間開始、停留 60 分
  const i = afterId ? list.findIndex(x => x.id === afterId) : -1, p = i >= 0 ? parseT(list[i].t) : (list[0] ? parseT(list[0].t) : null);
  const s = p ? (i >= 0 ? tEnd(p) : p.s) : 9 * 60; return mmT(s) + "–" + mmT(Math.min(s + 60, 23 * 60 + 59));
}
function shiftLater(no, items, delta) {   // 把 items 這幾項的時間移動 delta 分鐘，回傳實際移動的項數
  let n = 0; items.forEach(x => { const t2 = shiftT(x.t, delta); if (t2 !== x.t) { const { id, ...v } = x; Store.set("plan", "d" + no + "_" + id, { ...v, t: t2 }); n++; } }); return n;
}
function sortedByTime(list) {            // 依開始時間排序（沒有時間的項目跟著前一項），同時間維持原本順序
  let last = -1; const k = list.map((x, i) => { const p = parseT(x.t); if (p) last = p.s; return { x, i, k: last }; });
  return k.sort((a, b) => a.k - b.k || a.i - b.i).map(z => z.x);
}
function sortDay(no) {                   // 順序不對就重新排；回傳是否有調整
  const cur = dayItems(no), srt = sortedByTime(cur); if (srt.every((x, i) => x.id === cur[i].id)) return false;
  srt.forEach((x, i) => { if (x.o !== i) { const { id, ...v } = x; Store.set("plan", "d" + no + "_" + id, { ...v, o: i }); } }); return true;
}
const dmin = d => (d > 0 ? "+" : "−") + Math.abs(d) + " 分";
function planForm(it = {}, mode = "edit") {
  return `<div class="row gap"><label class="grow">時間<input class="in" name="t" value="${esc(it.t || "")}" placeholder="例：14:15 或 14:15–15:00" required></label><label>類型<select class="in" name="k">${[["spot", "景點"], ["meal", "餐廳"], ["shop", "購物"], ["move", "移動"], ["hotel", "住宿"]].map(x => `<option value="${x[0]}" ${it.k === x[0] ? "selected" : ""}>${x[1]}</option>`).join("")}</select></label></div>
  <label>名稱<input class="in" name="n" value="${esc(it.n || "")}" required></label>
  <div class="row gap"><label class="grow">停留<input class="in" name="st" value="${esc(it.st || "")}" placeholder="例：40分"></label><label class="grow">通勤<input class="in" name="mv" value="${esc(it.mv || "")}" placeholder="例：步行5分"></label></div>
  <label>備註<textarea class="in" name="nt" rows="2">${esc(it.nt || "")}</textarea></label>
  <label>地址<input class="in" name="a" value="${esc(it.a || "")}"></label>
  <label>Google Maps 搜尋字（沒填就用名稱）<input class="in" name="q" value="${esc(it.q || "")}"></label>
  <label class="row gap center"><input type="checkbox" name="flex" value="1" ${it.flex ? "checked" : ""}> 彈性項目（可刪）</label>
  <label class="row gap center"><input type="checkbox" name="follow" value="1" checked> 後面的行程時間自動順延</label>
  <p class="muted small" style="margin:0">${mode === "add" ? "新增的行程如果和後面的行程時間重疊，後面的會自動往後移；中間本來就有空檔的話，不會移動。" : "改了結束時間，後面的行程會跟著移動同樣的分鐘數（延後或提前）。不想動後面的，把這個勾拿掉。"}</p>`;
}
const planVal = (o, base = {}) => clean({ ...base, t: canonT(o.t), n: o.n, k: o.k, st: o.st, mv: o.mv, nt: o.nt, a: o.a, q: o.q || o.n, flex: o.flex ? true : undefined });
function vDay(arg) {
  const no = Math.min(6, Math.max(1, +arg || (todayISO() >= "2026-12-20" && todayISO() <= "2026-12-25" ? +todayISO().slice(8) - 19 : 1)));
  const d = DAYS[no - 1];
  const items = dayItems(no);
  const wps = items.filter(i => ["spot", "meal", "shop"].includes(i.k)).map(i => i.q).slice(0, 9);
  const routeMode = no === 3 ? "driving" : "transit";
  const sel = mapSel[no] != null ? items[mapSel[no]] || items[0] : (items.find(i => ["spot", "meal", "shop"].includes(i.k)) || items[0]);
  const note = (Store.col("notes")[no] || "");
  const rest = restList().filter(r => r.days.includes(no));
  const tabs = DAYS.map(x => `<a class="dtab ${x.no === no ? "on" : ""}" href="#/day/${x.no}"><b>D${x.no}</b><small>${x.date.slice(8)}</small></a>`).join("");
  let prev = null;
  const ed = Store.canEdit();
  const tl = items.map((it, idx) => {
    const key = `d${no}-${it.id}`;
    const from = prev; if (it.k !== "move" || true) prev = it;
    const nav = from ? `<a class="btn small ghost" target="_blank" rel="noopener" href="${dirUrl(from.q, it.q, null, routeMode)}">從上一站導航</a>` : "";
    const rr = it.rid ? restList().find(x => x.id === it.rid) : null;
    const r = it.rid ? `<a class="btn small ghost" href="#/food">餐廳資訊</a>${rr && rr.booked ? bookChip(rr) : ""}` : "";
    return `<li class="tl k-${it.k} ${it.flex ? "flex" : ""}">
      <div class="tl-t">${esc(it.t)}</div><div class="tl-dot"></div>
      <div class="card tl-c">
        <div class="tl-row">${photoSlot(key, it.k === "move" ? "move" : it.k, it.n)}
          <div class="tl-main"><div class="tl-n">${esc(it.n)} ${it.flex ? '<span class="tag">彈性</span>' : ""}${it.flagNew ? '<span class="tag warn">待確認</span>' : ""}</div>
            <div class="chips">${it.st && it.st !== "—" ? `<span class="chip">停留 ${esc(it.st)}</span>` : ""}${it.mv && it.mv !== "—" ? `<span class="chip mv">${svgIcon("move", "s")}${esc(it.mv)}</span>` : ""}</div>
            ${it.nt ? `<p class="nt">${esc(it.nt)}</p>` : ""}${it.a ? `<p class="ad">${esc(it.a)}</p>` : ""}</div></div>
        <div class="row gap wrap"><a class="btn small" target="_blank" rel="noopener" href="${mapUrl(it.q)}">Google Maps</a><button class="btn small ghost" data-act="mapSel" data-d="${no}" data-i="${idx}">地圖預覽</button>${nav}${r}${ed ? `<button class="btn small ghost" data-act="planEdit" data-d="${no}" data-id="${it.id}">✎ 編輯</button><button class="icobtn" data-act="planUp" data-d="${no}" data-id="${it.id}" aria-label="上移">↑</button><button class="icobtn" data-act="planDown" data-d="${no}" data-id="${it.id}" aria-label="下移">↓</button>` : ""}</div>
      </div></li>`;
  }).join("");
  return `<div class="dtabs">${tabs}</div>
  <section class="card dayhead"><div class="dn">DAY ${d.no}</div><h2>${esc(d.title)}</h2><p class="dd">2026.${d.date.slice(5).replace("-", ".")}（${d.dow}）・${esc(d.area)}</p><p>${esc(d.intro)}</p>
    ${!d.flag ? "" : Store.col("meta")["flagok_d" + d.no] === d.flag ? (ed ? `<p><button type="button" class="btn small ghost" data-act="flagShow" data-d="${d.no}">⚠ 顯示已確認的提醒</button></p>` : "") : `<div class="flagbox">⚠ 待你確認：${esc(d.flag)}${ed ? `<div style="margin-top:8px"><button type="button" class="btn small" data-act="flagOk" data-d="${d.no}">✓ 已確認，隱藏</button></div>` : ""}</div>`}
    <div class="row gap wrap"><a class="btn" target="_blank" rel="noopener" href="${dirUrl(HOTEL.q, HOTEL.q, wps, routeMode)}">整天路線（Google Maps）</a><a class="btn ghost" target="_blank" rel="noopener" href="${mapUrl(HOTEL.q)}">住宿位置</a></div></section>
  <section class="card mapcard"><div class="mapt"><b>地圖預覽：</b><span id="mapname">${esc(sel.n)}</span></div>
    <iframe id="mapframe" title="地圖" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent(sel.q)}&output=embed&hl=zh-TW"></iframe>
    <p class="muted small">預覽需要網路；若空白請改按「Google Maps」。</p></section>
  <ol class="timeline">${tl}</ol>
  ${ed ? `<div class="row gap wrap pad0"><button class="btn" data-act="planAdd" data-d="${no}">＋ 新增行程項目</button><button class="btn ghost" data-act="planFix" data-d="${no}">⏱ 整理時間（排序＋排開重疊）</button>${hasPlan(no) ? `<button class="btn ghost small" data-act="planReset" data-d="${no}">還原成原始行程</button>` : ""}</div><p class="muted small">行程修改會即時同步給所有人${Store.fb ? "" : "（尚未啟用 Firebase，目前只存在這台裝置）"}。</p>` : ""}
  ${d.transport ? `<section class="card"><h3>交通</h3><p>${esc(d.transport)}</p></section>` : ""}
  ${d.luggage ? `<section class="card"><h3>日暮里站行李寄放</h3><ul class="bul">${d.luggage.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>` : ""}
  ${d.extras ? `<section class="card"><h3>彈性景點</h3>${d.extras.map(e => `<p><b>${esc(e[0])}</b>　${esc(e[1])}・${esc(e[2])}<br><span class="muted">${esc(e[3])}</span></p>`).join("")}</section>` : ""}
  ${d.backup ? `<section class="card"><h3>備案</h3><p>${esc(d.backup)}</p></section>` : ""}
  ${rest.length ? `<section class="card"><h3>這天的餐廳</h3>${rest.map(r => `<p><b>${esc(r.n)}</b>・${esc(r.dish)} ${bookChip(r)}<br><span class="muted">營業：${esc(r.hours)}</span></p>`).join("")}<a class="btn small ghost" href="#/food">看全部餐廳</a></section>` : ""}
  ${d.notes ? `<section class="card"><h3>注意事項</h3><ul class="bul">${d.notes.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>` : ""}
  <section class="card"><h3>共同備註 <small class="muted">（你和姊姊可編輯，大家即時看到）</small></h3>
    ${Store.canEdit() ? `<textarea id="daynote" data-no="${no}" rows="3" placeholder="例：媽媽想吃甜點、改了集合時間…">${esc(note)}</textarea>` : `<p class="${note ? "" : "muted"}">${note ? esc(note).replace(/\n/g, "<br>") : "（目前沒有備註）"}</p>`}</section>
  <section class="card hotel"><h3>當日住宿</h3><b>${esc(HOTEL.name)}</b><p>${esc(HOTEL.addr)}</p></section>
  <div class="row between pad"><a class="btn ghost ${no === 1 ? "dis" : ""}" href="#/day/${Math.max(1, no - 1)}">← 前一天</a><a class="btn ghost ${no === 6 ? "dis" : ""}" href="#/day/${Math.min(6, no + 1)}">後一天 →</a></div>`;
}


/* ---------- 餐廳（可編輯、可標示訂位；存在共用資料 rest） ---------- */
function restList() {
  const ov = Store.col("rest"), fix = r => {
    const days = Array.isArray(r.days) ? r.days : Object.values(r.days || {});
    return { n: "", area: "", dish: "", hours: "待確認", closed: "待確認", price: "待確認", res: "待確認", acc: "", note: "", q: r.n || "", ...r, days: days.map(Number).filter(x => x > 0) };
  };
  const base = RESTAURANTS.map(r => fix({ ...r, ...(ov[r.id] || {}), custom: false }));
  const extra = Object.entries(ov).filter(([id]) => !RESTAURANTS.some(r => r.id === id)).map(([id, v]) => fix({ id, ...v, custom: true }));
  return [...base, ...extra];
}
function restForm(r = {}) {
  const f = (k, lb, ph = "") => `<label>${lb}<input class="in" name="${k}" value="${esc(r[k] || "")}" placeholder="${ph}"></label>`;
  return f("n", "店名") + f("area", "區域", "例：表參道") + f("days", "出現在哪幾天（DAY 編號，用逗號分開）", "例：4,5") + f("dish", "推薦") + f("hours", "營業時間") + f("closed", "公休日") + f("price", "價格") + f("res", "訂位方式") + f("acc", "位置・交通") + f("q", "Google Maps 搜尋字", "例：Ushigoro 表参道") + `<label>備註<textarea name="note" rows="2">${esc(r.note || "")}</textarea></label>`;
}
const restSave = o => ({ n: (o.n || "").trim(), area: (o.area || "").trim(), days: String(o.days || "").split(/[,，、\s]+/).map(Number).filter(x => x >= 1 && x <= DAYS.length), dish: o.dish || "", hours: o.hours || "", closed: o.closed || "", price: o.price || "", res: o.res || "", acc: o.acc || "", q: (o.q || o.n || "").trim(), note: o.note || "" });
const bookChip = r => r.booked ? `<span class="chip bk">✅ 已訂位${r.btime ? "・" + esc(r.btime) : ""}</span>` : "";

/* ---------- 美食 ---------- */
let foodFilter = "all";
function vFood() {
  const all = restList(), ed = Store.canEdit();
  const areas = ["all", ...new Set(all.map(r => r.area).filter(Boolean))];
  const list = all.filter(r => foodFilter === "all" || r.area === foodFilter || (/^d\d$/.test(foodFilter) && r.days.includes(+foodFilter.slice(1))));
  return `<h2 class="sec">餐廳</h2><p class="muted">只放有查到資料的店；營業時間、價格查不到的一律寫「待確認」，不編造。聖誕年末營業時間常變動，出發前請再確認。你和姊姊解鎖後可以編輯每間餐廳、標示已訂位，也能新增餐廳。</p>
  <div class="row between center wrap gap"><span class="muted small">已訂位 ${all.filter(r => r.booked).length} 間</span>${ed ? '<button class="btn small" data-act="restAdd">＋ 新增餐廳</button>' : ""}</div>
  <div class="pills">${DAYS.map(d => `<button class="pill ${foodFilter === "d" + d.no ? "on" : ""}" data-act="food" data-v="d${d.no}">DAY ${d.no}</button>`).join("")}</div>
  <div class="pills">${areas.map(a => `<button class="pill ${foodFilter === a ? "on" : ""}" data-act="food" data-v="${esc(a)}">${a === "all" ? "全部" : esc(a)}</button>`).join("")}</div>
  <div class="foodgrid">${list.map(r => `<article class="card food ${r.booked ? "booked" : ""}">
    <div class="food-top">${photoSlot("r-" + r.id, "meal", r.n)}<div><h3>${esc(r.n)}</h3><p class="muted">${esc(r.area)}${r.days.length ? "・DAY " + r.days.join("、") : ""}</p><p><b>推薦</b>　${esc(r.dish)}</p></div></div>
    <dl><dt>營業時間</dt><dd class="${/待確認/.test(r.hours) ? "tbc" : ""}">${esc(r.hours)}</dd><dt>公休日</dt><dd class="${/待確認/.test(r.closed) ? "tbc" : ""}">${esc(r.closed)}</dd><dt>價格</dt><dd class="${/待確認/.test(r.price) ? "tbc" : ""}">${esc(r.price)}</dd><dt>訂位方式</dt><dd>${esc(r.res)}</dd><dt>位置・交通</dt><dd>${esc(r.acc)}</dd></dl>
    ${r.booked ? `<p class="bkbox">✅ <b>已訂位</b>${r.btime ? "　" + esc(r.btime) : ""}${r.bnote ? `<br><span class="small">${esc(r.bnote)}</span>` : ""}</p>` : ""}
    ${r.note ? `<p class="nt">${esc(r.note)}</p>` : ""}
    <div class="row gap wrap"><a class="btn small" target="_blank" rel="noopener" href="${mapUrl(r.q || r.n)}">Google Maps</a>${r.days.length ? `<a class="btn small ghost" href="#/day/${r.days[0]}">看行程</a>` : ""}<button type="button" class="btn small ${r.booked ? "okb" : "ghost"}" data-act="restBook" data-id="${esc(r.id)}">${r.booked ? "✅ 已訂位・修改" : "☐ 標示已訂位"}</button><button type="button" class="btn small ghost" data-act="restEdit" data-id="${esc(r.id)}">✎ 編輯</button></div></article>`).join("") || '<p class="muted">沒有符合的餐廳</p>'}</div>
  <p class="flagbox">${esc(FOOD_TODO)}</p>`;
}

/* ---------- 逛街清單（模仿美食頁；可編輯、可標示已逛、可新增店家；存在共用資料 mall） ---------- */
let mallFilter = "all";
function shopList() {
  const ov = Store.col("mall"), fix = r => {
    const days = Array.isArray(r.days) ? r.days : Object.values(r.days || {});
    return { n: "", area: "", kind: "", hl: "", hours: "待確認", closed: "待確認", acc: "", note: "", q: r.n || "", ...r, days: days.map(Number).filter(x => x > 0) };
  };
  const base = SHOPS.map(r => fix({ ...r, ...(ov[r.id] || {}), custom: false }));
  const extra = Object.entries(ov).filter(([id]) => !SHOPS.some(r => r.id === id)).map(([id, v]) => fix({ id, ...v, custom: true }));
  return [...base, ...extra];
}
function shopForm(r = {}) {
  const f = (k, lb, ph = "") => `<label>${lb}<input class="in" name="${k}" value="${esc(r[k] || "")}" placeholder="${ph}"></label>`;
  return f("n", "店名") + f("area", "地區", "例：澀谷") + f("days", "逛的是哪幾天（DAY 編號，用逗號分開）", "例：4,5") + f("kind", "類別", "例：百貨・商場、藥妝、香水・美妝") + f("hl", "特色／必買") + f("hours", "營業時間") + f("closed", "公休日") + f("acc", "位置・交通") + f("q", "Google Maps 搜尋字", "例：渋谷ヒカリエ") + `<label>備註<textarea name="note" rows="2">${esc(r.note || "")}</textarea></label>`;
}
const shopSave = o => ({ n: (o.n || "").trim(), area: (o.area || "").trim(), days: String(o.days || "").split(/[,，、\s]+/).map(Number).filter(x => x >= 1 && x <= DAYS.length), kind: o.kind || "", hl: o.hl || "", hours: o.hours || "", closed: o.closed || "", acc: o.acc || "", q: (o.q || o.n || "").trim(), note: o.note || "" });
function vMall() {
  const all = shopList(), ed = Store.canEdit();
  const areas = ["all", ...new Set(all.map(r => r.area).filter(Boolean))];
  const list = all.filter(r => mallFilter === "all" || r.area === mallFilter || (/^d\d$/.test(mallFilter) && r.days.includes(+mallFilter.slice(1))));
  const groups = [...new Set(list.map(r => r.area))];
  const card = r => `<article class="card food ${r.visited ? "booked" : ""}">
    <div class="food-top">${photoSlot("m-" + r.id, "shop", r.n)}<div><h3>${esc(r.n)}</h3><p class="muted">${esc(r.kind)}${r.days.length ? "・DAY " + r.days.join("、") : ""}</p><p><b>特色</b>　${esc(r.hl)}</p></div></div>
    <dl><dt>營業時間</dt><dd class="${/待確認/.test(r.hours) ? "tbc" : ""}">${esc(r.hours)}</dd><dt>公休日</dt><dd class="${/待確認/.test(r.closed) ? "tbc" : ""}">${esc(r.closed)}</dd><dt>位置・交通</dt><dd>${esc(r.acc)}</dd></dl>
    ${r.visited ? `<p class="bkbox">✅ <b>已逛過</b></p>` : ""}${r.note ? `<p class="nt">${esc(r.note)}</p>` : ""}
    <div class="row gap wrap"><a class="btn small" target="_blank" rel="noopener" href="${mapUrl(r.q || r.n)}">Google Maps</a>${r.days.length ? `<a class="btn small ghost" href="#/day/${r.days[0]}">看行程</a>` : ""}<button type="button" class="btn small ${r.visited ? "okb" : "ghost"}" data-act="mallVisit" data-id="${esc(r.id)}">${r.visited ? "✅ 已逛過" : "☐ 標示已逛"}</button><button type="button" class="btn small ghost" data-act="mallEdit" data-id="${esc(r.id)}">✎ 編輯</button></div></article>`;
  return `<h2 class="sec">逛街清單</h2><p class="muted">${esc(SHOP_NOTE)}你和姊姊解鎖後可以編輯每間店、標示已逛，也能新增店家。</p>
  <div class="row between center wrap gap"><span class="muted small">已逛 ${all.filter(r => r.visited).length}／共 ${all.length} 間</span>${ed ? '<button class="btn small" data-act="mallAdd">＋ 新增店家</button>' : ""}</div>
  <div class="pills">${DAYS.map(d => `<button class="pill ${mallFilter === "d" + d.no ? "on" : ""}" data-act="mallf" data-v="d${d.no}">DAY ${d.no}</button>`).join("")}</div>
  <div class="pills">${areas.map(a => `<button class="pill ${mallFilter === a ? "on" : ""}" data-act="mallf" data-v="${esc(a)}">${a === "all" ? "全部" : esc(a)}</button>`).join("")}</div>
  ${groups.map(g => `<h3 class="sec2">${esc(g)}</h3><div class="foodgrid">${list.filter(r => r.area === g).map(card).join("")}</div>`).join("") || '<p class="muted">沒有符合的店家</p>'}`;
}

/* ---------- 預算 ---------- */
const CATS = ["機票", "住宿", "餐飲", "交通", "包車", "租車", "ETC／高速費", "油錢", "購物", "代墊購物", "景點門票", "其他"];
/* 匯率優先順序：① 手動設定（解鎖後在記帳頁改，所有人共用）② 今日即時匯率 ③ 上次抓到的匯率 ④ 備援 0.21
   合理範圍 0.05～1（1 日圓 = 幾元台幣），超出視為輸入錯誤，不採用。 */
const FX_FALLBACK = 0.21, okRate = r => r > 0.05 && r < 1;
const FX = { live: null, date: "", src: "init" };           // src: init | live | cache | fallback
const rateNow = () => { const m = +(Store.col("meta").rate); return okRate(m) ? m : (FX.live || FX_FALLBACK); };
const rateManual = () => okRate(+(Store.col("meta").rate));
function rateNote() {
  if (rateManual()) return `手動設定 ${rateNow()}（你和姊姊解鎖後設定，所有人共用）`;
  if (FX.src === "live") return `今日即時匯率（${esc(FX.date)} 更新）`;
  if (FX.src === "cache") return `抓不到即時匯率，使用上次抓到的 ${FX.live}（${esc(FX.date)}）`;
  if (FX.src === "init") return "正在抓取今日匯率…";
  return `抓不到即時匯率，使用備援值 ${FX_FALLBACK}`;
}
async function fxLoad() {
  const c = LS.get("tokyo.fx", null);
  if (c && okRate(+c.rate) && !FX.live) { FX.live = +c.rate; FX.date = c.date || ""; FX.src = "cache"; }
  const srcs = [
    ["https://open.er-api.com/v6/latest/JPY", j => j.result === "success" ? [j.rates && j.rates.TWD, String(j.time_last_update_utc || "").slice(5, 16)] : []],
    ["https://api.exchangerate-api.com/v4/latest/JPY", j => [j.rates && j.rates.TWD, j.date || ""]]
  ];
  for (const [u, pick] of srcs) {
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 6000);
      const res = await fetch(u, { signal: ctl.signal, cache: "no-store" }); clearTimeout(tm);
      const [r, d] = pick(await res.json());
      if (okRate(+r)) { FX.live = +r; FX.date = d; FX.src = "live"; LS.set("tokyo.fx", { rate: FX.live, date: d, at: Date.now() }); Store.emit(); return; }
    } catch (e) { }
  }
  if (FX.src === "init") FX.src = "fallback";
  Store.emit();
}
const toTWD = e => e.cur === "JPY" ? e.amt * rateNow() : +e.amt;

/* ---------- 分帳 ----------
   每筆支出的 sp = { 人名: 自訂金額 }；金額 0 代表「均分」。沒有 sp 的舊資料 = 全員均分。
   有填自訂金額的人先扣掉固定金額，剩下的由「沒填金額」的人均分。 */
const spOf = e => (e.sp && Object.keys(e.sp).length) ? e.sp : Object.fromEntries(TRIP.people.map(p => [p, 0]));
function shares(e) {                       // 回傳 { 人: 以該筆幣別計的應分攤金額 }
  const sp = spOf(e), amt = +e.amt || 0, names = Object.keys(sp);
  const fixed = names.reduce((s, p) => s + (+sp[p] || 0), 0), free = names.filter(p => !(+sp[p] > 0));
  const each = free.length ? Math.max(0, amt - fixed) / free.length : 0, out = {};
  names.forEach(p => out[p] = +sp[p] > 0 ? +sp[p] : each);
  return out;
}
function splitCalc(ex, settles) {
  const paid = {}, owed = {}, bal = {};
  TRIP.people.forEach(p => { paid[p] = 0; owed[p] = 0; });
  ex.forEach(e => {
    const k = e.cur === "JPY" ? rateNow() : 1;
    paid[e.payer] = (paid[e.payer] || 0) + (+e.amt || 0) * k;
    Object.entries(shares(e)).forEach(([p, a]) => owed[p] = (owed[p] || 0) + a * k);
  });
  Object.keys({ ...paid, ...owed }).forEach(p => bal[p] = (paid[p] || 0) - (owed[p] || 0));
  settles.forEach(r => { bal[r.from] = (bal[r.from] || 0) + (+r.amt || 0); bal[r.to] = (bal[r.to] || 0) - (+r.amt || 0); });
  const cr = Object.entries(bal).filter(([, v]) => v > 0.5).map(([p, v]) => ({ p, v })).sort((a, b) => b.v - a.v);
  const de = Object.entries(bal).filter(([, v]) => v < -0.5).map(([p, v]) => ({ p, v: -v })).sort((a, b) => b.v - a.v);
  const tr = []; let i = 0, j = 0;
  while (i < de.length && j < cr.length) {
    const m = Math.min(de[i].v, cr[j].v); if (m >= 0.5) tr.push({ from: de[i].p, to: cr[j].p, amt: Math.round(m) });
    de[i].v -= m; cr[j].v -= m; if (de[i].v < 0.5) i++; if (cr[j].v < 0.5) j++;
  }
  return { paid, owed, bal, tr };
}
function readExp(o) {                      // 把表單內容轉成要存的支出；不合法回傳 null
  const sp = {};
  TRIP.people.forEach((p, i) => { if (o["sp" + i]) sp[p] = +o["cu" + i] > 0 ? +o["cu" + i] : 0; });
  const amt = +o.amt || 0, names = Object.keys(sp);
  if (!names.length) { toast("請至少選一位分攤的人"); return null; }
  const fixed = names.reduce((s, p) => s + sp[p], 0), free = names.filter(p => !(sp[p] > 0));
  if (fixed > amt + 0.01) { toast("自訂金額加起來超過總額了"); return null; }
  if (!free.length && Math.abs(fixed - amt) > 0.01) { toast("每個人都填了金額，加總必須等於總額"); return null; }
  return { d: o.d, cat: o.cat, desc: o.desc, amt, cur: o.cur, payer: o.payer, sp };
}
function splitLine(e) {
  const sp = spOf(e), names = Object.keys(sp), all = names.length === TRIP.people.length && names.every(p => !(+sp[p] > 0));
  if (all) return "";
  const sh = shares(e), sym = e.cur === "JPY" ? "¥" : "NT$";
  return `<small class="muted">分攤：${names.map(p => esc(p) + " " + sym + fmt(sh[p])).join("、")}</small>`;
}
let whoView = LS.get("tokyo.who", "all");
const CV = { j: "", t: "", last: "" };
function vBudget() {
  const ex = Object.entries(Store.col("expenses")).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.d || "").localeCompare(a.d || "") || b.id.localeCompare(a.id));
  if (!["all", ...TRIP.people].includes(whoView)) whoView = "all";
  const kx = e => e.cur === "JPY" ? rateNow() : 1;
  const mine = e => whoView === "all" ? toTWD(e) : (shares(e)[whoView] || 0) * kx(e);
  const byCat = {}, byPay = {}; let total = 0;
  ex.forEach(e => { const m = mine(e); byCat[e.cat] = (byCat[e.cat] || 0) + m; total += m; byPay[e.payer] = (byPay[e.payer] || 0) + toTWD(e); });
  const ed = Store.canEdit();
  const settles = Object.entries(Store.col("settles")).map(([id, v]) => ({ id, ...v })).sort((a, b) => (b.t || 0) - (a.t || 0));
  const sc = splitCalc(ex, settles), rt = rateNow();
  if (CV.last === "j" && CV.j !== "") CV.t = String(Math.round(+CV.j * rt * 100) / 100); else if (CV.last === "t" && CV.t !== "") CV.j = String(Math.round(+CV.t / rt));
  const cats = [...CATS, ...Object.keys(byCat).filter(c => !CATS.includes(c))].filter(c => (byCat[c] || 0) > 0.5);
  return `<h2 class="sec">旅行記帳</h2>
  <section class="card"><h3>匯率換算</h3>
    <div class="row gap center wrap small"><span class="muted">日幣匯率 1 JPY =</span><input class="in rate" type="number" step="any" min="0" value="${rt}" data-act="rate" ${ed ? "" : "disabled"}><span>TWD</span></div>
    <p class="muted small" style="margin:4px 0 8px">匯率來源：${rateNote()}　<a href="#" data-act="fxRefresh">↻ 重新抓取</a>${rateManual() && ed ? '　<a href="#" data-act="rateReset">改用今日即時匯率</a>' : ""}</p>
    <div class="row gap center"><label class="grow">日圓 JPY<input class="in" id="cvj" type="number" inputmode="decimal" step="any" min="0" placeholder="0" data-cv="j" value="${esc(CV.j)}"></label><span class="cvmid">⇄</span><label class="grow">台幣 TWD<input class="in" id="cvt" type="number" inputmode="decimal" step="any" min="0" placeholder="0" data-cv="t" value="${esc(CV.t)}"></label></div>
    <p class="muted small">日圓 × 匯率 ＝ 台幣；台幣 ÷ 匯率 ＝ 日圓。下方所有金額都用同一個匯率換算。</p></section>
  <section class="card"><div class="row between center wrap gap"><h3>各類別花費</h3></div><div class="pills" style="margin:4px 0 8px">${["all", ...TRIP.people].map(p => `<button type="button" class="pill ${whoView === p ? "on" : ""}" data-act="whoPick" data-v="${esc(p)}">${p === "all" ? "全部" : esc(p)}</button>`).join("")}</div>
    <div class="row between center gap sum" style="border:0;margin:6px 0 0;padding:0"><span class="muted small">${whoView === "all" ? "三個人合計" : esc(whoView) + " 自己花的（應分攤的部分）"}</span><div class="right"><div class="big">NT$ ${fmt(total)}</div><small class="muted">≈ ¥${fmt(total / rt)}</small></div></div>
    ${cats.map(c => { const a = byCat[c], pc = total ? a / total * 100 : 0; return `<div class="bcat"><div class="row between"><b>${esc(c)}</b><span>NT$ ${fmt(a)}　<small class="muted">≈ ¥${fmt(a / rt)}・${Math.round(pc)}%</small></span></div><div class="bar"><i style="width:${pc}%"></i></div></div>`; }).join("") || '<p class="muted center pad">還沒有這個人的花費，按下方「新增支出」開始記帳</p>'}
    <p class="muted small">上方切換只影響這張卡片；下面「誰付了多少」和「分帳結算」永遠顯示所有人，大家看到的一樣。</p></section>
    <section class="card"><h3>誰付了多少（先付的金額）</h3><div class="payers">${TRIP.people.map(p => `<div><small class="muted">${p}</small><b>NT$ ${fmt(byPay[p] || 0)}</b></div>`).join("")}</div></section>
  <section class="card"><h3>分帳結算</h3>
    <div class="splt">${TRIP.people.map(p => { const b = sc.bal[p] || 0; return `<div class="splr"><b>${esc(p)}</b><span class="small muted">已付 ${fmt(sc.paid[p] || 0)}・應分攤 ${fmt(sc.owed[p] || 0)}</span><span class="${b > 0.5 ? "ok" : b < -0.5 ? "neg" : "muted"}">${b > 0.5 ? "應收 NT$ " + fmt(b) : b < -0.5 ? "應付 NT$ " + fmt(-b) : "已結清"}</span></div>`; }).join("")}</div>
    <h4 class="cat">最少轉帳次數的還款方式</h4>
    ${sc.tr.map(t => `<div class="rec"><div><b>${esc(t.from)} → ${esc(t.to)}</b><br><small class="muted">NT$ ${fmt(t.amt)}　≈ ¥${fmt(t.amt / rt)}</small></div><button type="button" class="btn small" data-act="settle" data-from="${esc(t.from)}" data-to="${esc(t.to)}" data-amt="${t.amt}">記錄已還</button></div>`).join("") || '<p class="ok center pad0">🎉 目前沒有需要還的款</p>'}
    ${settles.length ? `<h4 class="cat">還款紀錄</h4>${settles.map(r => `<div class="rec"><div><small>${esc(r.d || "")}　${esc(r.from)} 還給 ${esc(r.to)}</small></div><b>NT$ ${fmt(r.amt)}</b><button type="button" class="icobtn" data-act="delSettle" data-id="${r.id}" aria-label="刪除">🗑</button></div>`).join("")}` : ""}
    <p class="small muted">金額一律換算成台幣，日圓支出以上方匯率計算。已記錄的還款會自動從結算中扣掉。</p></section>
  <div class="row between center"><h3>支出明細（${ex.length} 筆）</h3><button class="btn" data-act="addExp">＋ 新增支出</button></div>
  <section class="list">${ex.map(e => `<div class="card exp"><div class="exp-l"><b>${esc(e.desc || e.cat)}</b><small class="muted">${esc(e.d || "")}・${esc(e.cat)}・${esc(e.payer)}付</small>${splitLine(e)}</div>
    <div class="exp-r"><b>${e.cur === "JPY" ? "¥" + fmt(e.amt) : "NT$ " + fmt(e.amt)}</b>${e.cur === "JPY" ? `<small class="muted">≈ NT$ ${fmt(toTWD(e))}</small>` : ""}</div>
    <div class="exp-a"><button class="icobtn" data-act="editExp" data-id="${e.id}" aria-label="編輯">✎</button><button class="icobtn" data-act="delExp" data-id="${e.id}" aria-label="刪除">🗑</button></div></div>`).join("") || '<p class="muted center pad">還沒有支出，按「新增支出」開始記帳</p>'}</section>`;
}
function expForm(e = {}) {
  return `<label>日期<input class="in" type="date" name="d" value="${e.d || todayISO()}" required></label>
  <label>類別<select class="in" name="cat">${CATS.map(c => `<option ${e.cat === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
  <label>項目說明<input class="in" name="desc" value="${esc(e.desc || "")}" placeholder="例：Skyliner 來回"></label>
  <div class="row gap"><label class="grow">金額<input class="in" type="number" name="amt" step="any" min="0" value="${e.amt ?? ""}" required></label>
  <label>幣別<select class="in" name="cur"><option value="JPY" ${e.cur !== "TWD" ? "selected" : ""}>日圓 JPY</option><option value="TWD" ${e.cur === "TWD" ? "selected" : ""}>台幣 TWD</option></select></label></div>
  <label>誰先付錢（代墊）<select class="in" name="payer">${TRIP.people.map(p => `<option ${e.payer === p ? "selected" : ""}>${p}</option>`).join("")}</select></label>
  <h4 class="cat">誰要分攤？（勾選；金額空白 = 均分，也可填這個人要付的固定金額）</h4>
  ${TRIP.people.map((p, i) => { const sp = spOf(e), on = p in sp; return `<div class="spf"><label class="spn"><input type="checkbox" name="sp${i}" ${on ? "checked" : ""}> ${esc(p)}</label><input class="in sm" type="number" step="any" min="0" name="cu${i}" placeholder="均分" value="${on && +sp[p] > 0 ? sp[p] : ""}"></div>`; }).join("")}`;
}

/* ---------- 待辦・行李 ---------- */
let todoTab = "todo";
function vTodo() {
  const ed = Store.canEdit(), dis = ed ? "" : "disabled";
  const todos = todosList(), pack = packingList();
  const list = todoTab === "todo" ? todos : pack; const done = list.filter(x => x.done).length;
  let body;
  if (todoTab === "todo") body = todos.map(t => item(t)).join("");
  else { const cats = [...new Set(pack.map(p => p.cat))]; body = cats.map(c => `<h4 class="cat">${esc(c)}</h4>` + pack.filter(p => p.cat === c).map(t => item(t)).join("")).join(""); }
  function item(t) { return `<label class="chk ${t.done ? "done" : ""}"><input type="checkbox" data-act="tick" data-id="${t.id}" ${t.done ? "checked" : ""} ${dis}><span>${esc(t.text)}</span>${ed ? `<button type="button" class="icobtn" data-act="delTodo" data-id="${t.id}" aria-label="刪除">×</button>` : ""}</label>`; }
  return `<h2 class="sec">待辦・行李</h2>
  <div class="pills"><button class="pill ${todoTab === "todo" ? "on" : ""}" data-act="todoTab" data-v="todo">出發前待辦</button><button class="pill ${todoTab === "pack" ? "on" : ""}" data-act="todoTab" data-v="pack">行李清單</button></div>
  <section class="card"><div class="row between"><b>${done} / ${list.length} 完成</b><span class="muted small">${ed ? (todoTab === "pack" ? "只存在這台裝置，不同步" : "即時同步給你和姊姊") : "唯讀模式"}</span></div><div class="bar"><i style="width:${list.length ? done / list.length * 100 : 0}%"></i></div></section>
  <section class="card">${body}</section>
  ${ed ? `<form class="card row gap" data-act="addTodo">${todoTab === "pack" ? `<select class="in sm" name="cat" aria-label="分類" style="max-width:140px">${[...new Set([...pack.map(p => p.cat), "其他"])].map(c => `<option value="${esc(c)}" ${c === "其他" ? "selected" : ""}>${esc(c)}</option>`).join("")}<option value="__new">＋ 新增分類…</option></select>` : ""}<input class="in grow" name="text" placeholder="新增項目…" required><button class="btn">新增</button></form>` : ""}`;
}

/* ---------- 天氣（Open-Meteo 即時預報，不編造） ---------- */
const WMO = { 0: "晴", 1: "大致晴朗", 2: "多雲時晴", 3: "陰", 45: "霧", 48: "霧淞", 51: "毛毛雨", 53: "毛毛雨", 55: "毛毛雨", 61: "小雨", 63: "雨", 65: "大雨", 66: "凍雨", 67: "凍雨", 71: "小雪", 73: "雪", 75: "大雪", 77: "冰粒", 80: "陣雨", 81: "陣雨", 82: "強陣雨", 85: "陣雪", 86: "強陣雪", 95: "雷雨", 96: "雷雨夾冰雹", 99: "雷雨夾冰雹" };
function vWeather() {
  return `<h2 class="sec">天氣</h2><p class="muted">資料來自 Open-Meteo（免費、免註冊），開啟頁面時即時抓取。出發前 16 天內才有預報；沒有資料時只會顯示連結，不會編造。</p>
  <div id="wx">${WEATHER_PLACES.map(p => `<section class="card" id="wx-${WEATHER_PLACES.indexOf(p)}"><h3>${p.n}</h3><p class="muted">讀取中…</p></section>`).join("")}</div>
  <section class="card"><h3>天氣警報・官方預報</h3><p class="muted">警報、注意報（含大雪、強風）請看日本氣象廳，網站不自行判斷。</p><div class="row gap wrap">${WEATHER_LINKS.map(l => `<a class="btn small ghost" target="_blank" rel="noopener" href="${l[1]}">${l[0]}</a>`).join("")}</div></section>`;
}
async function loadWeather() {
  for (let i = 0; i < WEATHER_PLACES.length; i++) {
    const p = WEATHER_PLACES[i], el = $("#wx-" + i); if (!el) continue;
    const ck = "tokyo.wx." + i;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&timezone=Asia%2FTokyo&forecast_days=16&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,snowfall_sum,wind_speed_10m_max&wind_speed_unit=ms`;
      const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json(); LS.set(ck, { t: Date.now(), j }); el.innerHTML = wxCard(p, j, false);
    } catch (e) {
      const c = LS.get(ck, null);
      el.innerHTML = c ? wxCard(p, c.j, new Date(c.t).toLocaleString("zh-TW")) : `<h3>${p.n}</h3><p class="muted">目前無法取得即時資料（可能沒有網路）。</p><a class="btn small ghost" target="_blank" rel="noopener" href="${p.link}">改看 tenki.jp</a>`;
    }
  }
}
function wxCard(p, j, cached) {
  const c = j.current, d = j.daily; const rows = [];
  d.time.forEach((t, i) => { if (t >= "2026-12-20" && t <= "2026-12-25") rows.push(`<tr><td>${t.slice(5).replace("-", "/")}</td><td>${WMO[d.weather_code[i]] || "—"}</td><td>${Math.round(d.temperature_2m_min[i])}–${Math.round(d.temperature_2m_max[i])}°C</td><td>${d.precipitation_probability_max[i] ?? "—"}%</td><td>${d.snowfall_sum[i] != null ? d.snowfall_sum[i] + " cm" : "—"}</td><td>${Math.round(d.wind_speed_10m_max[i])} m/s</td></tr>`); });
  return `<h3>${p.n}</h3>${c ? `<p>現在：${WMO[c.weather_code] || "—"}　${Math.round(c.temperature_2m)}°C　風速 ${Math.round(c.wind_speed_10m)} m/s</p>` : ""}
  ${rows.length ? `<div class="tblw"><table class="tbl"><tr><th>日期</th><th>天氣</th><th>氣溫</th><th>降雨機率</th><th>降雪量</th><th>最大風速</th></tr>${rows.join("")}</table></div><p class="muted small">降雪機率：Open-Meteo 只提供降雪量與降雨機率，沒有單獨的「降雪機率」，以降雪量為準。</p>` : `<p class="muted">12/20–12/25 的預報尚未開放（只提供未來約 16 天）。開放後這裡會自動出現。</p>`}
  ${cached ? `<p class="warn small">離線，顯示 ${cached} 的舊資料</p>` : ""}<a class="btn small ghost" target="_blank" rel="noopener" href="${p.link}">tenki.jp 詳細預報</a>`;
}

/* ---------- 待確認 / 實用資訊 ---------- */
const CK_N = { "高": 1, "中": 2, "低": 3 };
function ckList() {
  const st = Store.col("checks");
  const base = CONFLICTS.map((c, i) => ({ ...c, ...(st[c.id] || {}), custom: false, o: i }));
  const extra = Object.entries(st).filter(([id]) => !CONFLICTS.some(c => c.id === id)).map(([id, v], i) => ({ id, s: "中", t: "", d: "", ...v, custom: true, o: 100 + (v.at || i) }));
  return [...base, ...extra].sort((a, b) => (!!a.done - !!b.done) || (CK_N[a.s] - CK_N[b.s]) || (a.o - b.o));
}
function ckForm(c = {}) {
  return `<label>風險程度<select class="in" name="s">${["高", "中", "低"].map(x => `<option ${c.s === x || (!c.s && x === "中") ? "selected" : ""}>${x}</option>`).join("")}</select></label>
  <label>標題<input class="in" name="t" value="${esc(c.t || "")}" required></label>
  <label>說明<textarea name="d" rows="3">${esc(c.d || "")}</textarea></label>`;
}
function vCheck() {
  const list = ckList(), ed = Store.canEdit(), left = list.filter(c => !c.done).length;
  return `<h2 style="font-size:20px;margin:26px 0 10px;letter-spacing:.06em">注意事項</h2><p class="muted">整理行程時發現的矛盾、不確定處和需要留意的事。左邊圓圈是「風險程度」（高／中／低），高風險排在最上面。處理好就打勾，也可以自己新增。網站沒有擅自更改任何已確定的行程，請你決定。</p>
  <div class="row between center wrap gap"><span class="muted small">還有 ${left} 項未處理／共 ${list.length} 項</span><button class="btn small" data-act="ckAdd">＋ 新增事項</button></div>
  ${list.map(c => `<section class="card cf ${c.done ? "done" : ""}"><input type="checkbox" data-act="ckTick" data-id="${esc(c.id)}" ${c.done ? "checked" : ""} aria-label="已處理"><span class="sev s${CK_N[c.s] || 2}">${esc(c.s)}</span><div class="grow"><b>${esc(c.t)}</b><p>${esc(c.d).replace(/\n/g, "<br>")}</p>${c.done ? '<small class="ok">✓ 已處理</small>' : ""}</div><div class="exp-a"><button type="button" class="icobtn" data-act="ckEdit" data-id="${esc(c.id)}" aria-label="編輯">✎</button>${c.custom ? `<button type="button" class="icobtn" data-act="ckDel" data-id="${esc(c.id)}" aria-label="刪除">🗑</button>` : ""}</div></section>`).join("")}
  <h2 class="sec">日本退稅（刷護照）</h2>
  <section class="card"><p>${esc(TAXFREE.intro)}</p><ol class="bul">${TAXFREE.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
  <h4 class="cat">四大退稅平台</h4>${TAXFREE.platforms.map(p => `<p><b>${p[0]}</b>：${esc(p[1])}</p>`).join("")}<p class="flagbox">${esc(TAXFREE.warn)}</p></section>
  <h2 class="sec">從日本帶猛健樂回台灣</h2>
  <section class="card"><p>${esc(MOUNJARO.intro)}</p>${MOUNJARO.groups.map(g => `<h4 class="cat">${esc(g[0])}</h4><ul class="bul">${g[1].map(x => `<li>${esc(x)}</li>`).join("")}</ul>`).join("")}<p class="flagbox">${esc(MOUNJARO.warn)}</p></section>
  <h2 class="sec">日本旅行實用 App</h2><section class="card">${APPS.map(a => `<p><b>${esc(a[0])}</b>　<span class="muted">${esc(a[1])}</span></p>`).join("")}</section>
  <h2 class="sec">日本網路SIM卡指南</h2>
  <section class="card"><p>${esc(SIMGUIDE.intro)}</p><ol class="bul">${SIMGUIDE.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol><p><b>${esc(SIMGUIDE.result)}</b></p><p class="flagbox">${esc(SIMGUIDE.warn)}</p></section>`;
}


function planMove(no, id, dir) {
  if (!editGate()) return; ensurePlan(no); const l = dayItems(no), i = l.findIndex(x => x.id === id), j = i + dir; if (j < 0 || j >= l.length) return;
  const a = l[i], b = l[j]; const strip = ({ id, ...v }) => v;
  let ta = a.t, tb = b.t;
  const up = dir < 0 ? b : a, dn = dir < 0 ? a : b, pu = parseT(up.t), pd = parseT(dn.t);   // 交換前在上面／下面的項目
  if (pu && pd) {                       // 交換位置，時間也重排：原本在下面的移到上面，從上面那項的開始時間算起，兩項原本的空檔保留
    const du = tEnd(pu) - pu.s, dd = tEnd(pd) - pd.s, gap = Math.max(0, pd.s - tEnd(pu));
    const mk = (p, s0, dur) => p.pre + mmT(s0) + (p.e != null ? "–" + mmT(s0 + dur) : "") + p.post;
    const tDn = mk(pd, pu.s, dd), tUp = mk(pu, pu.s + dd + gap, du);
    if (dir < 0) { ta = tDn; tb = tUp; } else { ta = tUp; tb = tDn; }
  }
  Store.set("plan", "d" + no + "_" + a.id, { ...strip(a), o: b.o, t: ta }); Store.set("plan", "d" + no + "_" + b.id, { ...strip(b), o: a.o, t: tb });
}
/* ---------- 事件 ---------- */
const A = {
  closeModal: closeModal,
  planEdit(el) {
    if (!editGate()) return; const no = +el.dataset.d, it = dayItems(no).find(x => x.id === el.dataset.id); if (!it) return;
    openModal("編輯行程項目", planForm(it, "edit"), o => {
      ensurePlan(no); const id = it.id, cur = dayItems(no);
      const po = parseT(it.t), pn = parseT(o.t), later = cur.filter(x => x.o > it.o);
      let delta = o.follow && po && pn ? tEnd(pn) - tEnd(po) : 0;
      if (o.follow && pn) {                       // 改完之後如果還是和下一項重疊，再往後推
        const fs = later.map(x => parseT(x.t)).find(Boolean);
        if (fs && fs.s + delta < tEnd(pn)) delta = tEnd(pn) - fs.s;
      }
      Store.set("plan", "d" + no + "_" + id, planVal(o, { o: it.o }));
      const n = delta ? shiftLater(no, later, delta) : 0, re = sortDay(no);
      toast((n ? "已更新，後面 " + n + " 項行程時間 " + dmin(delta) : "已更新") + (re ? "，並依時間重新排序" : ""));
    });
    const f = $("#modal form"), b = document.createElement("button"); b.type = "button"; b.className = "btn ghost danger"; b.textContent = "刪除此項目";
    b.onclick = () => { if (confirm("刪除「" + it.n + "」？")) { ensurePlan(no); Store.del("plan", "d" + no + "_" + it.id); closeModal(); } };
    f.insertBefore(b, f.lastElementChild);
  },
  planAdd(el) {
    if (!editGate()) return; const no = +el.dataset.d, list = dayItems(no), lastId = list.length ? list[list.length - 1].id : "";
    openModal("新增行程項目", `<label>插在哪一項之後<select class="in" name="after" data-act="addAfter" data-d="${no}"><option value="">放在最前面</option>${list.map((x, i) => `<option value="${x.id}" ${i === list.length - 1 ? "selected" : ""}>${esc(x.t)} ${esc(x.n)}</option>`).join("")}</select></label>` + planForm({ t: sugT(list, lastId) }, "add"), o => {
      ensurePlan(no); const cur = dayItems(no); const ai = o.after ? cur.findIndex(x => x.id === o.after) : -1;
      const prev = ai >= 0 ? cur[ai].o : (cur[0] ? cur[0].o - 1 : 0), next = ai + 1 < cur.length ? cur[ai + 1].o : prev + 2;
      Store.set("plan", "d" + no + "_n" + uid(), planVal(o, { o: ai + 1 < cur.length || ai < 0 ? (prev + next) / 2 : prev + 1 }));
      let n = 0, delta = 0; const pn = parseT(o.t);
      if (o.follow && pn) {
        const later = cur.slice(ai + 1), first = later.map(x => parseT(x.t)).find(Boolean);
        if (first) { delta = tEnd(pn) - first.s; if (delta > 0) n = shiftLater(no, later, delta); }
      }
      const re = sortDay(no);
      toast((n ? "已新增，後面 " + n + " 項行程時間 " + dmin(delta) : "已新增") + (re ? "，並依時間重新排序" : ""));
    });
  },
  planFix(el) {
    if (!editGate()) return; const no = +el.dataset.d; ensurePlan(no);
    const re = sortDay(no), list = dayItems(no).map(x => ({ ...x })); let end = null;
    for (let i = 0; i < list.length; i++) {
      let p = parseT(list[i].t); if (!p) continue;
      if (end != null && p.s < end) { const d = end - p.s; for (let j = i; j < list.length; j++) { const t2 = shiftT(list[j].t, d); if (t2 !== list[j].t) { list[j].t = t2; list[j].__c = 1; } } p = parseT(list[i].t); }
      end = tEnd(p);
    }
    const ch = list.filter(x => x.__c); ch.forEach(x => { const { id, __c, ...v } = x; Store.set("plan", "d" + no + "_" + id, v); });
    toast(re || ch.length ? "已整理：" + (re ? "依時間重新排序" : "") + (re && ch.length ? "、" : "") + (ch.length ? "排開重疊（調整 " + ch.length + " 項）" : "") : "時間順序和重疊都沒有問題");
  },
  planUp(el) { planMove(+el.dataset.d, el.dataset.id, -1); },
  planDown(el) { planMove(+el.dataset.d, el.dataset.id, 1); },
  planReset(el) { if (!editGate()) return; const no = +el.dataset.d; if (confirm("把第 " + no + " 天還原成原始行程？你們的修改會消失。")) Object.keys(Store.col("plan")).filter(k => k.startsWith("d" + no + "_")).forEach(k => Store.del("plan", k)); },
  photo(el) { const k = el.dataset.key, s = Photos.get(k); if (s) lightbox(s, k); else pickFile(async f => { Photos.put(k, await resizeImage(f)); render(); }); },
  photoReplace(el) { const k = el.dataset.key; pickFile(async f => { Photos.put(k, await resizeImage(f)); closeModal(); render(); }); },
  photoDel(el) { Photos.del(el.dataset.key); closeModal(); render(); },
  mapSel(el) { mapSel[el.dataset.d] = +el.dataset.i; const it = dayItems(+el.dataset.d)[+el.dataset.i]; $("#mapframe").src = "https://www.google.com/maps?q=" + encodeURIComponent(it.q) + "&output=embed&hl=zh-TW"; $("#mapname").textContent = it.n; $(".mapcard").scrollIntoView({ behavior: "smooth", block: "center" }); },
  food(el) { foodFilter = foodFilter === el.dataset.v ? "all" : el.dataset.v; render(); },
  todoTab(el) { todoTab = el.dataset.v; render(); },
  addExp() { if (!editGate()) return; openModal("新增支出", expForm(), o => { const v = readExp(o); if (!v) return false; Store.set("expenses", uid(), v); toast("已新增"); }); },
  editExp(el) { if (!editGate()) return; const id = el.dataset.id, e = Store.col("expenses")[id]; openModal("編輯支出", expForm(e), o => { const v = readExp(o); if (!v) return false; Store.set("expenses", id, v); }); },
  settle(el) { if (!editGate()) return; const f = el.dataset.from, t = el.dataset.to, a = +el.dataset.amt; if (confirm(f + " 已經還給 " + t + " NT$ " + fmt(a) + " 了嗎？")) { Store.set("settles", uid(), { d: todayISO(), t: Date.now(), from: f, to: t, amt: a }); toast("已記錄還款"); } },
  delSettle(el) { if (!editGate()) return; if (confirm("刪除這筆還款紀錄？")) Store.del("settles", el.dataset.id); },
  fxRefresh() { if (!FX.live) FX.src = "init"; toast("正在抓取今日匯率…"); fxLoad(); },
  flagOk(el) { if (!editGate()) return; const d = DAYS[el.dataset.d - 1]; Store.set("meta", "flagok_d" + d.no, d.flag); render(); },
  flagShow(el) { if (!editGate()) return; Store.del("meta", "flagok_d" + el.dataset.d); render(); },
  rateReset() { if (!editGate()) return; Store.del("meta", "rate"); toast("已改用今日即時匯率"); },
  mallf(el) { mallFilter = mallFilter === el.dataset.v ? "all" : el.dataset.v; render(); },
  mallVisit(el) { if (!editGate()) return; const id = el.dataset.id, r = shopList().find(x => x.id === id); if (!r) return; const cur = Store.col("mall")[id] || {}; Store.set("mall", id, { ...cur, visited: !r.visited }); },
  mallAdd() {
    if (!editGate()) return;
    openModal("新增店家", shopForm({ hours: "待確認", closed: "待確認" }), o => { const v = shopSave(o); if (!v.n) { toast("請填店名"); return false; } Store.set("mall", "c" + uid(), v); toast("已新增"); });
  },
  mallEdit(el) {
    if (!editGate()) return; const id = el.dataset.id, r = shopList().find(x => x.id === id); if (!r) return;
    openModal("編輯店家", shopForm({ ...r, days: r.days.join(",") }), o => {
      const v = shopSave(o); if (!v.n) { toast("請填店名"); return false; }
      const cur = Store.col("mall")[id] || {}; Store.set("mall", id, { ...cur, ...v }); toast("已更新");
    });
    const f = $("#modal form"), last = f.lastElementChild, mk = (txt, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost danger"; b.textContent = txt; b.onclick = fn; f.insertBefore(b, last); };
    if (r.custom) mk("刪除這間店", () => { if (confirm("刪除「" + r.n + "」？")) { Store.del("mall", id); closeModal(); } });
    else if (Store.col("mall")[id]) mk("還原成預設內容", () => { if (confirm("把「" + r.n + "」的內容還原成預設？（已逛標示會保留）")) { const c = Store.col("mall")[id]; c.visited ? Store.set("mall", id, { visited: true }) : Store.del("mall", id); closeModal(); } });
  },
  whoPick(el) { whoView = el.dataset.v; LS.set("tokyo.who", whoView); render(); },
  restEdit(el) {
    if (!editGate()) return; const id = el.dataset.id, r = restList().find(x => x.id === id); if (!r) return;
    openModal("編輯餐廳", restForm({ ...r, days: r.days.join(",") }), o => {
      const v = restSave(o); if (!v.n) { toast("請填店名"); return false; }
      const cur = Store.col("rest")[id] || {}; Store.set("rest", id, { ...cur, ...v }); toast("已更新");
    });
    const f = $("#modal form"), last = f.lastElementChild;
    if (r.custom) { const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost danger"; b.textContent = "刪除這間餐廳"; b.onclick = () => { if (confirm("刪除「" + r.n + "」？")) { Store.del("rest", id); closeModal(); } }; f.insertBefore(b, last); }
    else if (Store.col("rest")[id]) { const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost danger"; b.textContent = "還原成預設內容"; b.onclick = () => { if (confirm("把「" + r.n + "」的內容還原成預設？（訂位標示會保留）")) { const c = Store.col("rest")[id], keep = {}; ["booked", "btime", "bnote"].forEach(k => { if (c[k] != null) keep[k] = c[k]; }); Object.keys(keep).length ? Store.set("rest", id, keep) : Store.del("rest", id); closeModal(); } }; f.insertBefore(b, last); }
  },
  restAdd() {
    if (!editGate()) return;
    openModal("新增餐廳", restForm({ hours: "待確認", closed: "待確認", price: "待確認", res: "待確認" }), o => {
      const v = restSave(o); if (!v.n) { toast("請填店名"); return false; }
      Store.set("rest", "c" + uid(), v); toast("已新增");
    });
  },
  restBook(el) {
    if (!editGate()) return; const id = el.dataset.id, r = restList().find(x => x.id === id); if (!r) return;
    openModal("訂位資訊：" + r.n, `<label>訂位日期與時間<input class="in" name="btime" value="${esc(r.btime || "")}" placeholder="例：12/24 13:30" required></label>
      <label>備註<textarea name="bnote" rows="3" placeholder="例：用妹妹名字訂、4 位、確認信已收到">${esc(r.bnote || "")}</textarea></label>`, o => {
      const cur = Store.col("rest")[id] || {}; Store.set("rest", id, { ...cur, booked: true, btime: (o.btime || "").trim(), bnote: o.bnote || "" }); toast("已標示為已訂位");
    }, { ok: "儲存為已訂位" });
    if (r.booked) {
      const f = $("#modal form"), b = document.createElement("button"); b.type = "button"; b.className = "btn ghost danger"; b.textContent = "取消已訂位標示";
      b.onclick = () => { const cur = Store.col("rest")[id] || {}; Store.set("rest", id, { ...cur, booked: false, btime: "", bnote: "" }); closeModal(); };
      f.insertBefore(b, f.lastElementChild);
    }
  },
  ckAdd() { if (!editGate()) return; openModal("新增注意事項", ckForm(), o => { Store.set("checks", "u" + uid(), { s: o.s, t: (o.t || "").trim(), d: o.d || "", done: false, at: Date.now() }); toast("已新增"); }); },
  ckEdit(el) {
    if (!editGate()) return; const id = el.dataset.id, c = ckList().find(x => x.id === id); if (!c) return;
    openModal("編輯注意事項", ckForm(c), o => { const cur = Store.col("checks")[id] || {}; Store.set("checks", id, { ...cur, s: o.s, t: (o.t || "").trim(), d: o.d || "" }); toast("已更新"); });
  },
  ckDel(el) { if (!editGate()) return; if (confirm("刪除這個事項？")) Store.del("checks", el.dataset.id); },
  delExp(el) { if (!editGate()) return; if (confirm("刪除這筆支出？")) Store.del("expenses", el.dataset.id); },
  delTodo(el) { if (!editGate()) return; (todoTab === "todo" ? Store.del("todos", el.dataset.id) : Store.del("packing", el.dataset.id)); }
};
document.addEventListener("click", e => {
  const t = e.target.closest("[data-act]"); if (!t || t.tagName === "FORM" || t.tagName === "INPUT" && t.type !== "button") return;
  if (t.tagName === "LABEL") return;
  const f = A[t.dataset.act] || (window.AX && window.AX[t.dataset.act]); if (f) { e.preventDefault(); f(t, e); }
});
document.addEventListener("change", e => {
  const t = e.target, a = t.dataset && t.dataset.act; if (!a) return;
  if (a === "tick") { if (!editGate()) { t.checked = !t.checked; return; } const col = todoTab === "todo" ? "todos" : "packing"; const cur = (todoTab === "todo" ? todosList() : packingList()).find(x => x.id === t.dataset.id); const { id, ...v } = cur; v.done = t.checked; Store.set(col, t.dataset.id, v); }
  else if (a === "rate") { if (!editGate()) { render(); return; } const v = +t.value; if (okRate(v)) Store.set("meta", "rate", v); else { toast("匯率請輸入 0.05～1 之間的數字，例如 0.21"); render(); } }
  else if (a === "budget") { if (editGate()) Store.set("budgets", t.dataset.c, +t.value || 0); }
  else if (window.AX && window.AX[a + "Change"]) window.AX[a + "Change"](t, e);
});
document.addEventListener("focusout", e => { if (e.target.id === "daynote") { if (Store.canEdit()) Store.set("notes", e.target.dataset.no, e.target.value); } });
document.addEventListener("submit", e => {
  const f = e.target; if (f.dataset.act === "addTodo") { e.preventDefault(); if (!editGate()) return; const fd = new FormData(f), text = (fd.get("text") || "").trim(); if (!text) return;
    if (todoTab === "todo") { const l = todosList(); Store.set("todos", "t" + uid(), { text, done: false, o: (l.length ? Math.max(...l.map(x => x.o || 0)) : 0) + 1 }); }
    else { let cat = (fd.get("cat") || "其他").trim() || "其他"; if (cat === "__new") { cat = (prompt("新分類名稱") || "").trim(); if (!cat) return; } const l = packingList(); Store.set("packing", "p" + uid(), { cat: cat, text, done: false, o: (l.length ? Math.max(...l.map(x => x.o || 0)) : 0) + 1 }); } }
  else if (window.AX && window.AX[f.dataset.act + "Submit"]) { e.preventDefault(); window.AX[f.dataset.act + "Submit"](f, e); }
});
$("#modal") && $("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

function lockClick() {
  if (Store.canEdit()) { if (confirm("切回唯讀模式？")) Store.lock(); return; }
  openModal("輸入編輯密碼", `<label>編輯密碼<input class="in" type="password" name="c" autocomplete="off"></label><p class="muted small">只有你和姊姊需要。媽媽不用輸入，直接看就好。</p>`, o => { if (!Store.unlock(o.c)) { toast("密碼不對"); return false; } toast("已解鎖，可以編輯"); }, { ok: "解鎖" });
}


window.AX = Object.assign(window.AX || {}, {
  addAfterChange(t) {
    const f = t.closest("form"), inp = f && f.querySelector('input[name="t"]'); if (!inp) return;
    const old = inp.dataset.sug === undefined ? inp.defaultValue : inp.dataset.sug;
    if (inp.value === old) { const v = sugT(dayItems(+t.dataset.d), t.value); inp.value = v; inp.dataset.sug = v; }
  },
  ckTickChange(t) { if (!editGate()) { t.checked = !t.checked; return; } const id = t.dataset.id, cur = Store.col("checks")[id] || {}; Store.set("checks", id, { ...cur, done: t.checked }); }
});

document.addEventListener("input", e => {
  const t = e.target; if (!t.dataset || !t.dataset.cv) return;
  const r = rateNow(), v = t.value;
  if (t.dataset.cv === "j") { CV.j = v; CV.last = "j"; CV.t = v === "" ? "" : String(Math.round((+v) * r * 100) / 100); const o = $("#cvt"); if (o) o.value = CV.t; }
  else { CV.t = v; CV.last = "t"; CV.j = v === "" ? "" : String(Math.round((+v) / r)); const o = $("#cvj"); if (o) o.value = CV.j; }
});

/* ---------- 啟動 ---------- */
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
let pend = false;
const typing = a => a && (a.tagName === "TEXTAREA" || a.tagName === "SELECT" || (a.tagName === "INPUT" && !["checkbox", "radio", "button", "submit"].includes(a.type)));
Store.on(() => {
  const a = document.activeElement;
  if (a && typing(a) && $("#view").contains(a)) { pend = true; return; }
  if ($("#modal").classList.contains("open")) { $("#syncbar").innerHTML = syncBar(); return; }
  render();
});
document.addEventListener("focusout", () => { if (pend) setTimeout(() => { if (!typing(document.activeElement)) { pend = false; render(); } }, 80); });

async function boot() {
  $("#nav").innerHTML = ROUTES.map(r => `<a data-r="${r[0]}" href="#/${r[0]}${r[0] === "day" ? "/1" : ""}">${r[1]}</a>`).join("");
  $("#lockbtn").onclick = lockClick;
  const q = new URLSearchParams(location.search).get("edit");
  if (q) { if (q === CFG.editCode) LS.set("tokyo.editor", q); history.replaceState(null, "", location.pathname + location.hash); }
  await Store.init(); render(); fxLoad();
  { const ft = $(".foot"); if (ft && !/版本/.test(ft.textContent)) ft.textContent += "・版本 1218-B"; }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => { });
}
window.addEventListener("DOMContentLoaded", boot);
