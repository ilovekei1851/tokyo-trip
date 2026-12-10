/* ============================================================
   設定檔（只需要改這裡的兩段，其他不用動）
   ============================================================ */
window.TRIP_CONFIG = {
  /* 1) 即時同步（Firebase Realtime Database）
     不填 = 每台裝置各自儲存、不會同步。
     填好後：你和姊姊改的「預算 / 待辦 / 行李 / 當日共同備註」會即時同步，
     媽媽用網址打開就能看到最新內容。（設定步驟見 README 第 3 節） */
  firebase: {
    apiKey: "AIzaSyB_DWGzZGlDqAs_t6Y_ge2wYb9ZGbiBLQo",
    authDomain: "tokyo-trip-885e2.firebaseapp.com",
    databaseURL: "https://tokyo-trip-885e2-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "tokyo-trip-885e2",
    storageBucket: "tokyo-trip-885e2.firebasestorage.app",
    messagingSenderId: "966162559206",
    appId: "1:966162559206:web:16068be83266dddc260b27"
  },

  /* 2) 編輯密碼：只有輸入這組密碼的人才能修改「共用資料」。
     媽媽直接用網址打開 = 唯讀。請改成你和姊姊自己知道的密碼。 */
  editCode: "tokyo1220",

  /* 3) 旅程設定 */
  startISO: "2026-12-20T06:50:00+08:00",   // 倒數計時用（桃園起飛）
  defaultRate: 0.215                        // 1 日圓 = 幾元台幣
};
