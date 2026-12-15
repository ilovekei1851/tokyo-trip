/* ============================================================
   支付優惠：智慧支付決策與回饋餘額追蹤（資料只存在這台裝置）
   要改優惠規則 → 改下面的 PAY_METHODS；要加店家 → 改 STORES
   limit/used 的單位都是「台幣消費額」
   ============================================================ */
const PAY_METHODS = [
  { id: "zhifu", name: "全支付 + PayPay（綁國泰）", rate: 8.5, base: 3.5, kind: "paypay", single: 1000, caps: [{ id: "w", label: "每週加碼", limit: 2000, period: "week" }, { id: "m", label: "每月", limit: 4000, period: "month" }], tip: "⚠️ 單筆需 < NT$1,000。查詢 APP 的「小鈴鐺」看有無額滿；每週一重新計算，大概星期三下午左右額滿。" },
  { id: "zhifu2", name: "全支付 + PayPay（綁將來）", rate: 8.5, base: 3.5, kind: "paypay", single: 1000, caps: [{ id: "w", label: "每週加碼", limit: 2000, period: "week" }, { id: "m", label: "每月", limit: 4000, period: "month" }], tip: "⚠️ 單筆需 < NT$1,000。查詢 APP 的「小鈴鐺」看有無額滿；每週一重新計算，大概星期三下午左右額滿。" },
  { id: "paypay", name: "PayPay（台新 Pay + Richart 切換 Pay著刷）", rate: 3.8, base: 3.8, kind: "paypay", caps: [], tip: "💡 記得先切「Pay著刷」再刷。免手續費、無上限（掃碼保底）。" },
  { id: "unicard", name: "玉山 Unicard（Up選方案）", rate: 4.5, base: 0, kind: "any", caps: [{ id: "m", label: "每月", limit: 57000, period: "month" }], tip: "✨ 無腦刷主力，適合一般實體消費或額度滿時接手。" },
  { id: "kuma", name: "玉山熊本熊卡（實體店／指定日本商店）", rate: 8.5, base: 0, kind: "kuma", caps: [{ id: "m", label: "每月", limit: 8333, period: "month" }], tip: "🐻 若商店設於百貨／車站／美食街內，帳單名稱可能無法判別而不列入回饋。（備註：你的待辦寫這張卡只當退稅卡，請自行決定要不要拿來消費）" },
  { id: "jihe", name: "聯邦吉鶴卡（綁 Apple Pay／Google Pay）", rate: 7, base: 0, kind: "jihe", caps: [{ id: "m", label: "每月", limit: 20000, period: "month" }], tip: "📱 需用 Apple／Google Pay 感應支付！🎟️ 記得開啟聯邦吉鶴卡專屬日本合作店家優惠券（如 BIC CAMERA、唐吉訶德、百貨公司免稅＋折扣券）疊加使用！" },
  { id: "linepay", name: "中國信託 LINE Pay 卡", rate: 5, base: 2.8, kind: "any", caps: [{ id: "q", label: "每季", limit: 20454, period: "quarter" }], tip: "💡 加碼的 2.2% 需先至中信 LINE Pay 卡活動登錄平台或中信 Home Bank App 登錄。超過上限後為 2.8%，無上限。" }
];
const PERIODS = { week: "每週", month: "每月", quarter: "每季" };

