/* ============================================================
   儲存層
   - 「共用資料」（預算、待辦、行李、當日共同備註）：有設定 Firebase 就即時同步，
     沒設定就只存在這台裝置。
   - 「個人資料」（購物清單、支付優惠、自己上傳的照片）：永遠只存在這台裝置（localStorage）。
   ============================================================ */
const CFG = window.TRIP_CONFIG;
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};

const Store = {
  shared: {},            // { collection: { id: value } }
  local: LS.get("tokyo.local.v1", {}),   // 個人資料（行李清單）：只存在這台裝置，不同步
  LOCAL: ["packing"],
  loaded: false,         // 遠端資料是否已到
  fb: false,             // 是否啟用 Firebase
  online: null,
  subs: [],
  on(fn) { this.subs.push(fn); },
  emit() { this.subs.forEach(f => { try { f(); } catch (e) { console.error(e); } }); },

  // ---- 編輯權限 ----
  canEdit() { return LS.get("tokyo.editor", "") === CFG.editCode && !!CFG.editCode; },
  unlock(code) {
    if (code === CFG.editCode) { LS.set("tokyo.editor", code); this.seedIfNeeded(); this.emit(); return true; }
    return false;
  },
  lock() { LS.set("tokyo.editor", ""); this.emit(); },

  // ---- 共用資料 ----
  col(name) { return (this.LOCAL.includes(name) ? this.local : this.shared)[name] || {}; },
  set(col, id, val) {
    if (!this.canEdit()) return false;
    if (this.LOCAL.includes(col)) { (this.local[col] = this.local[col] || {})[id] = val; LS.set("tokyo.local.v1", this.local); this.emit(); return true; }
    (this.shared[col] = this.shared[col] || {})[id] = val;
    this._persist();
    if (this.fb) this.db.ref("trip/" + col + "/" + id).set(val).catch(e => this._err(e));
    this.emit(); return true;
  },
  del(col, id) {
    if (!this.canEdit()) return false;
    if (this.LOCAL.includes(col)) { if (this.local[col]) delete this.local[col][id]; LS.set("tokyo.local.v1", this.local); this.emit(); return true; }
    if (this.shared[col]) delete this.shared[col][id];
    this._persist();
    if (this.fb) this.db.ref("trip/" + col + "/" + id).remove().catch(e => this._err(e));
    this.emit(); return true;
  },
  // 行李清單以前是同步的：第一次把當時的內容複製成這台裝置自己的，之後不再同步
  _migrateLocal() {
    const old = this.shared.packing;
    if (LS.get("tokyo.local.migrated", false) || !(this.loaded || (old && Object.keys(old).length))) return;
    if (old && Object.keys(old).length && !Object.keys(this.local.packing || {}).length) { this.local.packing = JSON.parse(JSON.stringify(old)); LS.set("tokyo.local.v1", this.local); }
    LS.set("tokyo.local.migrated", true);
  },
  _persist() { LS.set("tokyo.shared.v1", this.shared); },
  _err(e) { console.error(e); this.error = String(e && e.message || e); this.emit(); },

  // 第一次由編輯者把種子資料（文件上的待辦、行李清單）寫進去；id 固定，兩人同時寫也不會重複
  seedIfNeeded() {
    if (!this.canEdit()) return;
    if (this.fb && !this.loaded) return;
    const seeds = {};
    seeds.todos = {};
    TODO_SEED.forEach((t, i) => seeds.todos["t" + String(i).padStart(3, "0")] = { text: t, done: false, o: i });
    Object.entries(seeds).forEach(([c, items]) => {
      if (Object.keys(this.col(c)).length === 0) {
        this.shared[c] = items;
        if (this.fb) this.db.ref("trip/" + c).update(items).catch(e => this._err(e));
      }
    });
    this._persist();
  },

  async init() {
    this.shared = LS.get("tokyo.shared.v1", {});
    this._migrateLocal();
    const f = CFG.firebase;
    if (f && f.databaseURL && f.apiKey) {
      try {
        await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
        await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js");
        firebase.initializeApp(f);
        this.db = firebase.database();
        this.fb = true;
        this.db.ref("trip").on("value", snap => {
          this.shared = snap.val() || {};
          this.loaded = true; this._persist();
          this._migrateLocal(); this.seedIfNeeded(); this.emit();
        }, e => this._err(e));
        this.db.ref(".info/connected").on("value", s => { this.online = !!s.val(); this.emit(); });
      } catch (e) { this.fb = false; this._err(e); }
    } else { this.loaded = true; this._migrateLocal(); this.seedIfNeeded(); }
  }
};

function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("無法載入 " + src)); document.head.appendChild(s); });
}

// 沒有遠端資料時（例如媽媽第一次開、尚未同步）顯示種子資料，不會空白
function todosList() {
  const c = Store.col("todos");
  if (Object.keys(c).length) return Object.entries(c).map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.o || 0) - (b.o || 0));
  return TODO_SEED.map((t, i) => ({ id: "t" + String(i).padStart(3, "0"), text: t, done: false, o: i }));
}
function packingList() {
  const c = Store.col("packing");
  if (Object.keys(c).length) return Object.entries(c).map(([id, v]) => ({ id, ...v })).sort((a, b) => (a.o || 0) - (b.o || 0));
  const out = []; let n = 0;
  Object.entries(PACK_SEED).forEach(([cat, arr]) => arr.forEach(t => out.push({ id: "p" + String(n).padStart(3, "0"), cat, text: t, done: false, o: n++ })));
  return out;
}
