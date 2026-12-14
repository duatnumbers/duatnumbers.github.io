/* دليل أرقام الدعاة — منطق الصفحة */
(function () {
  "use strict";

  var I18N = {
    ar: {
      title: "دليل أرقام الدعاة",
      shortTitle: "دليل الدعاة",
      h1: "أرقام واتساب للدعوة إلى الله",
      tagline: "اختر اللغة أو ابحث بالاسم، ثم تواصل مباشرة على واتساب.",
      searchPh: "ابحث بالاسم أو الرقم أو اللغة",
      allLangs: "كل اللغات",
      allCountries: "كل البلدان",
      shown: "يظهر {a} من {b}",
      wa: "اضغط هنا للتواصل واتساب",
      more: "المزيد",
      none: "لا توجد نتائج مطابقة.",
      female: "نساء",
      clear: "مسح",
      stats: "{n} رقم · {l} لغة",
      noName: "بدون اسم",
      copy: "نسخ الرقم",
      copied: "تم النسخ",
      share: "مشاركة",
      shared: "تم النسخ للمشاركة",
      foot: "دليل أرقام الدعاة — للتواصل المباشر مع دعاة الجاليات."
    },
    en: {
      title: "Duat Numbers",
      shortTitle: "Duat Numbers",
      h1: "WhatsApp numbers of du'at calling people to Islam",
      tagline: "Choose a language or search by name, then message directly on WhatsApp.",
      searchPh: "Search by name, number or language",
      allLangs: "All languages",
      allCountries: "All countries",
      shown: "Showing {a} of {b}",
      wa: "Contact on WhatsApp",
      more: "Load more",
      none: "No matching results.",
      female: "Women",
      clear: "Clear",
      stats: "{n} numbers · {l} languages",
      noName: "Unnamed",
      copy: "Copy number",
      copied: "Copied",
      share: "Share",
      shared: "Copied to share",
      foot: "Duat Numbers — direct contact with du'at calling people to Islam."
    },
    ur: {
      title: "دعاۃ نمبرز ڈائریکٹری",
      shortTitle: "دعاۃ نمبرز",
      h1: "اللہ کی طرف دعوت کے لیے واٹس ایپ نمبرز",
      tagline: "زبان منتخب کریں یا نام سے تلاش کریں، پھر واٹس ایپ پر رابطہ کریں۔",
      searchPh: "نام، نمبر یا زبان سے تلاش کریں",
      allLangs: "تمام زبانیں",
      allCountries: "تمام ممالک",
      shown: "{b} میں سے {a} دکھائے جا رہے ہیں",
      wa: "واٹس ایپ پر رابطہ کریں",
      more: "مزید دکھائیں",
      none: "کوئی نتیجہ نہیں ملا۔",
      female: "خواتین",
      clear: "صاف کریں",
      stats: "{n} نمبر · {l} زبانیں",
      noName: "بغیر نام",
      copy: "نمبر کاپی کریں",
      copied: "کاپی ہو گیا",
      share: "شیئر کریں",
      shared: "شیئر کے لیے کاپی ہو گیا",
      foot: "دعاۃ نمبرز ڈائریکٹری — دعوتی مراکز سے براہِ راست رابطہ۔"
    }
  };

  var LANG_LABEL = {
    "الفلبينية": { en: "Filipino", ur: "فلپائنی" },
    "الأردية": { en: "Urdu", ur: "اردو" },
    "الهندية": { en: "Hindi", ur: "ہندی" },
    "البنغالية": { en: "Bengali", ur: "بنگالی" },
    "التاميلية": { en: "Tamil", ur: "تامل" },
    "النيبالية": { en: "Nepali", ur: "نیپالی" },
    "المالايالامية": { en: "Malayalam", ur: "ملیالم" },
    "السنهالية": { en: "Sinhala", ur: "سنہالی" },
    "البشتو": { en: "Pashto", ur: "پشتو" },
    "الأوزبكية": { en: "Uzbek", ur: "ازبک" },
    "الإندونيسية": { en: "Indonesian", ur: "انڈونیشیائی" },
    "التيلجو": { en: "Telugu", ur: "تیلگو" },
    "البنجابية": { en: "Punjabi", ur: "پنجابی" },
    "الصينية": { en: "Chinese", ur: "چینی" },
    "الفيتنامية": { en: "Vietnamese", ur: "ویتنامی" },
    "الفارسية": { en: "Persian", ur: "فارسی" },
    "الكشميرية": { en: "Kashmiri", ur: "کشمیری" },
    "الماليو": { en: "Dhivehi", ur: "مالدیوی" },
    "البورمية": { en: "Burmese", ur: "برمی" },
    "اليابانية": { en: "Japanese", ur: "جاپانی" },
    "الكنادية": { en: "Kannada", ur: "کنڑ" },
    "الأمهرية": { en: "Amharic", ur: "امہاری" },
    "السواحيلية": { en: "Swahili", ur: "سواحلی" },
    "اللوغندية": { en: "Luganda", ur: "لوگنڈا" },
    "الأورومية": { en: "Oromo", ur: "اورومو" },
    "الهوسا": { en: "Hausa", ur: "ہاؤسا" },
    "الصومالية": { en: "Somali", ur: "صومالی" },
    "التجرينية": { en: "Tigrinya", ur: "تگرینیا" },
    "الكريوندية": { en: "Kirundi", ur: "کیرونڈی" },
    "الإنجليزية": { en: "English", ur: "انگریزی" },
    "الفرنسية": { en: "French", ur: "فرانسیسی" },
    "الإسبانية": { en: "Spanish", ur: "ہسپانوی" },
    "الألمانية": { en: "German", ur: "جرمن" },
    "البرتغالية": { en: "Portuguese", ur: "پرتگالی" },
    "العربية": { en: "Arabic", ur: "عربی" },
    "خطوط عامة": { en: "General lines", ur: "عمومی لائنیں" }
  };

  var NAME_I18N = {
    "خط اللغات": { en: "Languages line", ur: "عمومی لائنز" }
  };

  var COUNTRY_LABEL = {
    "السعودية": { en: "Saudi Arabia", ur: "سعودی عرب" },
    "ألمانيا": { en: "Germany", ur: "جرمنی" },
    "كينيا": { en: "Kenya", ur: "کینیا" },
    "مصر": { en: "Egypt", ur: "مصر" },
    "الولايات المتحدة/كندا": { en: "USA / Canada", ur: "امریکہ / کینیڈا" },
    "بريطانيا": { en: "United Kingdom", ur: "برطانیہ" }
  };

  var PAGE = 48;
  var state = { lang: "ar", q: "", langF: "", countryF: "", shown: PAGE };
  var DATA = null, list = [], filtered = [], LANG_HUE = {};

  function t(key, vars) {
    var s = (I18N[state.lang] && I18N[state.lang][key]) || I18N.ar[key] || key;
    if (vars) for (var k in vars) s = s.replace("{" + k + "}", vars[k]);
    return s;
  }
  function langName(ar) {
    var m = LANG_LABEL[ar];
    if (!m) return ar;
    return state.lang === "ar" ? ar : (m[state.lang] || ar);
  }
  function personName(n) {
    var m = NAME_I18N[n];
    if (!m || state.lang === "ar") return n;
    return m[state.lang] || n;
  }
  function countryName(ar) {
    var m = COUNTRY_LABEL[ar];
    if (!m) return ar;
    return state.lang === "ar" ? ar : (m[state.lang] || ar);
  }

  function normText(s) {
    return (s || "")
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622]/g, "\u0627")
      .replace(/\u0629/g, "\u0647")
      .replace(/\u0649/g, "\u064A")
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }
  function digits(s) { return (s || "").replace(/\D/g, ""); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- language colours (stable, evenly spread) ---------- */
  function buildHues() {
    var i = 0;
    (DATA.langs || []).forEach(function (l) { LANG_HUE[l.ar] = (i * 137.508) % 360; i++; });
  }
  function langStyle(ar) {
    var h = LANG_HUE[ar];
    if (h === undefined) return "";
    h = Math.round(h);
    return "background:hsl(" + h + ",72%,90%);color:hsl(" + h + ",78%,17%);border-color:hsl(" + h + ",62%,60%)";
  }
  function langDot(ar) {
    var h = LANG_HUE[ar];
    if (h === undefined) return "";
    return "background:hsl(" + Math.round(h) + ",74%,44%)";
  }

  /* ---------- clipboard ---------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (err) {}
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(new Error("copy"));
    });
  }
  function flash(btn, label) {
    if (!btn._title) btn._title = btn.title;
    btn.title = label;
    btn.classList.add("done");
    clearTimeout(btn._t);
    btn._t = setTimeout(function () {
      btn.title = btn._title;
      btn.classList.remove("done");
    }, 1600);
  }

  /* ---------- filters ---------- */
  function langItems() {
    return (DATA.langs || []).filter(function (l) { return l.n > 0; }).map(function (l) {
      return { v: l.ar, label: langName(l.ar), n: l.n, dot: true };
    });
  }
  function countryItems() {
    var counts = {};
    DATA.people.forEach(function (p) { if (p.c) counts[p.c] = (counts[p.c] || 0) + 1; });
    return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })
      .map(function (c) { return { v: c, label: countryName(c), n: counts[c] }; });
  }

  function renderDD(id, field, allKey, items) {
    var dd = document.getElementById(id);
    if (!dd) return;
    var val = dd.querySelector(".dd-value");
    var menu = dd.querySelector(".dd-menu");
    var cur = state[field] || "";
    var allLabel = t(allKey);
    var curItem = null;
    items.forEach(function (i) { if (i.v === cur) curItem = i; });

    val.textContent = "";
    if (curItem) {
      val.classList.add("is-active");
      if (curItem.dot) {
        var d = el("span", "langdot");
        d.setAttribute("style", langDot(curItem.v));
        val.appendChild(d);
      }
      val.appendChild(document.createTextNode(curItem.label));
    } else {
      val.classList.remove("is-active");
      val.textContent = allLabel;
    }

    menu.textContent = "";
    function addItem(item) {
      var b = el("button", "dd-item" + ((item.v || "") === cur ? " on" : ""));
      b.type = "button";
      b.setAttribute("role", "option");
      b.setAttribute("aria-selected", (item.v || "") === cur ? "true" : "false");
      if (item.dot) {
        var dot = el("span", "langdot");
        dot.setAttribute("style", langDot(item.v));
        b.appendChild(dot);
      }
      b.appendChild(document.createTextNode(item.label));
      if (item.n != null) b.appendChild(el("span", "n", String(item.n)));
      b.addEventListener("click", function () {
        state[field] = item.v || "";
        state.shown = PAGE;
        closeAll();
        renderDD(id, field, allKey, items);
        render();
      });
      menu.appendChild(b);
    }
    addItem({ v: "", label: allLabel });
    items.forEach(addItem);
  }

  function renderFilters() {
    renderDD("ddLang", "langF", "allLangs", langItems());
    renderDD("ddCountry", "countryF", "allCountries", countryItems());
  }

  function closeAll() {
    document.querySelectorAll(".dd").forEach(function (dd) {
      dd.querySelector(".dd-menu").hidden = true;
      dd.querySelector(".dd-btn").setAttribute("aria-expanded", "false");
    });
  }
  function wireDD() {
    document.querySelectorAll(".dd").forEach(function (dd) {
      var btn = dd.querySelector(".dd-btn");
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        var open = dd.querySelector(".dd-menu").hidden;
        closeAll();
        if (open) {
          dd.querySelector(".dd-menu").hidden = false;
          btn.setAttribute("aria-expanded", "true");
        }
      });
    });
    document.addEventListener("click", closeAll);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeAll(); });
  }

  /* ---------- search ---------- */
  function indexPerson(p) {
    var parts = [p.n, (p.alt || []).join(" "), p.city, p.org, p.c];
    (p.l || []).forEach(function (l) {
      parts.push(l);
      var m = LANG_LABEL[l];
      if (m) parts.push(m.en, m.ur);
    });
    p._s = normText(parts.join(" "));
    p._d = digits(p.ph);
    return p;
  }

  function applyFilter() {
    var q = normText(state.q);
    var qd = digits(state.q);
    filtered = list.filter(function (p) {
      if (state.langF && (p.l || []).indexOf(state.langF) === -1) return false;
      if (state.countryF && p.c !== state.countryF) return false;
      if (!q) return true;
      if (p._s.indexOf(q) !== -1) return true;
      if (qd && p._d.indexOf(qd) !== -1) return true;
      return false;
    });
  }

  /* ---------- cards ---------- */
  var WA_ICON = '<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.83 9.83 0 0 0 12.04 2zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.22 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29z"/></svg>';
  var COPY_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>';
  var SHARE_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8 15.7 6.2M8.3 13.2l7.4 4.6"/></svg>';

  function card(p) {
    var a = el("article", "card");
    var who = el("div", "who");
    var nm = (p.n || "").trim();
    if (!nm || /^\(.*\)$/.test(nm)) nm = t("noName");
    else nm = personName(nm);
    who.appendChild(el("h3", null, nm));
    if (p.f) who.appendChild(el("span", "badge", t("female")));
    a.appendChild(who);

    var row = el("div", "numrow");
    var num = el("div", "num", p.d);
    num.setAttribute("dir", "ltr");
    row.appendChild(num);

    var copyBtn = el("button", "icon-btn");
    copyBtn.type = "button";
    copyBtn.title = t("copy");
    copyBtn.setAttribute("aria-label", t("copy") + " " + p.d);
    copyBtn.innerHTML = COPY_ICON;
    copyBtn.addEventListener("click", function () {
      copyText(p.ph).then(function () { flash(copyBtn, t("copied")); })
        .catch(function () { flash(copyBtn, "!"); });
    });
    row.appendChild(copyBtn);

    var shareBtn = el("button", "share-btn");
    shareBtn.type = "button";
    shareBtn.title = t("share");
    shareBtn.setAttribute("aria-label", t("share") + " " + nm);
    shareBtn.innerHTML = SHARE_ICON;
    shareBtn.addEventListener("click", function () {
      var text = nm + "\n" + p.d + "\nhttps://wa.me/" + digits(p.ph);
      if (navigator.share) {
        navigator.share({ title: nm, text: text }).catch(function () {});
      } else {
        copyText(text).then(function () { flash(shareBtn, t("shared")); })
          .catch(function () { flash(shareBtn, "!"); });
      }
    });
    row.appendChild(shareBtn);
    a.appendChild(row);

    if (p.l && p.l.length) {
      var langs = el("div", "langs");
      p.l.forEach(function (l) {
        var b = el("span", "langtag");
        b.setAttribute("style", langStyle(l));
        var dot = el("span", "langdot");
        dot.setAttribute("style", langDot(l));
        b.appendChild(dot);
        b.appendChild(document.createTextNode(langName(l)));
        langs.appendChild(b);
      });
      a.appendChild(langs);
    }

    var wa = el("a", "wa");
    wa.href = "https://wa.me/" + digits(p.ph);
    wa.target = "_blank";
    wa.rel = "noopener nofollow";
    wa.innerHTML = WA_ICON;
    wa.appendChild(document.createTextNode(" " + t("wa")));
    a.appendChild(wa);
    return a;
  }

  function render() {
    applyFilter();
    var box = document.getElementById("results");
    box.textContent = "";
    if (!filtered.length) {
      box.appendChild(el("p", "empty", t("none")));
      document.getElementById("shown").textContent = "";
      document.getElementById("more").hidden = true;
      return;
    }
    var frag = document.createDocumentFragment();
    filtered.slice(0, state.shown).forEach(function (p) { frag.appendChild(card(p)); });
    box.appendChild(frag);
    document.getElementById("shown").textContent = t("shown", { a: Math.min(state.shown, filtered.length), b: filtered.length });
    document.getElementById("more").hidden = filtered.length <= state.shown;
  }

  function renderStats() {
    document.getElementById("stats").textContent = t("stats", { n: DATA.people.length, l: DATA.meta.langs });
    document.querySelectorAll("[data-i18n]").forEach(function (n) {
      n.textContent = t(n.getAttribute("data-i18n"));
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (n) {
      n.setAttribute("placeholder", t(n.getAttribute("data-i18n-ph")));
    });
    var qc = document.getElementById("qClear");
    if (qc) qc.setAttribute("aria-label", t("clear"));
  }

  function setLang(lang) {
    state.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === "ar" || lang === "ur") ? "rtl" : "ltr";
    document.title = t("title");
    document.querySelectorAll(".lang-switch button").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-lang") === lang);
    });
    try { localStorage.setItem("duat_lang", lang); } catch (e) {}
    renderStats();
    renderFilters();
    render();
  }

  function init() {
    var saved = null;
    try { saved = localStorage.getItem("duat_lang"); } catch (e) {}
    if (saved && I18N[saved]) state.lang = saved;
    var qs = new URLSearchParams(location.search);
    if (qs.get("lang") && I18N[qs.get("lang")]) state.lang = qs.get("lang");
    if (qs.get("q")) state.q = qs.get("q");
    if (qs.get("l")) state.langF = qs.get("l");
    if (qs.get("c")) state.countryF = qs.get("c");

    fetch("data/daat.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("data"); return r.json(); })
      .then(function (d) {
        DATA = d;
        buildHues();
        list = d.people.map(indexPerson);

        var q = document.getElementById("q");
        var qc = document.getElementById("qClear");
        if (state.q) { q.value = state.q; qc.hidden = false; }
        q.addEventListener("input", function () {
          state.q = q.value;
          state.shown = PAGE;
          qc.hidden = !q.value;
          render();
        });
        qc.addEventListener("click", function () {
          q.value = ""; state.q = ""; qc.hidden = true; state.shown = PAGE; render(); q.focus();
        });
        document.getElementById("more").addEventListener("click", function () {
          state.shown += PAGE; render();
        });
        document.querySelectorAll(".lang-switch button").forEach(function (b) {
          b.addEventListener("click", function () { setLang(b.getAttribute("data-lang")); });
        });
        wireDD();
        setLang(state.lang);
      })
      .catch(function () {
        document.getElementById("results").innerHTML = '<p class="empty">تعذر تحميل البيانات.</p>';
      });
  }

  init();
})();