// 店家資料庫：a=別名（小寫、去空白後比對）、kuma=熊本熊指定、jihe=吉鶴指定、pp=false 表示不收 PayPay、cash=只收現金
const STORES = [
  ["7-ELEVEN", "7-11,711,seven,セブン,小七,7eleven", { jihe: 1 }], ["FamilyMart 全家", "全家,familymart,ファミマ,family", { jihe: 1 }], ["LAWSON", "lawson,ローソン,羅森", { jihe: 1 }],
  ["東京迪士尼樂園", "迪士尼,disney,東京迪士尼,tdl,tds", { jihe: 1, kuma: 1 }], ["日本環球影城", "環球影城,usj,universal", { jihe: 1, kuma: 1 }],
  ["永旺 AEON", "永旺,aeon,イオン", { jihe: 1 }], ["三越（銀座三越）", "三越,mitsukoshi,銀座三越,伊勢丹", { jihe: 1 }], ["高島屋", "高島屋,takashimaya", { jihe: 1 }],
  ["BIC CAMERA", "biccamera,bic,ビックカメラ,比克", { jihe: 1, kuma: 1 }], ["Yodobashi Camera", "yodobashi,ヨドバシ,淀橋", { jihe: 1, kuma: 1 }], ["唐吉訶德", "唐吉訶德,donki,ドンキ,驚安", { jihe: 1, kuma: 1 }],
  ["SUICA 儲值", "suica,西瓜卡,pasmo,icoca,交通卡", { kuma: 1 }], ["TOYOTA Rent a Car", "toyota,豐田租車", { kuma: 1 }], ["Times Car Rental", "times,タイムズ", { kuma: 1 }], ["NIPPON RENT-A-CAR", "nippon,日本租車", { kuma: 1 }], ["OTS 租車", "ots", { kuma: 1 }], ["ORIX 租車", "orix,オリックス", { kuma: 1 }], ["Budget 租車", "budget", { kuma: 1 }],
  ["JR 鐵路", "jr,新幹線,skyliner", { kuma: 1 }], ["日本航空 JAL", "jal,日航,日本航空", { kuma: 1 }], ["樂天旅遊", "樂天,rakuten", { kuma: 1 }], ["東橫INN", "東橫,toyoko", { kuma: 1 }], ["星野集團", "星野,hoshino", { kuma: 1 }], ["Prince Hotel", "prince,王子飯店", { kuma: 1 }],
  ["東京華納兄弟哈利波特影城", "哈利波特,華納,harry", { kuma: 1 }], ["豪斯登堡", "豪斯登堡", { kuma: 1 }], ["九州非洲獅樂園", "非洲獅", { kuma: 1 }], ["名古屋樂高樂園", "樂高,lego", { kuma: 1 }], ["吉伊卡哇樂園", "吉伊卡哇,chiikawa", { kuma: 1 }],
  ["勝烈亭", "勝烈亭", { kuma: 1 }], ["敘敘苑", "敘敘苑,jojoen", { kuma: 1 }], ["牛角", "牛角,gyukaku", { kuma: 1 }], ["力丸燒肉", "力丸", { kuma: 1 }], ["六歌仙燒肉", "六歌仙", { kuma: 1 }],
  ["Shake Shack", "shakeshack,shake", { kuma: 1 }], ["DOUTOR Coffee", "doutor,羅多倫", { kuma: 1 }], ["Fuglen", "fuglen", { kuma: 1 }], ["鳥貴族", "鳥貴族,torikizoku", { kuma: 1 }], ["一蘭拉麵", "一蘭,ichiran", { kuma: 1 }],
  ["松屋", "松屋,matsuya", { kuma: 1 }], ["SUKIYA", "sukiya,すき家", { kuma: 1 }], ["壽司郎", "壽司郎,sushiro,スシロー", { kuma: 1 }], ["藏壽司", "藏壽司,kurasushi,くら寿司", { kuma: 1 }], ["人形町今半", "今半,imahan", { kuma: 1 }],
  ["松本清", "松本清,matsukiyo,マツキヨ", { kuma: 1 }], ["大國藥妝", "大國,daikoku", { kuma: 1 }], ["無印良品 MUJI", "無印,muji", { kuma: 1 }], ["MITSUI 購物商城", "mitsui,三井", { kuma: 1 }], ["LaLaport", "lalaport,ららぽーと", { kuma: 1 }],
  ["UNIQLO", "uniqlo,優衣庫,ユニクロ", { kuma: 1 }], ["GU", "gu,ジーユー", { kuma: 1 }], ["Mont-bell", "montbell,モンベル", { kuma: 1 }], ["Alpen", "alpen,アルペン", { kuma: 1 }],
  // 行程中的店（沒有指定回饋的，走一般方式）
  ["伊東屋", "伊東屋,itoya", {}], ["銀座 LOFT／澀谷 LOFT", "loft,ロフト", {}], ["Hands 東急", "hands,東急hands", {}], ["Sanrio／sanrio house", "sanrio,三麗鷗,サンリオ", {}], ["ReFa", "refa", {}], ["白鳳堂", "白鳳堂,hakuhodo", {}],
  ["@cosme", "cosme,@cosme", {}], ["3COINS", "3coins,三coins", {}], ["Freak's Store", "freak,freaks", {}], ["LUMINE 新宿", "lumine,ルミネ", {}], ["牛たんの檸檬", "檸檬,牛舌", {}], ["Ushigoro", "ushigoro,牛語", {}], ["AFURI", "afuri", {}],
  ["蘭亭ぽん多（只收現金）", "ぽん多,ponta,蘭亭", { cash: 1 }], ["OS Drug（只收現金）", "osdrug,os drug,osドラッグ,os", { cash: 1 }]
].map(([n, a, f]) => ({ n, a: (n + "," + a).toLowerCase().replace(/\s/g, "").split(","), ...f }));
const QUICK = ["7-ELEVEN", "UNIQLO", "唐吉訶德", "鳥貴族", "高島屋", "BIC CAMERA", "松本清", "無印良品 MUJI", "LAWSON", "三越（銀座三越）"];

