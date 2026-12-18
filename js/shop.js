/* ============================================================
   旅遊購物與美食清單（三層：分類 → 地點 → 商品）
   資料只存在這台裝置（你和姊姊各自一份，互不影響）。
   要改預設清單：改下面 SHOP_SEED；已經在使用的裝置請按「重置為預設」才會套用。
   ============================================================ */
// [分類, 地點, 品牌／子類, [商品…], 標籤[], 備註]
const SHOP_SEED = [
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "Elégance", ["眼影 01", "睫毛膏", "E大餅"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "怡麗絲爾 ELIXIR", ["銀色系列"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "SUQQU", ["眼影粉 14", "眼影粉 15"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "黛珂 DECORTÉ", ["蜜粉（最貴款）", "絲柔調光蜜粉", "眼影 11"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "肌膚之鑰 CPB", ["聖誕蜜粉", "打亮"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "CEZANNE", ["打亮"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "COVERMARK", ["品項待定"], ["待確認"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "Dior", ["遮瑕 1N", "遮瑕 1.5N"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "YSL", ["氣墊"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "Tom Ford", ["粉餅"]],
  ["美妝保養", "@cosme TOKYO（原宿有櫃品牌）", "MAC", ["187S 點彩刷", "腮紅 Film Noir", "腮紅 Buff"]],
  ["美妝保養", "無印良品（銀座店）", "MUJI 無印良品", ["睫毛夾", "燙睫毛器"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "資生堂 SHISEIDO", ["A醇眼霜", "極上御藏晚霜"], ["需確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "Chanel", ["雙頭唇釉 188", "雙頭唇釉 192", "雙頭唇釉 194"], ["需確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "&be", ["遮瑕"], ["需確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "Muice", ["提亮"], ["需確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "濱田勝", ["提亮遮瑕筆"], ["需確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "MAKE UP FOR EVER", ["散粉刷"], ["需確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "Rosy Rosa", ["刷具", "粉撲"], ["需確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "白鳳堂", ["毛巾", "肥皂", "S110s 腮紅刷", "J5523"], ["需確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "SHAQUDA", ["品項待定"], ["待確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "竹田", ["品項待定"], ["待確認"]],
  ["美妝保養", "其他專櫃／藥妝（需確認地點）", "Rephr", ["品項待定"], ["待確認"]],

  ["服飾配件與其他", "品牌專賣店／戶外用品店", "Salomon", ["包包"]],
  ["服飾配件與其他", "品牌專賣店／戶外用品店", "Montbell", ["包包"]],
  ["超市", "超市／賣場", "其他", ["大谷翔平優格"]],

  ["便利商店", "Lawson", "熟食", ["からあげクン 炸雞君（原味）", "からあげクン 炸雞君（辣味）", "からあげクン 炸雞君（明太子）"]],
  ["便利商店", "Lawson", "飲品", ["明治おいしいミルク紅茶"]],
  ["便利商店", "Lawson", "甜點零食", ["Luna 香草優格", "もちぷよ（麻糬泡芙）", "食感ロール（蛋糕捲）", "NATURAL LAWSON 沖繩黑糖地瓜片"]],
  ["便利商店", "Lawson", "聯名限定", ["Coleman x Lawson 雨衣"], ["Lawson 限定"]],
  ["便利商店", "全家 FamilyMart", "冰品", ["爽冰淇淋（生巧克力口味）"]],
  ["便利商店", "各家便利商店通用", "飲品／冰品", ["午後の紅茶 蜂蜜紅茶", "Coolish 冰沙", "キレートレモン（C1000 檸檬飲）"]],
  ["便利商店", "便利商店／超市", "冷藏飲品甜點", ["OHAYO 牛乳布丁", "Yakult Y1000"]],
  ["藥妝", "便利商店／藥妝店", "保健品", ["Chocola BB Hyper"]],

  ["專門店（伴手禮與餐廳）", "表參道", "FRANÇAIS 表參道本店", ["千層派"], ["伴手禮甜點"]],
  ["專門店（伴手禮與餐廳）", "銀座", "銀座限定蜂蜜蛋糕", ["蜂蜜蛋糕"], ["伴手禮甜點", "只有銀座買得到"]],
  ["專門店（伴手禮與餐廳）", "新宿車站", "治一郎", ["布丁"], ["伴手禮甜點"]],
  ["專門店（伴手禮與餐廳）", "新宿車站", "朝霧牛乳", ["牛乳飲品／甜點"], ["伴手禮甜點"]],
  ["專門店（伴手禮與餐廳）", "澀谷", "EDW yellow 澀谷", ["蛋包飯"], ["餐廳"]],
  ["專門店（伴手禮與餐廳）", "池袋", "牛かつもと村 池袋", ["炸牛排"], ["餐廳"]],
  ["專門店（伴手禮與餐廳）", "東京車站", "布丁 DEPOT", ["布丁"], ["餐廳／甜點", "只收實體信用卡"]],

  ["機場／車站伴手禮", "東京車站／機場免稅店", "東京 Campanella", ["巧克力夾心餅"]],
  ["機場／車站伴手禮", "東京車站／機場免稅店", "PISTA & TOKYO", ["開心果夾心餅"]],
  ["機場／車站伴手禮", "東京車站／機場免稅店", "TOKYO RUSK 東京ラスク", ["東京車站限定款"], ["東京車站限定"]],
  ["機場／車站伴手禮", "東京車站／機場免稅店", "BRULEE MERIZE", ["焦糖布蕾千層酥"]],
  ["機場／車站伴手禮", "東京車站／機場免稅店", "Sugar Butter Tree", ["炭火巧克力夾心"]]
];

function buildSeed() {
  const cats = []; let n = 0; const id = () => "s" + (n++).toString(36);
  SHOP_SEED.forEach(([c, s, b, items, tags, note]) => {
    let cat = cats.find(x => x.name === c); if (!cat) cats.push(cat = { id: id(), name: c, stores: [] });
    let st = cat.stores.find(x => x.name === s); if (!st) cat.stores.push(st = { id: id(), name: s, items: [] });
    items.forEach(it => st.items.push({ id: id(), brand: b, name: it, spec: "", qty: 1, note: note || "", tags: tags || [], done: false, img: "" }));
  });
  return { v: 1, hideDone: false, cats };
}
// 舊版把「便利商店／超市／藥妝」放在同一個大分類：拆成三個，保留勾選與圖片
function splitConvenience(d) {
  const old = d.cats.findIndex(c => c.name === "便利商店／超市／藥妝");
  if (old < 0) return false;
  const mk = n => ({ id: uid(), name: n, stores: [] });
  const conv = mk("便利商店"), sup = mk("超市"), drug = mk("藥妝");
  d.cats[old].stores.forEach(st => (st.name === "便利商店／藥妝店" ? drug : conv).stores.push(st));
  const other = d.cats.find(c => c.name === "服飾配件與其他");
  if (other) { const keep = []; other.stores.forEach(st => (st.name === "超市／賣場" ? sup : { stores: keep }).stores.push(st)); other.stores = keep; }
  d.cats.splice(old, 1, conv, sup, drug);
  return true;
}
const Shop = {
  d: LS.get("tokyo.shop.v1", null) || buildSeed(),
  tab: "all", q: "",
  migrate() { if (splitConvenience(this.d)) this.save(); },
  save() { if (!LS.set("tokyo.shop.v1", this.d)) toast("儲存空間已滿，圖片可能過大，請刪掉一些圖片"); },
  all() { const o = []; this.d.cats.forEach(c => c.stores.forEach(s => s.items.forEach(i => o.push({ c, s, i })))); return o; },
  find(id) { return this.all().find(x => x.i.id === id); }
};
const tagClass = t => /待確認|需確認/.test(t) ? "t-warn" : /只收|限定|只有/.test(t) ? "t-red" : "t-navy";

function itemHTML(i) {
  return `<div class="item ${i.done ? "done" : ""}" data-id="${i.id}">
    <div class="thumb" data-act="shopImg" data-id="${i.id}" title="${i.img ? "點擊放大" : "點擊上傳商品圖"}">${i.img ? `<img src="${i.img}" alt="">` : svgIcon("cam")}</div>
    <div class="im">
      <div class="row gap center"><input type="checkbox" class="cb" data-act="shopTick" data-id="${i.id}" ${i.done ? "checked" : ""} aria-label="已購入">
      <div class="in-n" data-act="shopEdit" data-id="${i.id}"><small class="muted">${esc(i.brand)}</small><b>${esc(i.name)}</b></div></div>
      <div class="chips">${i.spec ? `<span class="chip">${esc(i.spec)}</span>` : ""}${i.qty > 1 ? `<span class="chip">× ${i.qty}</span>` : ""}${(i.tags || []).map(t => `<span class="badge ${tagClass(t)}">${esc(t)}</span>`).join("")}</div>
      ${i.note ? `<p class="nt">${esc(i.note)}</p>` : ""}</div>
    <button class="icobtn" data-act="shopEdit" data-id="${i.id}" aria-label="編輯">✎</button></div>`;
}
function vShop() {
  Shop.migrate();
  const D = Shop.d, all = Shop.all(), done = all.filter(x => x.i.done).length, k = Shop.q.trim().toLowerCase();
  const match = x => !k || [x.i.brand, x.i.name, x.i.spec, x.i.note, x.s.name, x.c.name, ...(x.i.tags || [])].join(" ").toLowerCase().includes(k);
  const cats = D.cats.filter(c => Shop.tab === "all" || c.id === Shop.tab);
  const body = cats.map(c => {
    const stores = c.stores.map(s => {
      let items = s.items.filter(i => match({ c, s, i }) && !(D.hideDone && i.done)).sort((a, b) => a.done - b.done);
      if (k && !items.length) return "";
      return `<div class="store"><div class="row between center"><h4>${esc(s.name)}</h4><small class="muted">${s.items.filter(i => !i.done).length} 待買</small></div>${items.map(itemHTML).join("") || '<p class="muted small">（沒有項目）</p>'}
        <button class="btn small ghost addi" data-act="shopAdd" data-s="${s.id}">＋ 新增商品</button></div>`;
    }).join("");
    if (!stores && k) return "";
    return `<section class="shopcat"><h3>${esc(c.name)}</h3>${stores}</section>`;
  }).join("");
  return `<h2 class="sec">購物與美食清單</h2><p class="muted">只存在這台裝置，你和姊姊各改各的。建議常按下方「匯出備份」。</p>
  <section class="card"><div class="row between"><b>已購入 ${done} / ${all.length} 項</b><span class="muted small">${all.length ? Math.round(done / all.length * 100) : 0}%</span></div><div class="bar"><i style="width:${all.length ? done / all.length * 100 : 0}%"></i></div>
    <div class="chips pad0">${D.cats.map(c => { const n = c.stores.reduce((a, s) => a + s.items.filter(i => !i.done).length, 0); return `<span class="chip">${esc(c.name)}：待買 ${n}</span>`; }).join("")}</div></section>
  <input class="in" id="shopq" placeholder="搜尋品牌、商品、地點、標籤…" value="${esc(Shop.q)}" data-shopq="1">
  <div class="pills"><button class="pill ${Shop.tab === "all" ? "on" : ""}" data-act="shopTab" data-v="all">全部</button>${D.cats.map(c => `<button class="pill ${Shop.tab === c.id ? "on" : ""}" data-act="shopTab" data-v="${c.id}">${esc(c.name)}</button>`).join("")}</div>
  <label class="row gap center small"><input type="checkbox" data-act="shopHide" ${D.hideDone ? "checked" : ""}> 隱藏已購入項目（不勾選時已買項目會自動沉底）</label>
  <div id="shopbody">${body || '<p class="muted center pad">沒有符合的項目</p>'}</div>
  <section class="card"><h3>新增與備份</h3><div class="row gap wrap"><button class="btn small" data-act="shopAddStore">＋ 新增地點分組</button><button class="btn small" data-act="shopAddCat">＋ 新增大分類</button><button class="btn small ghost" data-act="shopExport">匯出備份 JSON</button><button class="btn small ghost" data-act="shopImport">匯入備份</button><button class="btn small ghost" data-act="shopReset">重置為預設清單</button></div></section>`;
}
function itemForm(i = {}) {
  return `<label>品牌／子類<input class="in" name="brand" value="${esc(i.brand || "")}"></label><label>商品名稱<input class="in" name="name" value="${esc(i.name || "")}" required></label>
  <div class="row gap"><label class="grow">規格／色號<input class="in" name="spec" value="${esc(i.spec || "")}"></label><label>數量<input class="in" type="number" min="1" name="qty" value="${i.qty || 1}" style="width:80px"></label></div>
  <label>標籤（用逗號分隔，例：待確認,只收現金）<input class="in" name="tags" value="${esc((i.tags || []).join(","))}"></label><label>備註<textarea class="in" name="note" rows="2">${esc(i.note || "")}</textarea></label>`;
}
const parseTags = s => String(s || "").split(/[,，、]/).map(x => x.trim()).filter(Boolean);
function storeSel(sid) { return Shop.d.cats.flatMap(c => c.stores.map(s => `<option value="${s.id}" ${s.id === sid ? "selected" : ""}>${esc(c.name)} › ${esc(s.name)}</option>`)).join(""); }

window.AX = Object.assign(window.AX || {}, {
  shopTab(el) { Shop.tab = el.dataset.v; render(); },
  shopTickChange(el) { const x = Shop.find(el.dataset.id); x.i.done = el.checked; Shop.save(); render(); },
  shopHideChange(el) { Shop.d.hideDone = el.checked; Shop.save(); render(); },
  shopEdit(el) {
    const x = Shop.find(el.dataset.id); if (!x) return;
    openModal("編輯商品", itemForm(x.i), o => { Object.assign(x.i, { brand: o.brand, name: o.name, spec: o.spec, qty: Math.max(1, +o.qty || 1), tags: parseTags(o.tags), note: o.note }); Shop.save(); render(); });
    const f = $("#modal form"), b = document.createElement("button"); b.type = "button"; b.className = "btn ghost danger"; b.textContent = "刪除此商品";
    b.onclick = () => { if (confirm("刪除「" + x.i.name + "」？")) { x.s.items = x.s.items.filter(i => i.id !== x.i.id); Shop.save(); closeModal(); render(); } };
    f.insertBefore(b, f.lastElementChild);
  },
  shopAdd(el) { const sid = el.dataset.s; openModal("新增商品", `<label>放進哪個地點<select class="in" name="sid">${storeSel(sid)}</select></label>` + itemForm(), o => { const st = Shop.d.cats.flatMap(c => c.stores).find(s => s.id === o.sid); st.items.push({ id: uid(), brand: o.brand, name: o.name, spec: o.spec, qty: Math.max(1, +o.qty || 1), note: o.note, tags: parseTags(o.tags), done: false, img: "" }); Shop.save(); render(); }); },
  shopAddStore() { openModal("新增地點分組", `<label>大分類<select class="in" name="cid">${Shop.d.cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label><label>地點／店家名稱<input class="in" name="n" required placeholder="例：松本清 上野店"></label>`, o => { Shop.d.cats.find(c => c.id === o.cid).stores.push({ id: uid(), name: o.n, items: [] }); Shop.save(); render(); }); },
  shopAddCat() { openModal("新增大分類", `<label>名稱<input class="in" name="n" required></label>`, o => { Shop.d.cats.push({ id: uid(), name: o.n, stores: [] }); Shop.save(); render(); }); },
  shopImg(el) {
    const x = Shop.find(el.dataset.id); if (!x) return;
    if (x.i.img) { const m = $("#modal"); m.innerHTML = `<div class="lb"><img src="${x.i.img}" alt=""><div class="row gap center"><button class="btn" data-act="shopImgNew" data-id="${x.i.id}">更換</button><button class="btn ghost" data-act="shopImgDel" data-id="${x.i.id}">刪除</button><button class="btn ghost" data-act="closeModal">關閉</button></div></div>`; m.classList.add("open"); }
    else pickFile(async f => { x.i.img = await resizeImage(f, 480, .7); Shop.save(); render(); });
  },
  shopImgNew(el) { const x = Shop.find(el.dataset.id); pickFile(async f => { x.i.img = await resizeImage(f, 480, .7); Shop.save(); closeModal(); render(); }); },
  shopImgDel(el) { const x = Shop.find(el.dataset.id); x.i.img = ""; Shop.save(); closeModal(); render(); },
  shopExport() {
    const b = new Blob([JSON.stringify({ shop: Shop.d, pay: Pay.s, photos: Photos.all }, null, 1)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(b); a.download = "tokyo-trip-backup-" + todayISO() + ".json"; a.click(); toast("已匯出（含購物清單與支付紀錄）");
  },
  shopImport() { const i = document.createElement("input"); i.type = "file"; i.accept = "application/json,.json"; i.onchange = async () => { try { const j = JSON.parse(await i.files[0].text()); if (!j.shop || !j.shop.cats) throw 0; if (!confirm("匯入會取代這台裝置目前的購物清單、支付紀錄與照片，確定？")) return; Shop.d = j.shop; Shop.save(); if (j.pay) { Pay.s = j.pay; Pay.save(); } if (j.photos) { Photos.all = j.photos; LS.set("tokyo.photos.v1", j.photos); } toast("匯入完成"); render(); } catch (e) { toast("檔案格式不正確"); } }; i.click(); },
  shopReset() { if (confirm("把購物清單重置為預設內容？目前的勾選與編輯會消失（建議先匯出備份）")) { Shop.d = buildSeed(); Shop.save(); render(); } }
});
document.addEventListener("input", e => { if (e.target.dataset && e.target.dataset.shopq) { Shop.q = e.target.value; const b = $("#shopbody"); if (b) { const tmp = document.createElement("div"); tmp.innerHTML = vShop(); b.innerHTML = tmp.querySelector("#shopbody").innerHTML; } } });
