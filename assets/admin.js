/* لوحة التحكم — تعديل الأرقام وحفظها على الموقع عن طريق Cloudflare Worker
   الباسورد واحد بس. التوكن السري (GitHub) محفوظ جوه الـWorker، مش في الموقع. */
(function () {
  "use strict";

  var API = "https://duatnumbers-admin.tahfeez-dua.workers.dev"; // بيتغير بعد نشر الـWorker
  var TOKEN_KEY = "duat_tok";

  var $ = function (id) { return document.getElementById(id); };
  var token = null, DATA = null, editing = null;

  function msg(el, text, kind) {
    el.className = "msg " + (kind || "info");
    el.textContent = text;
  }
  function hide(el) { el.className = "msg"; el.textContent = ""; }
  function show(which) {
    ["login", "editor"].forEach(function (id) {
      $(id).classList.toggle("hidden", id !== which);
    });
  }

  function ls(k, v) {
    try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; }
  }

  function tokenFresh(t) {
    if (!t) return false;
    var exp = parseInt(String(t).split(".")[0], 10);
    return !!exp && exp > Date.now();
  }

  function call(path, body) {
    var opts = { method: body ? "POST" : "GET", cache: "no-store", headers: {} };
    if (body) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    return fetch(API + path, opts).then(function (r) {
      return r.text().then(function (txt) {
        var j = null;
        try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!r.ok) {
          var err = new Error((j && j.message) || ("مشكلة في الاتصال (" + r.status + ")"));
          err.status = r.status;
          err.code = j && j.error;
          throw err;
        }
        return j;
      });
    });
  }

  /* ---------- boot ---------- */
  function boot() {
    token = ls(TOKEN_KEY);
    if (tokenFresh(token)) { openEditor(); } else { show("login"); }
  }

  /* ---------- login ---------- */
  $("pwBtn").addEventListener("click", function () {
    var pw = $("pw").value;
    if (!pw) return;
    msg($("pwMsg"), "بنتحقق...", "info");
    call("/login", { password: pw }).then(function (res) {
      token = res.token;
      ls(TOKEN_KEY, token);
      $("pw").value = "";
      hide($("pwMsg"));
      openEditor();
    }).catch(function (e) {
      msg($("pwMsg"), e.message, "err");
    });
  });
  $("pw").addEventListener("keydown", function (e) { if (e.key === "Enter") $("pwBtn").click(); });

  /* ---------- editor ---------- */
  function openEditor() {
    show("editor");
    loadData();
  }

  function loadData() {
    msg($("edMsg"), "بنحمّل البيانات...", "info");
    call("/data").then(function (res) {
      DATA = res.data;
      hide($("edMsg"));
      buildLangPick();
      buildCountryList();
      renderList();
    }).catch(function (e) {
      msg($("edMsg"), "تعذر تحميل البيانات: " + e.message, "err");
    });
  }

  function buildLangPick() {
    var box = $("langPick");
    box.textContent = "";
    (DATA.langs || []).forEach(function (l) {
      var lab = document.createElement("label");
      var cb = document.createElement("input");
      cb.type = "checkbox"; cb.value = l.ar; cb.style.width = "auto";
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(l.ar + " (" + (l.n || 0) + ")"));
      box.appendChild(lab);
    });
  }

  function buildCountryList() {
    var dl = $("countryList");
    dl.textContent = "";
    var seen = {};
    DATA.people.forEach(function (p) {
      if (p.c && !seen[p.c]) { seen[p.c] = 1; var o = document.createElement("option"); o.value = p.c; dl.appendChild(o); }
    });
  }

  function renderList() {
    var q = ($("search").value || "").trim();
    var box = $("list");
    box.textContent = "";
    var digits = q.replace(/\D/g, "");
    var rows = DATA.people.filter(function (p) {
      if (!q) return true;
      if (p.n.indexOf(q) !== -1 || p.ph.indexOf(q) !== -1) return true;
      return !!digits && p.ph.replace(/\D/g, "").indexOf(digits) !== -1;
    });
    $("count").textContent = DATA.people.length;
    rows.slice(0, 200).forEach(function (p) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "item";
      var left = document.createElement("b"); left.textContent = p.n;
      var right = document.createElement("span"); right.textContent = p.d;
      b.appendChild(left); b.appendChild(right);
      b.addEventListener("click", function () { edit(p); });
      box.appendChild(b);
    });
    if (!rows.length) { var e = document.createElement("div"); e.className = "item"; e.textContent = "لا نتائج"; box.appendChild(e); }
  }
  $("search").addEventListener("input", renderList);

  function edit(p) {
    editing = p;
    $("form").classList.remove("hidden");
    $("formTitle").textContent = "تعديل: " + p.n;
    $("fName").value = p.n || "";
    $("fPhone").value = p.ph || "";
    $("fCountry").value = p.c || "";
    $("fCity").value = p.city || "";
    $("fOrg").value = p.org || "";
    $("fFemale").checked = !!p.f;
    $("delBtn").classList.remove("hidden");
    Array.prototype.forEach.call($("langPick").querySelectorAll("input"), function (cb) {
      cb.checked = (p.l || []).indexOf(cb.value) !== -1;
    });
    $("form").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("newBtn").addEventListener("click", function () {
    editing = null;
    $("form").classList.remove("hidden");
    $("formTitle").textContent = "إضافة رقم جديد";
    $("form").reset();
    Array.prototype.forEach.call($("langPick").querySelectorAll("input"), function (cb) { cb.checked = false; });
    $("delBtn").classList.add("hidden");
    $("fName").focus();
  });
  $("cancelBtn").addEventListener("click", function () {
    $("form").classList.add("hidden");
    editing = null;
  });

  function recompute() {
    var counts = {};
    DATA.people.forEach(function (p) {
      (p.l || []).forEach(function (l) { counts[l] = (counts[l] || 0) + 1; });
    });
    (DATA.langs || []).forEach(function (l) { l.n = counts[l.ar] || 0; });
    DATA.meta.people = DATA.people.length;
    DATA.meta.numbers = DATA.people.length;
    DATA.meta.langs = (DATA.langs || []).filter(function (l) { return l.n > 0; }).length;
    DATA.meta.updated = new Date().toISOString().slice(0, 10);
  }

  function persist(message) {
    recompute();
    msg($("edMsg"), "بنحفظ على الموقع...", "info");
    var body = { data: DATA, message: message };
    if (tokenFresh(token)) { body.token = token; }
    return call("/save", body).then(function () {
      hide($("edMsg"));
      msg($("edMsg"), "تم الحفظ. الموقع هيتحدّث خلال دقيقة تقريبًا.", "ok");
      renderList();
      $("form").classList.add("hidden");
      editing = null;
    }).catch(function (e) {
      if (e.status === 401) {
        ls(TOKEN_KEY, "");
        token = null;
        show("login");
        msg($("pwMsg"), "الجلسة انتهت. اكتب الباسورد تاني.", "err");
        return;
      }
      msg($("edMsg"), "مشكلة في الحفظ: " + e.message, "err");
    });
  }

  $("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("fName").value.trim();
    var phone = $("fPhone").value.replace(/\s/g, "");
    if (!name) return msg($("edMsg"), "الاسم مطلوب.", "err");
    if (!/^\+\d{8,15}$/.test(phone)) return msg($("edMsg"), "الرقم لازم يكون بالصيغة الدولية: +9665xxxxxxxx", "err");
    var langs = Array.prototype.map.call($("langPick").querySelectorAll("input:checked"), function (cb) { return cb.value; });
    var rec = editing || { id: "p" + Date.now().toString(36), src: ["manual"], alt: [] };
    rec.n = name;
    rec.ph = phone;
    rec.d = display(phone);
    rec.c = $("fCountry").value.trim();
    rec.city = $("fCity").value.trim();
    rec.org = $("fOrg").value.trim();
    rec.f = $("fFemale").checked;
    rec.l = langs;
    if (!editing) DATA.people.unshift(rec);
    persist((editing ? "تعديل بيانات: " : "إضافة رقم: ") + name);
  });

  $("delBtn").addEventListener("click", function () {
    if (!editing) return;
    if (!confirm("تحذف «" + editing.n + "» نهائيًا؟")) return;
    var name = editing.n;
    DATA.people = DATA.people.filter(function (p) { return p.id !== editing.id; });
    persist("حذف رقم: " + name);
  });

  $("reloadBtn").addEventListener("click", loadData);

  $("logoutBtn").addEventListener("click", function () {
    ls(TOKEN_KEY, "");
    token = null;
    DATA = null;
    show("login");
  });

  function display(e) {
    var d = e.replace(/\D/g, "");
    if (d.indexOf("966") === 0 && d.length === 12) return "+966 " + d.slice(3, 5) + " " + d.slice(5, 8) + " " + d.slice(8);
    if (d.indexOf("49") === 0 && d.length === 13) return "+49 " + d.slice(2, 5) + " " + d.slice(5, 9) + " " + d.slice(9);
    return e;
  }

  boot();
})();