const norm = s => String(s || "").toLowerCase().replace(/\s/g, "");
function findStore(q) {
  const k = norm(q); if (k.length < 1) return null;
  return STORES.find(s => s.a.some(x => x === k)) || STORES.find(s => k.length >= 2 && s.a.some(x => x.length >= 2 && (x.includes(k) || k.includes(x)))) || null;
}
function suggest(q) {
  const k = norm(q); if (!k) return [];
  return STORES.filter(s => s.a.some(x => x.includes(k) || (x.length >= 2 && k.includes(x)))).slice(0, 6);
}

const Pay = {
  s: LS.get("tokyo.pay.v1", null) || { rate: CFG.defaultRate, used: {}, records: [] },
  q: { store: "", amt: "", cur: "TWD" },
  save() { LS.set("tokyo.pay.v1", this.s); },
  used(m, c) { return (this.s.used[m.id] && this.s.used[m.id][c.id]) || 0; },
  setUsed(m, c, v) { (this.s.used[m.id] = this.s.used[m.id] || {})[c.id] = Math.max(0, v); },
  remaining(m) { return m.caps.length ? Math.min(...m.caps.map(c => c.limit - this.used(m, c))) : Infinity; },
  rate() { return this.s.fx > 0 ? this.s.fx : rateNow(); },
  twd() { const a = +this.q.amt || 0; return this.q.cur === "JPY" ? a * this.rate() : a; },
  eligible(st, m) {
    if (st && st.cash) return false;
    if (m.kind === "kuma") return !!(st && st.kuma);
    if (m.kind === "jihe") return !!(st && st.jihe);
    return true;                                    // paypay / any：一般店家
  },
  calc(m) {
    const amt = this.twd(), rem = this.remaining(m), singleOK = !m.single || !amt || amt < m.single;
    let bonus = singleOK ? (amt ? Math.min(amt, Math.max(0, rem)) : 0) : 0;
    const base = m.base || 0;
    let eff;
    if (!amt) eff = (singleOK && rem > 0) ? m.rate : base;
    else eff = (bonus * m.rate + (amt - bonus) * base) / amt;
    let status = "ok", msg = "";
    if (rem <= 0) { status = "full"; msg = m.base ? `額度已滿，降為 ${m.base}%` : "額度已滿，不享加碼回饋"; }
    else if (!singleOK) { status = "single"; msg = `超出單筆上限（需 < NT$${fmt(m.single)}），僅享一般回饋${m.base ? " " + m.base + "%" : "（待確認）"}`; }
    else if (amt && amt > rem) { status = "part"; msg = `超出剩餘額度：前 NT$${fmt(rem)} 享 ${m.rate}%，其餘${m.base ? " " + m.base + "%" : "不加碼"}`; }
    return { m, eff, rem, bonus, status, msg, reward: amt * eff / 100 };
  },
  ranking() {
    const st = findStore(this.q.store);
    return PAY_METHODS.filter(m => this.eligible(st, m)).map(m => this.calc(m)).sort((a, b) => b.eff - a.eff || (b.rem === Infinity ? 1 : 0) - (a.rem === Infinity ? 1 : 0) || b.rem - a.rem);
  },
  record(mid) {
    const m = PAY_METHODS.find(x => x.id === mid), amt = this.twd(); if (!(amt > 0)) { toast("請先輸入購買金額"); return; }
    const singleOK = !m.single || amt < m.single, applied = {};
    m.caps.forEach(c => { const room = Math.max(0, c.limit - this.used(m, c)); applied[c.id] = singleOK ? Math.min(amt, room) : 0; this.setUsed(m, c, this.used(m, c) + applied[c.id]); });
    const nm = (this.q.store || "").trim() || "（未輸入店名）";
    this.s.records.unshift({ id: uid(), t: new Date().toISOString(), store: nm, mid, amt, jpy: this.q.cur === "JPY" ? +this.q.amt : null, applied });
    this.save(); toast("已記帳，額度已扣除"); this.q.amt = ""; render();
  },
  remove(id) {
    const r = this.s.records.find(x => x.id === id); if (!r) return;
    const m = PAY_METHODS.find(x => x.id === r.mid); if (m) m.caps.forEach(c => this.setUsed(m, c, this.used(m, c) - (r.applied[c.id] || 0)));
    this.s.records = this.s.records.filter(x => x.id !== id); this.save(); toast("已刪除並回補額度"); render();
  },
  reset(period, mid) {
    PAY_METHODS.filter(m => !mid || m.id === mid).forEach(m => m.caps.filter(c => c.period === period).forEach(c => this.setUsed(m, c, 0)));
    this.save(); render();
  }
};

