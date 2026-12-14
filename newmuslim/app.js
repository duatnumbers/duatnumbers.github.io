(function(){
  'use strict';
  var META=null, META_P=null;
  function $(s,r){return (r||document).querySelector(s);}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function fmtBytes(b){ if(!b) return ''; var u=['بايت','ك.ب','م.ب','ج.ب'],i=0,n=b; while(n>=1024&&i<u.length-1){n/=1024;i++;} return (i?n.toFixed(1):n)+' '+u[i]; }
  function toast(msg){ var t=$('#toast'); if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t);} t.textContent=msg; t.classList.add('show'); clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove('show');},2200); }
  function qp(k){ return new URLSearchParams(location.search).get(k); }

  var DATA_API='https://nme-api.pages.dev/api/data/';
  var APIFAIL=(location.search.indexOf('apifail=1')>=0);
  function dataJson(name){
    var u=DATA_API+name+(APIFAIL?'?down=1':'');
    return fetch(u,{cache:'no-store'}).then(function(r){
      if(!r.ok) throw new Error('api '+r.status);
      return r.json();
    }).catch(function(){
      return fetch(name,{cache:'no-cache'}).then(function(r){ if(!r.ok) throw new Error(name+' '+r.status); return r.json(); });
    });
  }
  function dirOf(s){ return /[\u0600-\u06FF]/.test(s||'')?'rtl':'ltr'; }
  function getLang(){ var l=qp('l')||localStorage.getItem('nme.lang')||'sw'; return l; }
  function setLang(l){ try{localStorage.setItem('nme.lang',l);}catch(e){} }
  function loadMeta(){
    if(META) return Promise.resolve(META);
    if(META_P) return META_P;
    META_P=dataJson('meta.json').then(function(m){ META=m; return m; });
    return META_P;
  }
  function fileById(m,id){ return (m.files||[]).filter(function(f){return f.id===id;})[0]; }
  function lessonById(m,id){ return (m.lessons||[]).filter(function(l){return l.id===id;})[0]; }
  function levelById(m,id){ return (m.levels||[]).filter(function(l){return l.id===id;})[0]; }
  var KIND_LABEL={pdf:'PDF',audio:'صوت',txt:'نص',docx:'Word',image:'صورة',archive:'أرشيف',file:'ملف'};
  var KIND_ICON={pdf:'PDF',audio:'MP3',txt:'TXT',docx:'DOC',image:'IMG',archive:'ZIP',file:'FILE'};

  /* ---------- body renderer: keep the source text, only light markdown ---------- */

  /* ---------- glyph safety: replace characters the device cannot render ---------- */
  var __gc={};
  function glyphOK(ch){
    if(__gc[ch]!==undefined) return __gc[ch];
    var ok=true;
    try{
      var cv=document.createElement('canvas'); var cx=cv.getContext('2d');
      cx.font='28px sans-serif';
      var w=cx.measureText(ch).width;
      var wn=cx.measureText('\uFFFF').width;
      var wp=cx.measureText('\uE000').width;
      if(w===0) ok=false;
      else if(w===wn && w===wp) ok=false;
    }catch(e){ ok=true; }
    __gc[ch]=ok; return ok;
  }
  function deTofu(t){
    if(!t) return t;
    var out='';
    for(var i=0;i<t.length;i++){
      var cp=t.codePointAt(i);
      var ch=String.fromCodePoint(cp);
      if(cp>0xFFFF) i++;
      if(cp<0x2100 || cp===0x200D || cp===0xFE0F || cp===0x20E3){ out+=ch; continue; }
      out += glyphOK(ch)?ch:'\u2022';
    }
    return out;
  }
  function renderBody(text){
    var t=esc(deTofu(text||''));
    t=t.replace(/^#{1,6}\s*(.+)$/gm,'<strong>$1</strong>');
    t=t.replace(/\*\*([^*\n]{1,200})\*\*/g,'<strong>$1</strong>');
    return t;
  }

  function shareUrl(url,title){
    if(navigator.share){ navigator.share({title:title||'',url:url}).catch(function(){}); }
    else { fallbackCopy(url); }
  }
  function shareFileLink(url,name){
    if(navigator.canShare){ 
      fetch(url,{mode:'cors'}).then(function(r){return r.blob();}).then(function(b){
        var f=new File([b],name||'file',{type:b.type});
        if(navigator.canShare({files:[f]})) return navigator.share({files:[f],title:name});
        throw new Error('nofileshare');
      }).catch(function(){ shareUrl(url,name); });
      return;
    }
    shareUrl(url,name);
  }
  function fallbackCopy(txt){
    var ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand('copy'); toast('تم النسخ'); }catch(e){ toast('تعذّر النسخ'); }
    document.body.removeChild(ta);
  }
  function saveFile(url,name){
    toast('بدأ التنزيل…');
    fetch(url,{mode:'cors'}).then(function(r){ if(!r.ok) throw new Error('http'); return r.blob(); })
      .then(function(b){
        var a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name||'file';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function(){URL.revokeObjectURL(a.href);},8000);
      }).catch(function(){ window.open(url,'_blank'); });
  }
  document.addEventListener('click',function(e){
    var sh=e.target.closest?e.target.closest('[data-share-file]'):null;
    if(sh){ e.preventDefault(); shareFileLink(sh.getAttribute('data-share-file'), sh.getAttribute('data-share-name')||''); return; }
    var el=e.target.closest?e.target.closest('[data-dl]'):null;
    if(!el) return;
    e.preventDefault(); saveFile(el.getAttribute('data-dl'), el.getAttribute('data-name')||'');
  });


  function META_LANG_LABEL(code){
    var m={sw:'SW',fr:'FR',pt:'PT'}; return m[code]||code.toUpperCase();
  }
  function openLangSheet(){
    loadMeta().then(function(m){
      var cur=getLang();
      var wrap=document.createElement('div'); wrap.className='sheet-wrap'; wrap.id='nmeLangSheet';
      var items=(m.languages||[]).filter(function(l){return l.enabled!==false;}).map(function(l){
        return '<button class="langrow'+(l.id===cur?' on':'')+'" data-pick="'+esc(l.id)+'"><span class="lname">'+esc(l.name)+'</span><span class="lar">'+esc(l.name_ar||'')+'</span>'+(l.id===cur?'<span class="chk">✓</span>':'')+'</button>';
      }).join('');
      wrap.innerHTML='<div class="sheet-bg"></div><div class="sheet" role="dialog" aria-label="اختيار اللغة">'+
        '<div class="sheet-head"><strong>اختر لغة المنهج</strong><button class="iconbtn" id="closeLang" aria-label="إغلاق">✕</button></div>'+
        '<div class="langlist">'+items+'</div></div>';
      document.body.appendChild(wrap);
      wrap.querySelector('.sheet-bg').addEventListener('click',function(){wrap.remove();});
      wrap.querySelector('#closeLang').addEventListener('click',function(){wrap.remove();});
      [].forEach.call(wrap.querySelectorAll('[data-pick]'),function(b){
        b.addEventListener('click',function(){ switchLang(b.getAttribute('data-pick')); });
      });
    });
  }
  function switchLang(code){
    var cur=getLang(); if(code===cur){ var w=document.getElementById('nmeLangSheet'); if(w) w.remove(); return; }
    setLang(code);
    var page=document.body.getAttribute('data-page');
    if(page==='lesson'){
      var id=qp('id');
      loadMeta().then(function(m){
        var l=id?lessonById(m,id):null;
        var target=l?(m.lessons||[]).filter(function(x){return x.lang===code&&x.num===l.num;})[0]:null;
        if(target){ location.href='lesson.html?l='+encodeURIComponent(code)+'&id='+encodeURIComponent(target.id); }
        else{
          var last=localStorage.getItem('nme.last.'+code);
          location.href=last?('lesson.html?l='+encodeURIComponent(code)+'&id='+encodeURIComponent(last)):('curriculum.html?l='+encodeURIComponent(code));
        }
      });
      return;
    }
    location.href='curriculum.html?l='+encodeURIComponent(code);
  }

  /* ---------- offline audio (IndexedDB) ---------- */
  var IDB_P=null;
  function idbOpen(){
    if(IDB_P) return IDB_P;
    IDB_P=new Promise(function(res,rej){
      var r=indexedDB.open('nme-offline',1);
      r.onupgradeneeded=function(){ r.result.createObjectStore('files'); };
      r.onsuccess=function(){ res(r.result); };
      r.onerror=function(){ rej(r.error); };
    });
    return IDB_P;
  }
  function idbGet(k){ return idbOpen().then(function(db){ return new Promise(function(res){ try{ var t=db.transaction('files','readonly').objectStore('files').get(k); t.onsuccess=function(){res(t.result||null);}; t.onerror=function(){res(null);}; }catch(e){ res(null); } }); }); }
  function idbPut(k,v){ return idbOpen().then(function(db){ return new Promise(function(res){ try{ var t=db.transaction('files','readwrite').objectStore('files').put(v,k); t.onsuccess=function(){res(true);}; t.onerror=function(){res(false);}; }catch(e){ res(false); } }); }); }
  function markOffline(a,label){
    var card=a.closest? (a.closest('.audiocard')||a.closest('li')) : null; if(!card) return;
    var b=card.querySelector('[data-offline]');
    if(b){ b.textContent=label||'محفوظ ✓ يشتغل بدون إنترنت'; b.disabled=true; b.classList.add('on'); }
  }
  function wireOfflineAudio(root){
    var list=(root||document).querySelectorAll('audio.audio');
    [].forEach.call(list,function(a){
      var src=a.getAttribute('src')||a.src; if(!src||src.indexOf('blob:')===0) return;
      a.setAttribute('data-src',src);
      idbGet(src).then(function(blob){
        if(blob){ try{ a.src=URL.createObjectURL(blob); }catch(e){} markOffline(a); }
      });
      var card=a.closest('.audiocard')||a.closest('li')||a.parentNode;
      if(!card||card.querySelector('[data-offline]')) return;
      var b=document.createElement('button'); b.type='button'; b.className='btn'; b.setAttribute('data-offline',src);
      b.textContent='حفظ للاستخدام بدون إنترنت';
      var bar=card.querySelector('.toolbar')||card; bar.appendChild(b);
      b.addEventListener('click',function(){
        b.disabled=true; b.textContent='جارٍ الحفظ…';
        fetch(src,{mode:'cors'}).then(function(r){ if(!r.ok) throw new Error('http'); return r.blob(); })
          .then(function(bl){ return idbPut(src,bl); })
          .then(function(ok){ if(ok){ b.textContent='محفوظ ✓ يشتغل بدون إنترنت'; b.classList.add('on'); a.src=src; } else { b.textContent='تعذّر الحفظ'; b.disabled=false; } })
          .catch(function(){ b.textContent='تعذّر الحفظ'; b.disabled=false; });
      });
    });
  }

  /* ---------- shared header/footer ---------- */
  function mountChrome(active){
    var bar=document.createElement('div'); bar.className='topbar';
    var lang=getLang();
    bar.innerHTML='<div class="wrap inner">'+
      '<a class="brand" href="index.html"><span class="mark">☾</span><span>منصة تعليم المسلم الجديد</span></a>'+
      '<span class="spacer"></span>'+
      '<button class="iconbtn langbtn" id="langBtn" type="button" title="تغيير اللغة" aria-label="تغيير اللغة"><span>'+(META_LANG_LABEL(lang))+'</span></button>'+
      '<a class="iconbtn" href="search.html?l='+esc(lang)+'" title="بحث" aria-label="بحث"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></a>'+
      '<a class="iconbtn" href="curriculum.html?l='+esc(lang)+'" title="فهرس المنهج" aria-label="فهرس المنهج"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></a>'+
      '<button class="iconbtn" id="setBtn" type="button" title="الإعدادات" aria-label="الإعدادات"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg></button>'+
      '</div>';
    document.body.insertBefore(bar,document.body.firstChild);
    var sb=document.getElementById('setBtn'); if(sb) sb.addEventListener('click',openSettings);
    var lb=document.getElementById('langBtn'); if(lb) lb.addEventListener('click',openLangSheet);
    if(!$('footer.site')){
      var f=document.createElement('footer'); f.className='site';
      f.innerHTML='<div class="wrap">المحتوى مُستورد من قنوات المصدر كما هو، دون تغيير في الترتيب أو النص. '+
        '<a href="admin.html">لوحة التحكم</a></div>';
      document.body.appendChild(f);
    }
  }

  var INSTALL_EVT=null;
  window.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); INSTALL_EVT=e; var b=document.getElementById('installBtn'); if(b){b.disabled=false;b.textContent='ثبّت التطبيق على الجهاز';} });

  function openSettings(){
    var sh=document.getElementById('nmeSettings'); if(sh){ sh.hidden=false; return; }
    sh=document.createElement('div'); sh.id='nmeSettings'; sh.className='sheet-wrap';
    sh.innerHTML='<div class="sheet-bg"></div><div class="sheet" role="dialog" aria-label="الإعدادات">'+
      '<div class="sheet-head"><strong>الإعدادات</strong><button class="iconbtn" id="closeSet" aria-label="إغلاق">✕</button></div>'+
      '<label class="f">اللغة الافتراضية (يفتح بها الموقع في كل مرة)</label>'+
      '<select id="defLang" class="sel"></select>'+
      '<div class="sheetrow"><button class="btn primary" id="installBtn" disabled>التطبيق غير جاهز للتثبيت بعد</button></div>'+
      '<div class="sheetrow muted" id="offlineState">…</div>'+
      '<div class="sheetrow"><a class="btn" href="audio.html">قائمة الصوتيات</a><a class="btn" href="curriculum.html">الفهرس</a></div>'+
      '</div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet-bg').addEventListener('click',function(){sh.hidden=true;});
    sh.querySelector('#closeSet').addEventListener('click',function(){sh.hidden=true;});
    sh.querySelector('#installBtn').addEventListener('click',function(){
      if(!INSTALL_EVT){ return; }
      INSTALL_EVT.prompt(); INSTALL_EVT=null;
      this.textContent='تم إرسال طلب التثبيت';
    });
    loadMeta().then(function(m){
      var sel=sh.querySelector('#defLang'); sel.innerHTML='';
      (m.languages||[]).filter(function(l){return l.enabled;}).forEach(function(l){
        var o=document.createElement('option'); o.value=l.id; o.textContent=l.name+' — '+l.name_ar; sel.appendChild(o);
      });
      sel.value=localStorage.getItem('nme.defaultLang')||getLang();
      sel.addEventListener('change',function(){ localStorage.setItem('nme.defaultLang',sel.value); setLang(sel.value); toast('تم حفظ اللغة الافتراضية'); });
    });
    updateOfflineState();
  }
  function updateOfflineState(){
    var el=document.getElementById('offlineState'); if(!el) return;
    var online=navigator.onLine;
    var sw=(navigator.serviceWorker&&navigator.serviceWorker.controller)?'مفعّل':'قيد التهيئة';
    el.textContent=(online?'متصل بالإنترنت':'غير متصل — تعمل من النسخة المحفوظة')+' · التخزين المحلي: '+sw;
  }
  window.addEventListener('online',updateOfflineState);
  window.addEventListener('offline',updateOfflineState);

  function boot(){
    var dl=localStorage.getItem('nme.defaultLang');
    var lg=localStorage.getItem('nme.lang')||dl;
    if(document.body.getAttribute('data-page')==='home' && !qp('stay')){
      var last=lg?localStorage.getItem('nme.last.'+lg):null;
      if(last){ location.replace('lesson.html?l='+encodeURIComponent(lg)+'&id='+encodeURIComponent(last)); return true; }
      if(dl){ location.replace('curriculum.html?l='+encodeURIComponent(dl)); return true; }
    }
    return false;
  }
  if('serviceWorker' in navigator){ window.addEventListener('load',function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); }); }

  /* ---------- home: language picker ---------- */
  function initHome(){
    mountChrome('home');
    loadMeta().then(function(m){
      var g=$('#langs'); g.innerHTML='';
      var langs=(m.languages||[]).filter(function(l){return l.enabled;}).sort(function(a,b){return a.order-b.order;});
      if(!langs.length){ g.innerHTML='<div class="empty">لا توجد لغة مفعّلة بعد.</div>'; return; }
      langs.forEach(function(l){
        var st=(m.stats||{});
        var a=document.createElement('a'); a.className='langcard'; a.href='curriculum.html?l='+encodeURIComponent(l.id);
        a.innerHTML='<span class="flag">'+esc((l.code||l.id).toUpperCase().slice(0,2))+'</span>'+
          '<span><span class="t">'+esc(l.name)+'</span><br><span class="s">'+esc(l.name_ar)+' · '+
          (m.levels.filter(function(x){return x.lang===l.id;}).length)+' مستويات · '+
          (m.lessons.filter(function(x){return x.lang===l.id;}).length)+' درسًا</span></span>';
        g.appendChild(a);
      });
      var s=$('#stats');
      if(s){ s.innerHTML=
        '<div class="stat"><b>'+m.stats.lessons+'</b><span>درسًا مستوردًا</span></div>'+
        '<div class="stat"><b>'+m.stats.levels+'</b><span>مستويات</span></div>'+
        '<div class="stat"><b>'+m.stats.files+'</b><span>ملفًا مرتبطًا</span></div>'+
        '<div class="stat"><b>'+m.stats.chars.toLocaleString('ar-EG')+'</b><span>حرفًا من المصدر</span></div>';
      }
    }).catch(function(e){ $('#langs').innerHTML='<div class="empty">تعذّر تحميل البيانات: '+esc(e.message)+'</div>'; });
  }

  /* ---------- curriculum ---------- */
  function initCurriculum(){
    var lang=getLang(); setLang(lang);
    mountChrome('curriculum');
    loadMeta().then(function(m){
      var L=(m.languages||[]).filter(function(x){return x.id===lang;})[0];
      if(!L){ $('#levels').innerHTML='<div class="empty">هذه اللغة غير مفعّلة.</div>'; return; }
      $('#langname').textContent=L.name+' — '+L.name_ar;
      document.title='فهرس '+L.name+' | منصة تعليم المسلم الجديد';
      var levels=(m.levels||[]).filter(function(x){return x.lang===lang && !x.hidden;}).sort(function(a,b){return a.order-b.order;});
      var box=$('#levels'); box.innerHTML='';
      if(!levels.length){ box.innerHTML='<div class="empty">لا يوجد منهج منشور لهذه اللغة بعد.</div>'; return; }
      levels.forEach(function(lv,idx){
        var d=document.createElement('details'); d.className='level card'; if(idx===0) d.open=true;
        var ls=(lv.lessons||[]).map(function(id){return lessonById(m,id);}).filter(Boolean);
        var memos=(lv.memos||[]).map(function(id){return fileById(m,id);}).filter(Boolean);
        var qs=(lv.questions||[]).map(function(id){return fileById(m,id);}).filter(Boolean);
        var h='<summary><span class="num">'+lv.num+'</span><span>'+esc(lv.title)+'</span>'+
              '<span class="cnt">'+ls.length+' درسًا</span></summary>';
        h+='<ul class="lessonlist">';
        ls.forEach(function(l){
          var nf=(l.files||[]).length;
          h+='<li><a href="lesson.html?l='+esc(lang)+'&id='+encodeURIComponent(l.id)+'">'+
             '<span class="n">'+l.num+'</span><span class="tt" dir="auto">'+esc(l.title)+'</span>'+
             '<span class="meta">'+(nf?'<span class="badge gray">'+nf+' ملف</span>':'')+'</span></a></li>';
        });
        h+='</ul>';
        var vids=(lv.videos||[]).map(function(id){return fileById(m,id);}).filter(Boolean);
        if(vids.length){
          h+='<div class="subhead"><span>فيديوهات تعليمية</span><span class="line"></span></div><ul class="lessonlist">';
          vids.forEach(function(f){
            h+='<li><a href="'+esc(f.url||f.source)+'" target="_blank" rel="noopener">'+
               '<span class="n">فيديو</span><span class="tt" dir="auto">'+esc(f.name)+'</span>'+
               '<span class="meta"><span class="badge gray">'+(f.bytes?Math.round(f.bytes/1048576)+' م.ب':'فيديو')+'</span></span></a></li>';
          });
          h+='</ul>';
        }
        if(memos.length||qs.length){
          h+='<div class="subhead"><span>مذكرات المستوى وأسئلته</span><span class="line"></span></div><ul class="lessonlist">';
          memos.concat(qs).forEach(function(f){
            h+='<li><a href="'+esc(f.url||f.source)+'" target="_blank" rel="noopener">'+
               '<span class="n">'+(f.role==='memo'?'مذ':'س')+'</span><span class="tt" dir="auto">'+esc(f.name)+'</span>'+
               '<span class="meta"><span class="badge gray">'+(KIND_LABEL[f.kind]||'ملف')+'</span></span></a></li>';
          });
          h+='</ul>';
        }
        d.innerHTML=h; box.appendChild(d);
      });
      var st=$('#cstats'); if(st) st.textContent=levels.length+' مستويات · '+
        (m.lessons||[]).filter(function(x){return x.lang===lang;}).length+' درسًا · '+
        (m.files||[]).filter(function(f){return f.url && (f.lang||'sw')===lang;}).length+' ملفًا مستضافًا على المنصة';
    }).catch(function(e){ $('#levels').innerHTML='<div class="empty">تعذّر تحميل الفهرس: '+esc(e.message)+'</div>'; });
  }

  /* ---------- lesson page ---------- */
  function initLesson(){
    var lang=getLang(); setLang(lang);
    mountChrome('lesson');
    var id=qp('id');
    if(id){ try{ localStorage.setItem('nme.last.'+lang,id); }catch(e){} }
    if(!id){ $('#main').innerHTML='<div class="empty">لم يُحدَّد الدرس.</div>'; return; }
    loadMeta().then(function(m){
      var l=lessonById(m,id);
      if(!l){ $('#main').innerHTML='<div class="empty">هذا الدرس غير موجود.</div>'; return; }
      var lv=(m.levels||[]).filter(function(x){return x.lang===l.lang&&x.num===l.level;})[0];
      if(lv&&lv.hidden){ document.getElementById('main').innerHTML='<div class="empty">هذا القسم مخفي حاليًا.</div>'; return; }
      document.title=l.title+' | منصة تعليم المسلم الجديد';
      var order=[]; (m.levels||[]).filter(function(x){return x.lang===lang;}).sort(function(a,b){return a.order-b.order;}).forEach(function(lv){ (lv.lessons||[]).forEach(function(id){order.push(id);}); });
      var all=order.map(function(x){return lessonById(m,x);}).filter(Boolean);
      if(!all.length) all=(m.lessons||[]).filter(function(x){return x.lang===lang;}).sort(function(a,b){return a.num-b.num;});
      var i=all.map(function(x){return x.id;}).indexOf(id);
      var prev=all[i-1], next=all[i+1];
      $('#crumbs').innerHTML='<a href="index.html">الرئيسية</a> / <a href="curriculum.html?l='+esc(lang)+'">الفهرس</a> / '+esc(lv?lv.title:'');
      $('#ltitle').textContent=l.title;
      $('#lmeta').innerHTML='<span class="badge">الدرس '+l.num+(lv?' — '+esc(lv.title):'')+'</span>';
      $('#lsource').href=l.source;
      var files=(l.files||[]).map(function(fid){return fileById(m,fid);}).filter(Boolean);
      var audio=files.filter(function(f){return f.kind==='audio';});
      var others=files.filter(function(f){return f.kind!=='audio';});
      var ab=$('#audio');
      if(audio.length){
        var ai=0;
        ab.innerHTML=audio.map(function(f){
          ai++;
          var lab='صوتية الدرس '+l.num+(ai>1?' ('+ai+')':'');
          if(f.url) return '<div class="card pad audiocard" style="margin-bottom:10px"><div class="audiotitle">'+esc(lab)+'</div>'+
            '<audio class="audio" controls preload="metadata" src="'+esc(f.url)+'"></audio>'+
            '<div class="toolbar" style="margin:10px 0 0"><a class="btn primary" href="'+esc(f.url)+'" data-dl="'+esc(f.url)+'" data-name="'+esc(f.file_name||'audio.mp3')+'">تنزيل الصوتية</a>'+
            '<button class="btn" data-share-file="'+esc(f.url)+'" data-share-name="'+esc(f.file_name||'audio.mp3')+'">مشاركة الصوتية</button></div></div>';
          return '<div class="card pad" style="margin-bottom:10px"><div class="muted">'+esc(f.name)+'</div>'+
            '<div class="notice">التسجيل موجود في المصدر ولم يُنسخ إلى المنصة بعد. '+
            '<a href="'+esc(f.source)+'" target="_blank" rel="noopener">فتح في تيليجرام</a></div></div>';
        }).join('');
      } else ab.innerHTML='';
      var fb=$('#files');
      if(others.length){
        var vids=others.filter(function(f){return f.kind==='video'&&f.url;});
        var rest=others.filter(function(f){return f.kind!=='video';});
        var vh=vids.map(function(f){
          return '<div class="card pad" style="margin-bottom:10px"><div class="muted" dir="auto">'+esc(f.name)+'</div>'+
            '<video class="audio" controls preload="none" playsinline src="'+esc(f.url)+'"></video>'+
            '<div class="toolbar" style="margin:10px 0 0"><a class="btn primary" href="'+esc(f.url)+'" data-dl="'+esc(f.url)+'" data-name="'+esc(f.file_name||f.name)+'">تنزيل الفيديو</a>'+
            '<button class="btn" data-share-file="'+esc(f.url)+'" data-share-name="'+esc(f.file_name||f.name)+'">مشاركة الفيديو</button></div></div>';
        }).join('');
        fb.innerHTML='<h2>المرفقات</h2>'+vh+'<ul class="files">'+rest.map(function(f){
          var has=f.url;
          var label=(KIND_LABEL[f.kind]||'ملف')+(f.bytes?' · '+fmtBytes(f.bytes):'');
          if(!has) return '<li class="fileitem"><span class="ic">'+(KIND_ICON[f.kind]||'FILE')+'</span>'+
            '<span class="fn"><span class="nm" dir="'+dirOf(f.name)+'">'+esc(f.name)+'</span><span class="mt">'+label+'</span></span>'+
            '<a class="btn sm" href="'+esc(f.source)+'" target="_blank" rel="noopener">المصدر</a></li>';
          var open=(f.kind==='pdf'||f.kind==='image')?('<a class="btn sm" href="'+esc(f.url)+'" target="_blank" rel="noopener">فتح</a>'):'';
          return '<li class="fileitem"><span class="ic">'+(KIND_ICON[f.kind]||'FILE')+'</span>'+
            '<span class="fn"><span class="nm" dir="'+dirOf(f.name)+'">'+esc(f.name)+'</span><span class="mt">'+label+'</span></span>'+
            open+'<button class="btn sm" data-share-file="'+esc(f.url)+'" data-share-name="'+esc(f.file_name||f.name)+'">مشاركة</button>'+
            '<a class="btn sm primary" href="'+esc(f.url)+'" data-dl="'+esc(f.url)+'" data-name="'+esc(f.file_name||f.name)+'">تنزيل</a></li>';
        }).join('')+'</ul>';
      } else fb.innerHTML='';
      $('#pager').innerHTML=
        (prev?'<a class="prev" href="lesson.html?l='+esc(lang)+'&id='+encodeURIComponent(prev.id)+'"><span class="lbl">الدرس السابق</span><span class="ti">'+esc(prev.title)+'</span></a>':'<span></span>')+
        (next?'<a class="next" href="lesson.html?l='+esc(lang)+'&id='+encodeURIComponent(next.id)+'"><span class="lbl">الدرس التالي</span><span class="ti">'+esc(next.title)+'</span></a>':'<span></span>');
      var lvlKey=l.level;
      dataJson('lessons-'+l.lang+'-l'+lvlKey+'.json').then(function(bundle){
        var d=bundle[id]||{title:l.title,text:''};
        var html=renderBody(d.text);
        $('#lbody').setAttribute('dir','auto');
        $('#lbody').innerHTML=html;
        window.__lessonText=(d.title?d.title+'\n\n':'')+(d.text||'');
        document.body.setAttribute('data-ready','1');
      }).catch(function(e){ $('#lbody').innerHTML='<div class="empty">تعذّر تحميل نص الدرس.</div>'; });
      wireOfflineAudio(document);

      $('#copyBtn').addEventListener('click',function(){
        var txt=window.__lessonText||'';
        if(navigator.clipboard&&navigator.clipboard.writeText){
          navigator.clipboard.writeText(txt).then(function(){toast('تم نسخ النص بنجاح');},function(){fallbackCopy(txt);});
        } else fallbackCopy(txt);
      });
      function fallbackCopy(txt){
        var ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0';
        document.body.appendChild(ta); ta.select();
        try{ document.execCommand('copy'); toast('تم نسخ النص بنجاح'); }catch(e){ toast('تعذّر النسخ'); }
        document.body.removeChild(ta);
      }
      $('#shareAllBtn').addEventListener('click',function(){
        var parts=[l.title,''];
        parts.push((window.__lessonText||'').slice(0,1500));
        files.forEach(function(f){ if(f.url) parts.push('• '+(f.label||f.name)+': '+f.url); });
        var body=parts.join('\n');
        if(navigator.share){ navigator.share({title:l.title,text:body}).catch(function(){}); }
        else fallbackCopy(body);
      });
      $('#printBtn').addEventListener('click',function(){ window.print(); });
      $('#shareBtn').addEventListener('click',function(){
        var url=location.href, title=l.title, txt=(window.__lessonText||title);
        var excerpt=txt.length>1200?txt.slice(0,1200)+'…':txt;
        if(navigator.share){ navigator.share({title:title,text:excerpt,url:url}).catch(function(){}); return; }
        $('#sharemenu').hidden=false;
      });
      $('#waShare').href='https://wa.me/?text='+encodeURIComponent(l.title+'\n'+location.href);
      $('#tgShare').href='https://t.me/share/url?url='+encodeURIComponent(location.href)+'&text='+encodeURIComponent(l.title);
      $('#copyLink').addEventListener('click',function(){ fallbackCopy(location.href); });
      var dl=$('#dlBtn');
      var pdf=files.filter(function(f){return f.kind==='pdf'&&f.url;})[0];
      if(pdf){ dl.href=pdf.url; dl.hidden=false; dl.setAttribute('download',''); }
      else { dl.hidden=true; }
    }).catch(function(e){ $('#main').innerHTML='<div class="empty">تعذّر تحميل الدرس: '+esc(e.message)+'</div>'; });
  }

  /* ---------- search ---------- */
  function initSearch(){
    var lang=getLang(); setLang(lang);
    mountChrome('search');
    loadMeta().then(function(m){
      var L=(m.languages||[]).filter(function(x){return x.id===lang;})[0];
      $('#langname').textContent=L?L.name:'';
      var idxP=null;
      function run(q){
        q=q.trim();
        var box=$('#results');
        if(q.length<2){ box.innerHTML='<div class="empty">اكتب كلمتين على الأقل للبحث داخل المنهج.</div>'; return; }
        if(!idxP) idxP=fetch('search-index.json',{cache:'force-cache'}).then(function(r){return r.json();});
        idxP.then(function(idx){
          var terms=q.toLowerCase().split(/\s+/).filter(Boolean);
          var res=[];
          idx.filter(function(x){return x.level && (x.lang||'sw')===lang;}).forEach(function(x){
            var hay=(x.title+' '+x.text).toLowerCase();
            var score=0, ok=true;
            terms.forEach(function(t){ var c=hay.split(t).length-1; if(!c){ok=false;} score+=c; });
            if(ok) res.push({x:x,score:score});
          });
          res.sort(function(a,b){return b.score-a.score;});
          if(!res.length){ box.innerHTML='<div class="empty">لا نتائج مطابقة داخل منهج هذه اللغة.</div>'; return; }
          box.innerHTML='<div class="muted" style="margin-bottom:8px">'+res.length+' نتيجة</div>'+
            '<ul class="lessonlist card">'+res.slice(0,60).map(function(r){
              var t=r.x.text, pos=t.toLowerCase().indexOf(terms[0]), snip='';
              if(pos>=0){ var s=Math.max(0,pos-90); snip=t.slice(s,pos+160).replace(/\s+/g,' '); }
              return '<li><a href="lesson.html?l='+esc(lang)+'&id='+encodeURIComponent(r.x.id)+'">'+
                '<span class="n">'+r.x.num+'</span><span class="tt" dir="auto">'+esc(r.x.title)+
                (snip?'<br><span class="muted">…'+esc(snip)+'…</span>':'')+'</span></a></li>';
            }).join('')+'</ul>';
        });
      }
      var inp=$('#q'); var t=null;
      inp.addEventListener('input',function(){ clearTimeout(t); t=setTimeout(function(){run(inp.value);},220); });
      $('#searchForm').addEventListener('submit',function(e){ e.preventDefault(); run(inp.value); });
      var pre=qp('q'); if(pre){ inp.value=pre; run(pre); } else run('');
      inp.focus();
    });
  }

  function initAudio(){
    var lang=getLang(); setLang(lang);
    mountChrome('audio');
    loadMeta().then(function(m){
      var L=(m.languages||[]).filter(function(x){return x.id===lang;})[0];
      $('#langname').textContent=L?L.name:'';
      var levels=(m.levels||[]).filter(function(x){return x.lang===lang && !x.hidden;}).sort(function(a,b){return a.order-b.order;});
      var box=$('#audios'); box.innerHTML='';
      levels.forEach(function(lv){
        var ls=(lv.lessons||[]).map(function(id){return lessonById(m,id);}).filter(Boolean);
        var rows=[];
        ls.forEach(function(l){
          (l.files||[]).forEach(function(fid){
            var f=fileById(m,fid);
            if(f&&f.kind==='audio'&&f.url) rows.push({l:l,f:f});
          });
        });
        rows.sort(function(a,b){return a.l.num-b.l.num;});
        var extras=[];
        if(lv.num===1){
          var used={};
          (m.lessons||[]).forEach(function(x){ (x.files||[]).forEach(function(fid){used[fid]=1;}); });
          extras=(m.files||[]).filter(function(f){return f.kind==='audio'&&f.url&&(f.lang||'sw')===lang&&!used[f.id];});
        }
        if(!rows.length && !extras.length) return;
        var head=rows.length? (esc(lv.title)+' — '+rows.length+' تسجيلًا') : (extras.length? (esc(lv.title)) : esc(lv.title));
        var h='<section class="card" style="margin-bottom:16px"><div class="subhead" style="padding:16px 18px 6px"><span>'+head+'</span><span class="line"></span></div>'+(rows.length?'<ul class="files" style="padding:0 14px 14px">':'');
        rows.forEach(function(r){
          h+='<li class="fileitem audirow"><span class="ic">MP3</span><span class="fn"><span class="nm" dir="'+dirOf(f.name)+'">'+esc(r.l.num+'. ')+esc(r.l.title)+'</span>'+
             '<span class="mt">'+esc('صوتية الدرس '+r.l.num)+(r.f.bytes?' · '+fmtBytes(r.f.bytes):'')+'</span>'+
             '<audio class="audio" controls preload="metadata" src="'+esc(r.f.url)+'"></audio></span>'+
             '<a class="btn sm primary" href="'+esc(r.f.url)+'" data-dl="'+esc(r.f.url)+'" data-name="'+esc(r.f.file_name||'audio.mp3')+'">تنزيل</a></li>';
        });
        h+=(rows.length?'</ul>':'');
        if(extras.length){
          h+='<div class="subhead" style="padding:6px 18px 6px"><span>تسجيلات إضافية — '+extras.length+'</span><span class="line"></span></div><ul class="files" style="padding:0 14px 14px">';
          extras.forEach(function(f){
            h+='<li class="fileitem audirow"><span class="ic">MP3</span><span class="fn"><span class="nm" dir="'+dirOf(f.name)+'">'+esc(f.name||'تسجيل')+'</span>'+
               '<span class="mt">'+esc(f.label||'')+(f.bytes?' · '+fmtBytes(f.bytes):'')+'</span>'+
               '<audio class="audio" controls preload="metadata" src="'+esc(f.url)+'"></audio></span>'+
               '<a class="btn sm primary" href="'+esc(f.url)+'" data-dl="'+esc(f.url)+'" data-name="'+esc(f.file_name||'audio.mp3')+'">تنزيل</a></li>';
          });
          h+='</ul>';
        }
        h+='</section>';
        box.insertAdjacentHTML('beforeend',h);
      });
      if(!box.innerHTML) box.innerHTML='<div class="empty">لا توجد تسجيلات صوتية لهذه اللغة بعد.</div>';
      wireOfflineAudio(box);
    }).catch(function(e){ $('#audios').innerHTML='<div class="empty">تعذّر التحميل: '+esc(e.message)+'</div>'; });
  }

  document.addEventListener('DOMContentLoaded',function(){
    if(boot()) return;
    var p=document.body.getAttribute('data-page');
    if(p==='home') initHome();
    else if(p==='curriculum') initCurriculum();
    else if(p==='lesson') initLesson();
    else if(p==='search') initSearch();
    else if(p==='audio') initAudio();
  });
  window.NME={toast:toast,esc:esc,loadMeta:loadMeta};
})();
