/* لوحة التحكم — إدارة أرقام الدعاة
   كل الحفظ بيتم عن طريق Cloudflare Worker بباسورد واحد. مفيش توكن في الموقع. */
(function () {
  "use strict";

  var API = "https://duatnumbers-admin.tahfeez-dua.workers.dev";
  var TOKEN_KEY = "duat_tok";
  var PAGE = 40;

  var $ = function (id) { return document.getElementById(id); };
  var S = { token: null, DATA: null, shown: PAGE, sel: {}, editing: null, langs: null, groups: [] };

  /* ---------- helpers ---------- */
  function toast(text, isErr) {
    var t = $("toast");
    t.textContent = text;
    t.className = "toast show" + (isErr ? " err" : "");
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.className = "toast" + (isErr ? " err" : ""); }, 3200);
  }
  function msg(el, text, kind) {
    el.className = "msg " + (kind || "info");
    el.textContent = text;
  }
  function clearMsg(el) { el.className = "msg"; el.textContent = ""; }
  function openModal(id) { $(id).classList.remove("hidden"); document.body.style.overflow = "hidden"; }
  function closeModal(id) { $(id).classList.add("hidden"); document.body.style.overflow = ""; }
  function digits(s) { return String(s || "").replace(/\D/g, ""); }
  function esc(s) { return String(s == null ? "" : s); }
  function newId() { return "p" + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

  function show(view) {
    $("loginView").classList.toggle("hidden", view !== "login");
    $("appView").classList.toggle("hidden", view !== "app");
    $("logoutBtn").classList.toggle("hidden", view !== "app");
  }

  function tokenFresh(t) {
    if (!t) return false;
    var exp = parseInt(String(t).split(".")[0], 10);
    return !!exp && exp > Date.now();
  }
  function ls(k, v) {
    try {
      if (v === undefined) return sessionStorage.getItem(k);
      sessionStorage.setItem(k, v);
    } catch (e) { return null; }
  }

  function call(path, body) {
    var opts = { method: body ? "POST" : "GET", cache: "no-store", headers: {} };
    if (body) { opts.headers["Content-Type"] = "application/json"; opts.body = JSON.stringify(body); }
    return fetch(API + path, opts).then(function (r) {
      return r.text().then(function (txt) {
        var j = null;
        try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!r.ok) {
          var err = new Error((j && j.message) || ("مشكلة في الاتصال (" + r.status + ")"));
          err.status = r.status;
          throw err;
        }
        return j;
      });
    });
  }

  function display(e) {
    var d = digits(e);
    if (d.indexOf("966") === 0 && d.length === 12) return "+966 " + d.slice(3, 5) + " " + d.slice(5, 8) + " " + d.slice(8);
    if (d.indexOf("49") === 0 && d.length === 13) return "+49 " + d.slice(2, 5) + " " + d.slice(5, 9) + " " + d.slice(9);
    return String(e || "");
  }

  /* ---------- auth ---------- */
  function boot() {
    S.token = ls(TOKEN_KEY);
    if (tokenFresh(S.token)) { show("app"); loadData(); } else { show("login"); }
  }

  $("pwBtn").addEventListener("click", doLogin);
  $("pw").addEventListener("keydown", function (e) { if (e.key === "Enter") doLogin(); });

  function doLogin() {
    var pw = $("pw").value;
    if (!pw) return;
    msg($("pwMsg"), "بنتحقق...", "info");
    call("/login", { password: pw }).then(function (res) {
      S.token = res.token;
      ls(TOKEN_KEY, S.token);
      $("pw").value = "";
      clearMsg($("pwMsg"));
      show("app");
      loadData();
    }).catch(function (e) { msg($("pwMsg"), e.message, "err"); });
  }

  $("logoutBtn").addEventListener("click", function () {
    ls(TOKEN_KEY, "");
    S.token = null; S.DATA = null; S.sel = {};
    show("login");
  });

  function needLogin(e) {
    if (e && e.status === 401) {
      ls(TOKEN_KEY, "");
      S.token = null;
      show("login");
      msg($("pwMsg"), "الجلسة انتهت، اكتب الباسورد تاني.", "err");
      return true;
    }
    return false;
  }

  /* ---------- data ---------- */
  function loadData() {
    toast("بنحمّل البيانات...");
    call("/data").then(function (res) {
      S.DATA = res.data;
      if (!Array.isArray(S.DATA.langs)) S.DATA.langs = [];
      S.shown = PAGE;
      S.sel = {};
      buildFilters();
      render();
      toast("تم تحميل " + S.DATA.people.length + " رقم");
    }).catch(function (e) {
      if (needLogin(e)) return;
      toast("تعذر تحميل البيانات: " + e.message, true);
    });
  }

  function recompute() {
    var counts = {};
    S.DATA.people.forEach(function (p) {
      (p.l || []).forEach(function (l) { counts[l] = (counts[l] || 0) + 1; });
    });
    S.DATA.langs.forEach(function (l) { l.n = counts[l.ar] || 0; });
    S.DATA.meta = S.DATA.meta || {};
    S.DATA.meta.people = S.DATA.people.length;
    S.DATA.meta.numbers = S.DATA.people.length;
    S.DATA.meta.langs = S.DATA.langs.filter(function (l) { return l.n > 0; }).length;
    S.DATA.meta.updated = new Date().toISOString().slice(0, 10);
  }

  function persist(message) {
    recompute();
    var body = { data: S.DATA, message: message };
    if (tokenFresh(S.token)) body.token = S.token;
    return call("/save", body).then(function () {
      buildFilters();
      render();
      toast("تم الحفظ على الموقع ✓");
      return true;
    }).catch(function (e) {
      if (needLogin(e)) throw e;
      toast("مشكلة في الحفظ: " + e.message, true);
      throw e;
    });
  }

  /* ---------- filters + search ---------- */
  function buildFilters() {
    var fl = $("fLang"), fc = $("fCountry"), cur1 = fl.value, cur2 = fc.value;
    fl.textContent = "";
    fl.appendChild(new Option("كل اللغات", ""));
    S.DATA.langs.filter(function (l) { return l.n > 0; }).forEach(function (l) {
      fl.appendChild(new Option(l.ar + " (" + l.n + ")", l.ar));
    });
    fl.value = cur1 || "";

    var counts = {};
    S.DATA.people.forEach(function (p) { if (p.c) counts[p.c] = (counts[p.c] || 0) + 1; });
    fc.textContent = "";
    fc.appendChild(new Option("كل البلدان", ""));
    Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).forEach(function (c) {
      fc.appendChild(new Option(c + " (" + counts[c] + ")", c));
    });
    fc.value = cur2 || "";

    var dl = $("countryList");
    dl.textContent = "";
    Object.keys(counts).forEach(function (c) { var o = document.createElement("option"); o.value = c; dl.appendChild(o); });
  }

  function filtered() {
    var q = ($("q").value || "").trim().toLowerCase();
    var qd = digits(q);
    var lang = $("fLang").value, country = $("fCountry").value;
    return S.DATA.people.filter(function (p) {
      if (lang && (p.l || []).indexOf(lang) === -1) return false;
      if (country && p.c !== country) return false;
      if (!q) return true;
      if ((p.n || "").toLowerCase().indexOf(q) !== -1) return true;
      if ((p.ph || "").indexOf(q) !== -1) return true;
      if (qd && digits(p.ph).indexOf(qd) !== -1) return true;
      if ((p.org || "").toLowerCase().indexOf(q) !== -1) return true;
      if ((p.c || "").toLowerCase().indexOf(q) !== -1) return true;
      if ((p.city || "").toLowerCase().indexOf(q) !== -1) return true;
      var langs = p.l || [];
      for (var i = 0; i < langs.length; i++) if (String(langs[i]).toLowerCase().indexOf(q) !== -1) return true;
      return false;
    });
  }

  /* ---------- render ---------- */
  function render() {
    var rows = filtered();
    var list = $("list");
    list.textContent = "";
    $("statPeople").textContent = S.DATA.people.length;
    $("statLangs").textContent = S.DATA.langs.filter(function (l) { return l.n > 0; }).length;
    $("statShown").textContent = rows.length;

    var selCount = Object.keys(S.sel).length;
    $("selInfo").textContent = selCount ? (selCount + " محدد") : "مفيش تحديد";
    $("delSelBtn").classList.toggle("hidden", selCount === 0);
    $("selCount").textContent = selCount;
    $("selAll").checked = rows.length > 0 && rows.every(function (p) { return S.sel[p.id]; });

    if (!rows.length) {
      var e = document.createElement("div");
      e.className = "empty";
      e.textContent = "مفيش نتائج مطابقة. جرّب كلمة تانية.";
      list.appendChild(e);
      $("moreBtn").classList.add("hidden");
      return;
    }

    rows.slice(0, S.shown).forEach(function (p) { list.appendChild(card(p)); });
    $("moreBtn").classList.toggle("hidden", rows.length <= S.shown);
  }

  function card(p) {
    var el = document.createElement("div");
    el.className = "card" + (S.sel[p.id] ? " sel" : "");

    var cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = !!S.sel[p.id];
    cb.setAttribute("aria-label", "تحديد " + p.n);
    cb.addEventListener("change", function () {
      if (cb.checked) S.sel[p.id] = true; else delete S.sel[p.id];
      el.classList.toggle("sel", cb.checked);
      render();
    });

    var main = document.createElement("div");
    main.className = "card-main";
    var name = document.createElement("div");
    name.className = "card-name";
    var nm = document.createElement("span");
    nm.textContent = p.n || "(بدون اسم)";
    name.appendChild(nm);
    if (p.f) { var ft = document.createElement("span"); ft.className = "female-tag"; ft.textContent = "نساء"; name.appendChild(ft); }
    main.appendChild(name);

    var ph = document.createElement("div");
    ph.className = "card-phone";
    ph.textContent = p.d || p.ph || "";
    main.appendChild(ph);

    var metaBits = [p.c, p.city, p.org].filter(Boolean);
    if (metaBits.length) {
      var meta = document.createElement("div");
      meta.className = "card-meta";
      metaBits.forEach(function (b, i) {
        if (i) { var d = document.createElement("span"); d.className = "dot"; d.textContent = "•"; meta.appendChild(d); }
        var s = document.createElement("span"); s.textContent = b; meta.appendChild(s);
      });
      main.appendChild(meta);
    }

    if ((p.l || []).length) {
      var badges = document.createElement("div");
      badges.className = "badges";
      (p.l || []).forEach(function (l) {
        var b = document.createElement("span");
        b.className = "badge";
        b.textContent = l;
        badges.appendChild(b);
      });
      main.appendChild(badges);
    }

    var btn = document.createElement("button");
    btn.className = "btn btn-sm btn-soft";
    btn.textContent = "تعديل";
    btn.addEventListener("click", function () { openEdit(p); });

    el.appendChild(cb);
    el.appendChild(main);
    el.appendChild(btn);
    return el;
  }

  $("q").addEventListener("input", function () {
    S.shown = PAGE;
    $("qClear").classList.toggle("show", !!$("q").value);
    render();
  });
  $("qClear").addEventListener("click", function () {
    $("q").value = "";
    $("qClear").classList.remove("show");
    render();
  });
  $("fLang").addEventListener("change", function () { S.shown = PAGE; render(); });
  $("fCountry").addEventListener("change", function () { S.shown = PAGE; render(); });
  $("moreBtn").addEventListener("click", function () { S.shown += PAGE; render(); });

  $("selAll").addEventListener("change", function () {
    var rows = filtered();
    if ($("selAll").checked) rows.forEach(function (p) { S.sel[p.id] = true; });
    else S.sel = {};
    render();
  });

  $("delSelBtn").addEventListener("click", function () {
    var ids = Object.keys(S.sel);
    if (!ids.length) return;
    if (!confirm("تحذف " + ids.length + " رقم نهائيًا؟")) return;
    S.DATA.people = S.DATA.people.filter(function (p) { return !S.sel[p.id]; });
    S.sel = {};
    persist("حذف " + ids.length + " رقم من لوحة التحكم").then(function () {
      toast("تم حذف " + ids.length + " رقم");
    }).catch(function () { loadData(); });
  });

  /* ---------- edit / add ---------- */
  function buildLangPick(selected) {
    var box = $("langPick");
    box.textContent = "";
    S.DATA.langs.forEach(function (l) {
      var lab = document.createElement("label");
      lab.className = "chip" + ((selected || []).indexOf(l.ar) !== -1 ? " on" : "");
      var cb = document.createElement("input");
      cb.type = "checkbox";
      cb.value = l.ar;
      cb.checked = (selected || []).indexOf(l.ar) !== -1;
      cb.addEventListener("change", function () { lab.classList.toggle("on", cb.checked); });
      lab.appendChild(cb);
      lab.appendChild(document.createTextNode(l.ar));
      box.appendChild(lab);
    });
  }

  function openEdit(p) {
    S.editing = p || null;
    $("editTitle").textContent = p ? ("تعديل: " + (p.n || "")) : "إضافة رقم جديد";
    $("fName").value = p ? (p.n || "") : "";
    $("fPhone").value = p ? (p.ph || "") : "";
    $("eCountry").value = p ? (p.c || "") : "";
    $("fCity").value = p ? (p.city || "") : "";
    $("fOrg").value = p ? (p.org || "") : "";
    $("fFemale").checked = !!(p && p.f);
    buildLangPick(p ? (p.l || []) : []);
    $("delBtn").classList.toggle("hidden", !p);
    clearMsg($("editMsg"));
    openModal("editModal");
  }

  $("addBtn").addEventListener("click", function () { openEdit(null); });

  $("saveBtn").addEventListener("click", function () {
    var name = $("fName").value.trim();
    var phone = $("fPhone").value.replace(/\s/g, "");
    if (!name) return msg($("editMsg"), "الاسم مطلوب.", "err");
    if (!/^\+\d{8,15}$/.test(phone)) return msg($("editMsg"), "الرقم لازم بالصيغة الدولية: +9665xxxxxxxx", "err");
    var langs = Array.prototype.map.call($("langPick").querySelectorAll("input:checked"), function (cb) { return cb.value; });
    var rec = S.editing || { id: newId(), src: ["manual"], alt: [] };
    rec.n = name;
    rec.ph = phone;
    rec.d = display(phone);
    rec.c = $("eCountry").value.trim();
    rec.city = $("fCity").value.trim();
    rec.org = $("fOrg").value.trim();
    rec.f = $("fFemale").checked;
    rec.l = langs;
    if (!S.editing) S.DATA.people.unshift(rec);
    msg($("editMsg"), "بنحفظ...", "info");
    persist((S.editing ? "تعديل بيانات: " : "إضافة رقم: ") + name).then(function () {
      closeModal("editModal");
      toast(S.editing ? "تم تعديل البيانات ✓" : "تمت إضافة الرقم ✓");
    }).catch(function () {});
  });

  $("delBtn").addEventListener("click", function () {
    if (!S.editing) return;
    if (!confirm("تحذف «" + S.editing.n + "» نهائيًا؟")) return;
    var nm = S.editing.n;
    S.DATA.people = S.DATA.people.filter(function (p) { return p.id !== S.editing.id; });
    persist("حذف رقم: " + nm).then(function () {
      closeModal("editModal");
      toast("تم الحذف ✓");
    }).catch(function () {});
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) {
    b.addEventListener("click", function () { closeModal(b.getAttribute("data-close")); });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".modal"), function (m) {
    m.addEventListener("click", function (e) { if (e.target === m) closeModal(m.id); });
  });

  /* ---------- languages ---------- */
  $("langsBtn").addEventListener("click", function () {
    S.langs = S.DATA.langs.map(function (l) { return { ar: l.ar, grp: l.grp || "", n: l.n || 0, _orig: l.ar }; });
    S.groups = [];
    S.DATA.langs.forEach(function (l) { if (l.grp && S.groups.indexOf(l.grp) === -1) S.groups.push(l.grp); });
    renderLangs();
    clearMsg($("langMsg"));
    openModal("langModal");
  });

  function renderLangs() {
    var box = $("langList");
    box.textContent = "";
    S.langs.forEach(function (l, i) {
      var row = document.createElement("div");
      row.className = "lang-row";
      var inp = document.createElement("input");
      inp.type = "text";
      inp.value = l.ar;
      inp.setAttribute("aria-label", "اسم اللغة");
      inp.addEventListener("input", function () { l.ar = inp.value; });
      var pill = document.createElement("span");
      pill.className = "count-pill";
      pill.textContent = l.n + " رقم";
      var del = document.createElement("button");
      del.className = "btn btn-sm btn-danger";
      del.textContent = "حذف";
      del.disabled = l.n > 0;
      if (l.n > 0) del.title = "مش ممكن تحذف لغة فيها أرقام";
      del.addEventListener("click", function () {
        S.langs.splice(i, 1);
        renderLangs();
      });
      row.appendChild(inp);
      row.appendChild(pill);
      row.appendChild(del);
      box.appendChild(row);
    });

    var gsel = $("newLangGroup");
    gsel.textContent = "";
    S.groups.forEach(function (g) { gsel.appendChild(new Option(g, g)); });
    if (!S.groups.length) gsel.appendChild(new Option("لغات آسيا", "لغات آسيا"));
  }

  $("addLangBtn").addEventListener("click", function () {
    var name = $("newLangName").value.trim();
    if (!name) return msg($("langMsg"), "اكتب اسم اللغة.", "err");
    if (S.langs.some(function (l) { return l.ar.trim() === name; })) return msg($("langMsg"), "اللغة موجودة بالفعل.", "err");
    S.langs.push({ ar: name, grp: $("newLangGroup").value, n: 0, _orig: null });
    $("newLangName").value = "";
    clearMsg($("langMsg"));
    renderLangs();
    toast("اتضافت " + name + " — اضغط حفظ");
  });

  $("saveLangsBtn").addEventListener("click", function () {
    var map = {}, seen = {};
    for (var i = 0; i < S.langs.length; i++) {
      var l = S.langs[i], nm = (l.ar || "").trim();
      if (!nm) return msg($("langMsg"), "فيه لغة من غير اسم.", "err");
      if (seen[nm]) return msg($("langMsg"), "فيه اسم لغة مكرر: " + nm, "err");
      seen[nm] = 1;
      if (l._orig) map[l._orig] = nm;
    }
    S.DATA.people.forEach(function (p) {
      if (!p.l) return;
      var out = [];
      p.l.forEach(function (name) {
        var n = map[name] || name;
        if (out.indexOf(n) === -1) out.push(n);
      });
      p.l = out;
    });
    S.DATA.langs = S.langs.map(function (l) { return { ar: (l.ar || "").trim(), grp: l.grp || "", n: l.n || 0 }; });
    persist("تعديل أسماء اللغات من لوحة التحكم").then(function () {
      closeModal("langModal");
      toast("تم حفظ اللغات ✓");
    }).catch(function () {});
  });

  /* ---------- bulk add ---------- */
  $("bulkAddBtn").addEventListener("click", function () {
    $("bulkText").value = "";
    clearMsg($("bulkMsg"));
    var sel = $("bulkLang");
    sel.textContent = "";
    sel.appendChild(new Option("بدون لغة", ""));
    S.DATA.langs.forEach(function (l) { sel.appendChild(new Option(l.ar, l.ar)); });
    openModal("bulkModal");
  });

  $("bulkSaveBtn").addEventListener("click", function () {
    var raw = $("bulkText").value.split(/\r?\n/);
    var defLang = $("bulkLang").value;
    var added = 0, bad = 0, badLines = [];
    var known = S.DATA.langs.map(function (l) { return l.ar; });
    raw.forEach(function (line) {
      line = line.trim();
      if (!line) return;
      var parts = line.split(/\t|,|;|،/).map(function (s) { return s.trim(); });
      var name = parts[0] || "", phone = (parts[1] || "").replace(/\s/g, "");
      if (!name || !/^\+\d{8,15}$/.test(phone)) { bad++; badLines.push(line.slice(0, 40)); return; }
      var langs = [];
      if (parts[5]) {
        parts[5].split(/[\/،]+/).forEach(function (x) {
          x = x.trim();
          if (!x) return;
          if (known.indexOf(x) === -1) { known.push(x); S.DATA.langs.push({ ar: x, grp: S.groups[0] || "لغات آسيا", n: 0 }); }
          if (langs.indexOf(x) === -1) langs.push(x);
        });
      } else if (defLang) langs.push(defLang);
      S.DATA.people.unshift({
        id: newId(), n: name, ph: phone, d: display(phone),
        c: parts[2] || "", city: parts[3] || "", org: parts[4] || "",
        l: langs, f: false, src: ["manual"], alt: []
      });
      added++;
    });
    if (!added) return msg($("bulkMsg"), "مفيش سطور صالحة. اتأكد من الشكل: الاسم , +رقم دولي", "err");
    msg($("bulkMsg"), "بنحفظ " + added + " رقم...", "info");
    persist("إضافة " + added + " رقم من لوحة التحكم").then(function () {
      closeModal("bulkModal");
      toast("تمت إضافة " + added + " رقم" + (bad ? (" — و" + bad + " سطر مرفوض") : ""));
    }).catch(function () {});
  });

  boot();
})();
