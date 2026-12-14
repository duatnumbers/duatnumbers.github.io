/* لوحة التحكم — تعديل الأرقام وحفظها في الريبو عن طريق GitHub API */
(function () {
  "use strict";

  var OWNER = "duatnumbers";
  var REPO = "duatnumbers.github.io";
  var BRANCH = "main";
  var DATA_PATH = "data/daat.json";
  var ADMIN_PATH = "data/admin.json";
  var API = "https://api.github.com";

  var $ = function (id) { return document.getElementById(id); };
  var token = null, adminSha = null, dataSha = null, DATA = null, editing = null;

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function msg(el, text, kind) {
    el.className = "msg " + (kind || "info");
    el.textContent = text;
  }
  function hide(el) { el.className = "msg"; el.textContent = ""; }

  function b64encode(str) {
    var bytes = new TextEncoder().encode(str), bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64decode(b64) {
    var bin = atob((b64 || "").replace(/\s/g, "")), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function sha256(str) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(str)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ("0" + b.toString(16)).slice(-2);
      }).join("");
    });
  }

  function gh(path, opts) {
    opts = opts || {};
    var headers = {
      "Accept": "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    if (token) headers["Authorization"] = "Bearer " + token;
    if (opts.body) headers["Content-Type"] = "application/json";
    return fetch(API + path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store"
    }).then(function (r) {
      return r.text().then(function (txt) {
        var j = null;
        try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!r.ok) {
          var m = (j && j.message) || ("HTTP " + r.status);
          throw new Error(m);
        }
        return j;
      });
    });
  }

  function getFile(path) {
    return gh("/repos/" + OWNER + "/" + REPO + "/contents/" + path + "?ref=" + BRANCH).then(function (j) {
      return { sha: j.sha, text: b64decode(j.content) };
    });
  }
  function putFile(path, text, message, sha) {
    var body = { message: message, content: b64encode(text), branch: BRANCH };
    if (sha) body.sha = sha;
    return gh("/repos/" + OWNER + "/" + REPO + "/contents/" + path, { method: "PUT", body: body });
  }

  /* ---------- bootstrap ---------- */
  function boot() {
    token = ls("duat_token");
    fetch("data/admin.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (a) {
        if (!a || !a.pw) { show("setup"); return; }
        if (ls("duat_auth") === "1") { openEditor(); return; }
        show("login");
      })
      .catch(function () { show("setup"); });
  }
  function show(which) {
    ["setup", "login", "tokenBox", "editor"].forEach(function (id) {
      $(id).classList.toggle("hidden", id !== which);
    });
  }

  /* ---------- setup ---------- */
  $("suBtn").addEventListener("click", function () {
    var p1 = $("suPw").value, p2 = $("suPw2").value, tk = $("suToken").value.trim();
    if (p1.length < 8) return msg($("suMsg"), "كلمة السر لازم ٨ حروف على الأقل.", "err");
    if (p1 !== p2) return msg($("suMsg"), "كلمتا السر مش متطابقتين.", "err");
    if (!tk) return msg($("suMsg"), "لازم توكن GitHub.", "err");
    token = tk;
    msg($("suMsg"), "بنتأكد من التوكن...", "info");
    gh("/repos/" + OWNER + "/" + REPO).then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) throw new Error("التوكن مالوش صلاحية كتابة على الريبو.");
      return sha256(p1);
    }).then(function (hash) {
      var body = JSON.stringify({ pw: hash, updated: new Date().toISOString() }, null, 1);
      return getFile(ADMIN_PATH).then(function (f) { return f.sha; }).catch(function () { return undefined; })
        .then(function (sha) { return putFile(ADMIN_PATH, body, "إعداد كلمة سر لوحة التحكم", sha); });
    }).then(function () {
      ls("duat_token", tk); ls("duat_auth", "1");
      msg($("suMsg"), "تم الإعداد.", "ok");
      openEditor();
    }).catch(function (e) {
      msg($("suMsg"), "مشكلة: " + e.message, "err");
    });
  });

  /* ---------- login ---------- */
  $("pwBtn").addEventListener("click", function () {
    var pw = $("pw").value;
    if (!pw) return;
    msg($("pwMsg"), "بنتحقق...", "info");
    fetch("data/admin.json?v=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (a) {
        return sha256(pw).then(function (h) {
          if (h !== a.pw) throw new Error("كلمة السر غلط.");
          ls("duat_auth", "1");
          hide($("pwMsg"));
          openEditor();
        });
      })
      .catch(function (e) { msg($("pwMsg"), e.message, "err"); });
  });
  $("pw").addEventListener("keydown", function (e) { if (e.key === "Enter") $("pwBtn").click(); });

  /* ---------- token box ---------- */
  $("tkBtn").addEventListener("click", function () {
    var tk = $("tk").value.trim();
    if (!tk) return;
    token = tk;
    msg($("tkMsg"), "بنتأكد من التوكن...", "info");
    gh("/repos/" + OWNER + "/" + REPO).then(function (repo) {
      if (!repo.permissions || !repo.permissions.push) throw new Error("التوكن مالوش صلاحية كتابة على الريبو.");
      ls("duat_token", tk);
      hide($("tkMsg"));
      openEditor();
    }).catch(function (e) { msg($("tkMsg"), "مشكلة: " + e.message, "err"); });
  });

  /* ---------- editor ---------- */
  function openEditor() {
    if (!token) { show("tokenBox"); return; }
    show("editor");
    loadData();
  }

  function loadData() {
    msg($("edMsg"), "بنحمّل البيانات...", "info");
    getFile(DATA_PATH).then(function (f) {
      dataSha = f.sha;
      DATA = JSON.parse(f.text);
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
    var rows = DATA.people.filter(function (p) {
      if (!q) return true;
      return p.n.indexOf(q) !== -1 || p.ph.indexOf(q) !== -1 || (p.ph.replace(/\D/g, "").indexOf(q.replace(/\D/g, "")) !== -1 && q.replace(/\D/g, ""));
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
    var text = JSON.stringify(DATA);
    msg($("edMsg"), "بنحفظ في الريبو...", "info");
    // نتحقق إن الملف ما اتغيرش من مكان تاني
    return getFile(DATA_PATH).then(function (f) {
      if (f.sha !== dataSha) {
        throw new Error("الملف اتغيّر من مكان تاني. اضغط «تحديث من الريبو» وكرر التعديل.");
      }
      return putFile(DATA_PATH, text, message, dataSha);
    }).then(function (res) {
      dataSha = res.content.sha;
      hide($("edMsg"));
      msg($("edMsg"), "تم الحفظ. الموقع هيتحدّث خلال دقيقة تقريبًا.", "ok");
      renderList();
      $("form").classList.add("hidden");
      editing = null;
    }).catch(function (e) {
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
    DATA.people = DATA.people.filter(function (p) { return p.id !== editing.id; });
    persist("حذف رقم: " + editing.n);
  });

  $("reloadBtn").addEventListener("click", loadData);

  $("pwChangeBtn").addEventListener("click", function () {
    var p1 = prompt("كلمة السر الجديدة (٨ حروف على الأقل):");
    if (!p1) return;
    if (p1.length < 8) return alert("لازم ٨ حروف على الأقل.");
    var p2 = prompt("أكد كلمة السر الجديدة:");
    if (p1 !== p2) return alert("مش متطابقتين.");
    sha256(p1).then(function (h) {
      return getFile(ADMIN_PATH).then(function (f) {
        var body = JSON.stringify({ pw: h, updated: new Date().toISOString() }, null, 1);
        return putFile(ADMIN_PATH, body, "تغيير كلمة سر لوحة التحكم", f.sha);
      });
    }).then(function () { alert("تم تغيير كلمة السر."); })
      .catch(function (e) { alert("مشكلة: " + e.message); });
  });

  $("logoutBtn").addEventListener("click", function () {
    ls("duat_auth", "0");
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