function resultHTML() {
  const st = findStore(Pay.q.store), amt = Pay.twd(), list = Pay.ranking();
  const sug = suggest(Pay.q.store);
  let h = "";
  if (Pay.q.store.trim()) h += st ? (st.cash ? `<p class="flagbox">「${esc(st.n)}」只收現金，不能刷卡或行動支付。</p>` : `<p class="muted">已比對店家：<b>${esc(st.n)}</b>${st.kuma ? "（熊本熊指定）" : ""}${st.jihe ? "（吉鶴指定）" : ""}</p>`) : `<p class="muted">資料庫沒有這間店，以一般店家計算（熊本熊、吉鶴只對指定店家有效）。PayPay 類請自行確認店家是否支援。</p>`;
  if (!st && sug.length === 0) { } else if (sug.length > 1 || (sug.length === 1 && !st)) h += `<div class="pills">${sug.map(s => `<button type="button" class="pill" data-act="payPick" data-v="${esc(s.n)}">${esc(s.n)}</button>`).join("")}</div>`;
  if (st && st.cash) return h;
  h += list.map((x, i) => {
    const m = x.m, hot = i === 0;
    const after = amt > 0 && x.rem !== Infinity ? Math.max(0, x.rem - (m.single && amt >= m.single ? 0 : amt)) : null;
    const rtxt = Number.isInteger(x.eff) ? x.eff : x.eff.toFixed(2).replace(/0$/, "");
    return `<div class="card rk ${hot ? "first" : ""} ${x.status !== "ok" ? "warnb" : ""}"><div class="rk-b ${hot ? "gold" : ""}">#${i + 1}${hot ? "<small>最推薦</small>" : ""}</div>
      <div class="rk-m"><b>${esc(m.name)}</b>
      <div class="chips"><span class="chip big">回饋 ${rtxt}%</span>${amt ? `<span class="chip">約回饋 NT$${fmt(x.reward)}</span>` : ""}<span class="chip">${x.rem === Infinity ? "剩餘：無上限" : "剩餘 NT$" + fmt(x.rem)}</span></div>
      ${x.msg ? `<p class="warn small">${esc(x.msg)}</p>` : ""}${after != null ? `<p class="small muted">記帳後剩餘 NT$${fmt(after)}</p>` : ""}
      <p class="tip">${esc(m.tip)}</p></div>
      <button type="button" class="btn ${hot ? "" : "ghost"} small" data-act="payRec" data-m="${m.id}">${hot ? "確認記帳" : "改用這張記帳"}</button></div>`;
  }).join("");
  return h || '<p class="muted">沒有適用的支付方式</p>';
}
function vPay() {
  const caps = PAY_METHODS.flatMap(m => m.caps.map(c => ({ m, c })));
  return `<h2 class="sec">支付優惠</h2><p class="muted">此頁資料只存在這台裝置；你和姊姊各自記帳，不會互相影響。額度與規則是你提供的設定，實際以各發卡／支付平台公告為準。</p>
  <section class="card"><h3>優惠額度儀表板</h3>
  ${PAY_METHODS.map(m => `<div class="pm"><div class="row between"><b>${esc(m.name)}</b><span class="chip">${m.rate}%${m.base ? "→" + m.base + "%" : ""}</span></div>
    ${m.caps.length ? m.caps.map(c => { const u = Pay.used(m, c), rem = c.limit - u, pc = Math.min(100, Math.max(0, u / c.limit * 100)), low = rem / c.limit < .2; return `<div class="cap"><div class="row between small"><span>${c.label}上限 NT$${fmt(c.limit)}</span><span class="${low ? "neg" : ""}">剩 NT$${fmt(Math.max(0, rem))}</span></div><div class="bar ${low ? "over" : ""}"><i style="width:${pc}%"></i></div>
      <div class="row gap center small"><span class="muted">已用 NT$</span><input class="in sm" type="number" min="0" value="${u}" data-act="payUsed" data-m="${m.id}" data-c="${c.id}"><button type="button" class="btn small ghost" data-act="payResetOne" data-m="${m.id}" data-p="${c.period}">重置${PERIODS[c.period]}</button></div></div>`; }).join("") : '<p class="small muted">無上限</p>'}</div>`).join("")}
  <div class="row gap wrap"><button class="btn small ghost" data-act="payReset" data-p="week">全部重置：每週</button><button class="btn small ghost" data-act="payReset" data-p="month">全部重置：每月</button><button class="btn small ghost" data-act="payReset" data-p="quarter">全部重置：每季</button></div></section>
  <section class="card"><h3>① 選擇或輸入店家</h3>
  <input class="in" id="paystore" data-pay="store" placeholder="例：鳥貴族、UNIQLO、唐吉訶德、7-11、高島屋、或自訂新店名" value="${esc(Pay.q.store)}">
  <div class="pills">${QUICK.map(q => `<button type="button" class="pill" data-act="payPick" data-v="${esc(q)}">${esc(q)}</button>`).join("")}</div>
  <h3>② 預計消費金額（選填）</h3>
  <div class="row gap"><input class="in grow" id="payamt" data-pay="amt" type="number" min="0" inputmode="decimal" placeholder="0" value="${esc(Pay.q.amt)}"><select class="in" data-pay="cur"><option value="TWD" ${Pay.q.cur === "TWD" ? "selected" : ""}>台幣 TWD</option><option value="JPY" ${Pay.q.cur === "JPY" ? "selected" : ""}>日圓 JPY</option></select></div>
  <div class="row gap center small"><span class="muted">匯率 1 JPY =</span><input class="in sm" type="number" min="0" step="any" value="${Pay.rate()}" data-act="payRate"><span class="muted">TWD</span><span id="payconv" class="muted"></span></div></section>
  <h3 class="sec2">③ 推薦順序</h3><div id="payres">${resultHTML()}</div>
  <section class="card"><div class="row between"><h3>消費紀錄</h3><span class="muted small">${Pay.s.records.length} 筆</span></div>
  ${Pay.s.records.map(r => { const m = PAY_METHODS.find(x => x.id === r.mid) || { name: "（已移除的支付方式）" }; return `<div class="rec"><div><b>${esc(r.store)}</b><br><small class="muted">${new Date(r.t).toLocaleString("zh-TW")}・${esc(m.name)}</small></div><div class="right"><b>NT$${fmt(r.amt)}</b>${r.jpy ? `<br><small class="muted">¥${fmt(r.jpy)}</small>` : ""}</div><button class="icobtn" data-act="payDel" data-id="${r.id}" aria-label="刪除">🗑</button></div>`; }).join("") || '<p class="muted">還沒有紀錄</p>'}</section>`;
}
function payConvText() { return Pay.q.cur === "JPY" && +Pay.q.amt ? `＝ NT$${fmt(Pay.twd())}` : ""; }
window.AX = Object.assign(window.AX || {}, {
  payPick(el) { Pay.q.store = el.dataset.v; const i = $("#paystore"); if (i) i.value = el.dataset.v; $("#payres").innerHTML = resultHTML(); },
  payRec(el) { Pay.record(el.dataset.m); },
  payDel(el) { if (confirm("刪除這筆紀錄並回補額度？")) Pay.remove(el.dataset.id); },
  payReset(el) { if (confirm("把所有「" + PERIODS[el.dataset.p] + "」額度的已用金額歸零？")) Pay.reset(el.dataset.p); },
  payResetOne(el) { Pay.reset(el.dataset.p, el.dataset.m); },
  payUsedChange(el) { const m = PAY_METHODS.find(x => x.id === el.dataset.m), c = m.caps.find(x => x.id === el.dataset.c); Pay.setUsed(m, c, +el.value || 0); Pay.save(); render(); },
  payRateChange(el) { const v = +el.value; if (okRate(v)) { Pay.s.fx = v; Pay.save(); $("#payres").innerHTML = resultHTML(); const c = $("#payconv"); if (c) c.textContent = payConvText(); } else { toast("匯率請輸入 0.05～1 之間的數字，例如 0.21"); el.value = Pay.rate(); } }
});
document.addEventListener("input", e => {
  const t = e.target; if (!t.dataset || !t.dataset.pay) return;
  Pay.q[t.dataset.pay] = t.value; const r = $("#payres"); if (r) r.innerHTML = resultHTML(); const c = $("#payconv"); if (c) c.textContent = payConvText();
});
document.addEventListener("change", e => { const t = e.target; if (t.dataset && t.dataset.pay === "cur") { const r = $("#payres"); if (r) r.innerHTML = resultHTML(); const c = $("#payconv"); if (c) c.textContent = payConvText(); } });
