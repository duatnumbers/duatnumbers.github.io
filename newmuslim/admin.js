(function(){
  'use strict';
  var API='https://nme-api.pages.dev';
  var TOK=sessionStorage.getItem('nme.token');
  var META=null, BUNDLES={}, state={level:1, lesson:null, lang:'sw'};
  function bkey(l,n){return l+'-'+n;}
  function bundle(l,n){return BUNDLES[bkey(l,n)];}
  function langLevels(l){return (META.levels||[]).filter(function(x){return x.lang===l;});}
  function $(s){return document.querySelector(s);}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function msg(el,text,ok){var m=$(el);m.textContent=text;m.className='msg '+(ok?'ok':'err');setTimeout(function(){m.className='msg';},6000);}
  function api(path,opts){
    opts=opts||{}; opts.headers=opts.headers||{};
    if(TOK) opts.headers['authorization']='Bearer '+TOK;
    if(opts.body && typeof opts.body!=='string'){opts.headers['content-type']='application/json';opts.body=JSON.stringify(opts.body);}
    return fetch(API+path,opts).then(function(r){return r.json().then(function(j){
      if(r.status===401 && path!=='/api/login'){ sessionStorage.removeItem('nme.token'); TOK=null; location.reload(); }
      if(!r.ok) throw new Error(j.error&&(j.error.message||j.error)||('HTTP '+r.status)); return j;});});
  }
  var SITE='https://duatnumbers.github.io/newmuslim/';
  function readFile(p){
    return fetch(SITE+p+'?cb='+Date.now(),{cache:'no-store'})
      .then(function(r){ if(!r.ok) throw new Error('http '+r.status); return r.text(); })
      .catch(function(){ return api('/api/read?path='+encodeURIComponent(p)).then(function(r){return r.text;}); });
  }
  var WQ=Promise.resolve();
  function writeFile(p,text,message){
    var run=function(){ return api('/api/write',{method:'POST',body:{path:p,text:text,message:message}}); };
    var next=WQ.then(run,run);
    WQ=next.catch(function(){});
    return next;
  }

  function loadAll(force){
    var CK='nme.cache.v1';
    if(!force){
      try{
        var c=JSON.parse(sessionStorage.getItem(CK)||'null');
        if(c && c.t && (Date.now()-c.t)<120000 && c.meta && c.bundles){
          META=c.meta; BUNDLES=c.bundles; window.__fromCache=1;
          return Promise.resolve();
        }
      }catch(e){}
    }
    return readFile('meta.json').then(function(t){
      META=JSON.parse(t);
      var langs=[]; (META.levels||[]).forEach(function(l){ if(langs.indexOf(l.lang)<0) langs.push(l.lang); });
      var ps=langs.map(function(lg){
        return readFile('data-'+lg+'.json').then(function(x){
          var d=JSON.parse(x);
          Object.keys(d).forEach(function(id){
            var m=/^(.*)-l(\d+)-/.exec(id);
            if(m) BUNDLES[bkey(m[1],parseInt(m[2],10))]=d;
          });
        }).catch(function(){
          var lv=(META.levels||[]).filter(function(l){return l.lang===lg;});
          return Promise.all(lv.map(function(l){return readFile('lessons-'+l.lang+'-l'+l.num+'.json').then(function(x){BUNDLES[bkey(l.lang,l.num)]=JSON.parse(x);}).catch(function(){});}));
        });
      });
      return Promise.all(ps).then(function(){
        try{ sessionStorage.setItem(CK,JSON.stringify({t:Date.now(),meta:META,bundles:BUNDLES})); }catch(e){}
      });
    });
  }

  /* ---------- lessons ---------- */
  function lessonMeta(id){return (META.lessons||[]).filter(function(l){return l.id===id;})[0];}
  function levelObj(num){return (META.levels||[]).filter(function(l){return l.num===num&&l.lang===state.lang;})[0];}
  function renderLangSelect(){
    var s=$('#langSel'); if(!s) return; s.innerHTML='';
    (META.languages||[]).forEach(function(l){ var o=document.createElement('option'); o.value=l.id; o.textContent=l.name+(l.enabled?'':' (مقفولة)'); s.appendChild(o); });
    s.value=state.lang;
  }
  function renderLevelSelect(){
    var s=$('#levelSel'); s.innerHTML='';
    langLevels(state.lang).sort(function(a,b){return a.order-b.order;}).forEach(function(l){
      var o=document.createElement('option'); o.value=l.num; o.textContent=l.title+' ('+l.lessons.length+' درسًا)'; s.appendChild(o);
    });
    s.value=state.level;
  }
  function renderLessons(){
    var box=$('#lessonList'); box.innerHTML='';
    var lv=levelObj(state.level); if(!lv) return;
    lv.lessons.forEach(function(id,idx){
      var m=lessonMeta(id); if(!m) return;
      var d=document.createElement('div'); d.className='row'; d.draggable=true; d.dataset.id=id;
      d.innerHTML='<span class="drag">⋮⋮</span><span class="g"><span class="nm">'+esc(m.title)+'</span>'+
        '<span class="mt">الدرس '+m.num+' · '+(m.files||[]).length+' ملف</span></span>'+
        '<button class="btn sm" data-up="'+esc(id)+'" title="لأعلى">▲</button>'+
        '<button class="btn sm" data-down="'+esc(id)+'" title="لأسفل">▼</button>'+
        '<button class="btn sm" data-edit="'+esc(id)+'">تعديل</button>'+
        '<button class="btn sm" data-cleartitle="'+esc(id)+'" title="حذف عنوان الدرس">حذف العنوان</button>';
      box.appendChild(d);
    });
    box.querySelectorAll('[data-edit]').forEach(function(b){b.addEventListener('click',function(){openLesson(b.getAttribute('data-edit'));});});
    box.querySelectorAll('[data-cleartitle]').forEach(function(b){b.addEventListener('click',function(){
      var id=b.getAttribute('data-cleartitle'); var m=lessonMeta(id); if(!m) return;
      if(b.getAttribute('data-armed')!=='1'){
        b.setAttribute('data-armed','1'); b.textContent='تأكيد حذف العنوان'; b.style.color='#b3261e';
        setTimeout(function(){ if(b.getAttribute('data-armed')==='1'){ b.removeAttribute('data-armed'); b.textContent='حذف العنوان'; b.style.color=''; } },4000);
        return;
      }
      var bd=bundle(m.lang,m.level); if(bd[id]) bd[id].title='';
      m.title='';
      writeFile('lessons-'+m.lang+'-l'+m.level+'.json',JSON.stringify(bd),'clear title '+id)
        .then(function(){return writeFile('meta.json',JSON.stringify(META,null,1),'clear title meta');})
        .then(function(){ msg('#lessonMsg','تم حذف العنوان.',true); renderLessons(); })
        .catch(function(e){ msg('#lessonMsg','خطأ: '+e.message); });
    });});
    box.querySelectorAll('[data-up]').forEach(function(b){b.addEventListener('click',function(){moveLesson(b.getAttribute('data-up'),-1);});});
    box.querySelectorAll('[data-down]').forEach(function(b){b.addEventListener('click',function(){moveLesson(b.getAttribute('data-down'),1);});});
    enableDrag(box);
  }
  function enableDrag(box){
    var dragEl=null;
    box.querySelectorAll('.row').forEach(function(row){
      row.addEventListener('dragstart',function(e){dragEl=row;row.style.opacity=.4;});
      row.addEventListener('dragend',function(){row.style.opacity=1;
        var lv=levelObj(state.level);
        lv.lessons=Array.prototype.map.call(box.querySelectorAll('.row'),function(r){return r.dataset.id;});
        saveOrder();
      });
      row.addEventListener('dragover',function(e){e.preventDefault();row.classList.add('dragover');});
      row.addEventListener('dragleave',function(){row.classList.remove('dragover');});
      row.addEventListener('drop',function(e){e.preventDefault();row.classList.remove('dragover');
        if(!dragEl||dragEl===row)return;
        var rows=Array.prototype.slice.call(box.children);
        if(rows.indexOf(dragEl)<rows.indexOf(row)) row.after(dragEl); else row.before(dragEl);
      });
    });
  }
  function moveLesson(id,dir){
    var lv=levelObj(state.level); var i=lv.lessons.indexOf(id); var j=i+dir;
    if(i<0||j<0||j>=lv.lessons.length) return;
    var t=lv.lessons[i]; lv.lessons[i]=lv.lessons[j]; lv.lessons[j]=t;
    saveOrder(); renderLessons();
  }
  function deleteLevel(num){
    var lv=levelObj(num); if(!lv) return;
    if(!confirm('حذف '+lv.title+' وكل دروسه ('+lv.lessons.length+') نهائيًا؟')) return;
    var lang=state.lang;
    lv.lessons.forEach(function(id){ META.lessons=META.lessons.filter(function(l){return l.id!==id;}); });
    META.levels=META.levels.filter(function(l){return !(l.num===num&&l.lang===lang);});
    delete BUNDLES[bkey(lang,num)];
    writeFile('meta.json',JSON.stringify(META,null,1),'delete level '+lang+'-'+num)
      .then(function(){ return api('/api/delete',{method:'POST',body:{path:'lessons-'+lang+'-l'+num+'.json'}}).catch(function(){}); })
      .then(function(){ msg('#levelMsg','تم حذف المستوى.',true); var l=langLevels(lang)[0]; state.level=l?l.num:1; renderLevelSelect(); renderLessons(); renderLevels(); renderFileScope(); })
      .catch(function(e){ msg('#levelMsg','خطأ: '+e.message); });
  }
  function renameFile(fid){
    var f=META.files.filter(function(x){return x.id===fid;})[0]; if(!f) return;
    var nn=prompt('اسم الملف الجديد:', f.name); if(!nn) return;
    f.name=nn; f.label=nn;
    writeFile('meta.json',JSON.stringify(META,null,1),'rename file').then(function(){ renderFiles(); msg('#fileMsg','تم التعديل',true); }).catch(function(e){ msg('#fileMsg','خطأ: '+e.message); });
  }
  function deleteFile(fid){
    var f=META.files.filter(function(x){return x.id===fid;})[0]; if(!f) return;
    if(!confirm('حذف الملف «'+f.name+'» من المنصة؟')) return;
    META.files=META.files.filter(function(x){return x.id!==fid;});
    META.lessons.forEach(function(l){ l.files=(l.files||[]).filter(function(x){return x!==fid;}); });
    META.levels.forEach(function(lv){ lv.memos=(lv.memos||[]).filter(function(x){return x!==fid;}); lv.questions=(lv.questions||[]).filter(function(x){return x!==fid;}); });
    var repoPath=(f.url||'').indexOf('http')===0?null:('newmuslim/'+(f.url||''));
    writeFile('meta.json',JSON.stringify(META,null,1),'delete file').then(function(){
      if(repoPath) return api('/api/delete',{method:'POST',body:{path:repoPath}}).catch(function(){});
    }).then(function(){ renderFiles(); msg('#fileMsg','تم الحذف',true); }).catch(function(e){ msg('#fileMsg','خطأ: '+e.message); });
  }
  function saveOrder(){
    var lv=levelObj(state.level);
    var order=[];
    META.levels.forEach(function(l){ if(l.num===lv.num){ l.lessons=lv.lessons; } order=order.concat(l.lessons); });
    META.lessons.sort(function(a,b){return order.indexOf(a.id)-order.indexOf(b.id);});
    writeFile('meta.json',JSON.stringify(META,null,1),'reorder lessons').then(function(){ msg('#levelMsg','تم حفظ الترتيب',true); }).catch(function(e){msg('#levelMsg','خطأ: '+e.message);});
  }

  function dirOf(x){ return /[\u0600-\u06FF]/.test(x||'')?'rtl':'ltr'; }
  function edState(txt,cls){ var el=$('#edState'); if(!el) return; el.textContent=txt; el.className='chip'+(cls?(' '+cls):''); }
  function edCount(){ var t=$('#edText'); if(!t) return; var c=$('#edCount'); if(c) c.textContent=(t.value.length).toLocaleString('en-US')+' حرف'; t.style.height='auto'; t.style.height=Math.max(320,t.scrollHeight+4)+'px'; }
  function openLesson(id){
    var m=lessonMeta(id); if(!m) return;
    state.lesson=id; $('#editor').hidden=false; $('#edTitle').textContent='تعديل: '+m.title;
    $('#edName').value=m.title||'';
    $('#edText').value=(bundle(m.lang,m.level)||{})[id]?(bundle(m.lang,m.level)[id].text||''):'';
    edState('جاهز'); edCount(); renderEditorFiles(m);
    var bar=$('#moveBar');
    if(!bar){
      bar=document.createElement('div'); bar.id='moveBar'; bar.className='row'; bar.style.margin='0 0 10px';
      bar.innerHTML='<span class="mt">نقل إلى قسم:</span><select id="moveSel" class="sel" style="max-width:220px"></select>'+
        '<button class="btn sm" id="moveBtn">نقل</button>';
      var ed=$('#editor'); ed.insertBefore(bar, ed.querySelector('label')||ed.firstChild.nextSibling);
      $('#moveBtn').addEventListener('click',function(){ moveLessonToLevel(); });
    }
    var sel=$('#moveSel'); sel.innerHTML='';
    langLevels(m.lang).sort(function(a,b){return a.order-b.order;}).forEach(function(l){
      if(l.num===m.level) return;
      var o=document.createElement('option'); o.value=l.num; o.textContent=l.title+' ('+l.lessons.length+')'; sel.appendChild(o);
    });
    bar.style.display=sel.options.length?'':'none';
    $('#edName').value=m.title; $('#edText').value=(bundle(m.lang,m.level)||{})[id]?bundle(m.lang,m.level)[id].text:'';
    $('#editor').scrollIntoView({behavior:'smooth',block:'start'});
  }
  function saveLesson(){
    var id=state.lesson; var m=lessonMeta(id); if(!m) return;
    var title=$('#edName').value.trim()||m.title, text=$('#edText').value;
    bundle(m.lang,m.level)[id]={title:title,text:text};
    m.title=title; m.chars=text.length;
    edState('جارٍ الحفظ…','saving'); edCount();
    var chain=writeFile('lessons-'+m.lang+'-l'+m.level+'.json',JSON.stringify(bundle(m.lang,m.level)),'update lesson '+id)
      .then(function(){return writeFile('meta.json',JSON.stringify(META,null,1),'update meta '+id);});
    chain.then(function(){return readFile('search-index.json').then(function(t){
        var idx=JSON.parse(t);
        var found=idx.filter(function(x){return x.id===id;})[0];
        if(found){found.title=title;found.text=text.slice(0,20000);}
        return writeFile('search-index.json',JSON.stringify(idx),'update search '+id);
      });}).then(function(){
        edState('تم الحفظ','saved');
        msg('#lessonMsg','تم الحفظ — التعديل ظاهر على الموقع فورًا.',true);
        renderLessons();
      }).catch(function(e){msg('#lessonMsg','خطأ: '+e.message);});
  }
  function newLesson(){
    var lv=levelObj(state.level);
    var maxNum=0; META.lessons.forEach(function(l){ if(l.num>maxNum) maxNum=l.num; });
    var num=maxNum+1, id=state.lang+'-l'+lv.num+'-'+String(num).padStart(2,'0');
    bundle(state.lang,lv.num)[id]={title:'درس جديد '+num,text:''};
    META.lessons.push({id:id,lang:state.lang,level:lv.num,num:num,title:'درس جديد '+num,chars:0,files:[],source:''});
    lv.lessons.push(id);
    writeFile('lessons-'+state.lang+'-l'+lv.num+'.json',JSON.stringify(bundle(state.lang,lv.num)),'add lesson '+id)
      .then(function(){return writeFile('meta.json',JSON.stringify(META,null,1),'add lesson meta');})
      .then(function(){ msg('#lessonMsg','أُضيف درس جديد. عدّل عنوانه ونصه ثم احفظ.',true); renderLessons(); openLesson(id); })
      .catch(function(e){msg('#lessonMsg','خطأ: '+e.message);});
  }

  /* ---------- lesson files inside the editor ---------- */
  function absFileUrl(u){
    if(!u) return u;
    if(/^https?:\/\//.test(u)) return u;
    return 'https://nme-api.pages.dev/api/file/newmuslim/'+u.replace(/^\/+/,'');
  }
  function fileKind(name){
    var n=(name||'').toLowerCase();
    if(/\.(mp3|m4a|ogg|wav|opus)$/.test(n)) return 'audio';
    if(/\.(mp4|mov|webm)$/.test(n)) return 'video';
    if(/\.pdf$/.test(n)) return 'pdf';
    if(/\.txt$/.test(n)) return 'txt';
    if(/\.(jpg|jpeg|png|webp)$/.test(n)) return 'image';
    return 'file';
  }
  var KIND_AR={audio:'صوت',video:'فيديو',pdf:'PDF',txt:'نص',image:'صورة',file:'ملف'};
  function renderEditorFiles(m){
    var box=$('#edFiles'); if(!box) return; box.innerHTML='';
    var fs=(m.files||[]).map(function(id){return (META.files||[]).filter(function(f){return f.id===id;})[0];}).filter(Boolean);
    if(!fs.length){ box.innerHTML='<div class="muted small">لا ملفات مرتبطة بهذا الدرس بعد.</div>'; return; }
    fs.forEach(function(f){
      if(f.url && !/^https?:\/\//.test(f.url)) f.url=absFileUrl(f.url);
      var d=document.createElement('div'); d.className='fileblk';
      d.innerHTML='<div class="nm"><span class="badge">'+(KIND_AR[f.kind]||'ملف')+'</span><span dir="'+dirOf(f.name)+'">'+esc(f.name||'')+'</span></div>'+
        '<div class="finputs"><input class="fname" dir="'+dirOf(f.name)+'" value="'+esc(f.name||'')+'" placeholder="اسم الملف" style="text-align:'+(dirOf(f.name)==='rtl'?'right':'left')+'">'+
        '<input class="furl" dir="ltr" value="'+esc(f.url||'')+'" placeholder="اللينك" style="text-align:left"></div>'+
        '<div class="fbtns">'+
          (f.url?'<a class="btn sm" target="_blank" href="'+esc(f.url)+'">فتح</a>':'')+
          '<button class="btn sm" data-fsave="'+esc(f.id)+'">حفظ التعديل</button>'+
          '<label class="btn sm" style="cursor:pointer">استبدال بالرفع<input type="file" data-frep="'+esc(f.id)+'" hidden></label>'+
          '<button class="btn sm" data-fdel="'+esc(f.id)+'" style="color:#b3261e">حذف الملف</button>'+
        '</div>';
      box.appendChild(d);
      d.querySelector('[data-fsave]').addEventListener('click',function(){
        var nm=d.querySelector('.fname').value.trim(), u=d.querySelector('.furl').value.trim();
        if(u && !/^https?:\/\//.test(u)){ msg('#lessonMsg','اللينك لازم يبدأ بـ https://'); return; }
        if(nm) f.name=nm;
        if(u) f.url=u;
        edState('جارٍ الحفظ…','saving');
        writeFile('meta.json',JSON.stringify(META,null,1),'edit file '+f.id).then(function(){
          edState('تم الحفظ','saved'); msg('#lessonMsg','تم حفظ تعديل الملف — ظاهر على الموقع فورًا.',true); renderEditorFiles(m);
        }).catch(function(e){ edState('خطأ'); msg('#lessonMsg','خطأ: '+e.message); });
      });
      d.querySelector('[data-fdel]').addEventListener('click',function(){
        var b=d.querySelector('[data-fdel]');
        if(b.getAttribute('data-armed')!=='1'){ b.setAttribute('data-armed','1'); b.textContent='تأكيد الحذف'; setTimeout(function(){ b.removeAttribute('data-armed'); b.textContent='حذف الملف'; },4000); return; }
        m.files=(m.files||[]).filter(function(x){return x!==f.id;});
        META.files=(META.files||[]).filter(function(x){return x.id!==f.id;});
        edState('جارٍ الحفظ…','saving');
        writeFile('meta.json',JSON.stringify(META,null,1),'delete file '+f.id).then(function(){
          edState('تم الحفظ','saved'); msg('#lessonMsg','تم حذف الملف من الدرس — اختفى من الموقع فورًا.',true); renderEditorFiles(m);
        }).catch(function(e){ edState('خطأ'); msg('#lessonMsg','خطأ: '+e.message); });
      });
      var rep=d.querySelector('[data-frep]');
      rep.addEventListener('change',function(){ if(rep.files&&rep.files[0]) uploadLessonFile(m,rep.files[0],f); });
    });
  }
  function b64(file){ return new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){ res(String(r.result).split(',')[1]); }; r.onerror=rej; r.readAsDataURL(file); }); }
  function safeName(n){ return (n||'file').replace(/[^\w.\-\u0600-\u06FF]+/g,'_').slice(-80); }
  function uploadLessonFile(m, file, replaceOf){
    edState('جارٍ الرفع…','saving');
    b64(file).then(function(data){
      var path='files/'+m.lang+'/'+Date.now().toString(36)+'-'+safeName(file.name);
      return api('/api/upload',{method:'POST',body:{path:path,base64:data,message:'upload '+path}}).then(function(r){
        var url='https://nme-api.pages.dev/api/file/newmuslim/'+path;
        if(replaceOf){ replaceOf.url=url; replaceOf.name=file.name; replaceOf.kind=fileKind(file.name); }
        else{
          var id=m.lang+'-u'+Date.now().toString(36);
          META.files.push({id:id,name:file.name,size:'',bytes:file.size,kind:fileKind(file.name),source:'',url:url,level:m.level,lesson:m.id,role:'lesson-file',lang:m.lang});
          m.files=(m.files||[]).concat([id]);
        }
        return writeFile('meta.json',JSON.stringify(META,null,1),'upload file to '+m.id);
      });
    }).then(function(){
      edState('تم الحفظ','saved'); msg('#lessonMsg', replaceOf?'تم استبدال الملف — ظاهر على الموقع فورًا.':'تمت إضافة الملف — ظاهر على الموقع فورًا.',true); renderEditorFiles(m);
    }).catch(function(e){ edState('خطأ'); msg('#lessonMsg','خطأ في الرفع: '+e.message); });
  }
  function moveLessonToLevel(){
    var id=state.lesson, m=lessonMeta(id); if(!m) return;
    var sel=$('#moveSel'); if(!sel||!sel.value) return;
    var to=+sel.value; if(to===m.level) return;
    var entry=bundle(m.lang,m.level)[id]||{title:m.title,text:''};
    delete bundle(m.lang,m.level)[id];
    bundle(m.lang,to)[id]=entry;
    var oldLv=levelObj(m.level); if(oldLv) oldLv.lessons=oldLv.lessons.filter(function(x){return x!==id;});
    var newLv=levelObj(to); if(newLv) newLv.lessons.push(id);
    m.level=to;
    writeFile('lessons-'+m.lang+'-l'+to+'.json',JSON.stringify(bundle(m.lang,to)),'move lesson in '+id)
      .then(function(){ return writeFile('lessons-'+m.lang+'-l'+(oldLv?oldLv.num:m.level)+'.json',JSON.stringify(bundle(m.lang,oldLv?oldLv.num:m.level)),'move lesson out '+id); })
      .then(function(){ return writeFile('meta.json',JSON.stringify(META,null,1),'move lesson meta '+id); })
      .then(function(){ msg('#lessonMsg','تم نقل الدرس إلى '+newLv.title+' — ظاهر على الموقع فورًا.',true); state.level=to; renderLevelSelect(); renderLessons(); renderLevels(); })
      .catch(function(e){ msg('#lessonMsg','خطأ: '+e.message); });
  }
  function deleteLesson(){
    var id=state.lesson; var m=lessonMeta(id); if(!m) return;
    if(!confirm('حذف الدرس «'+m.title+'» نهائيًا؟')) return;
    delete bundle(m.lang,m.level)[id];
    META.lessons=META.lessons.filter(function(l){return l.id!==id;});
    var lv=levelObj(m.level); lv.lessons=lv.lessons.filter(function(x){return x!==id;});
    writeFile('lessons-'+m.lang+'-l'+m.level+'.json',JSON.stringify(bundle(m.lang,m.level)),'delete lesson '+id)
      .then(function(){return writeFile('meta.json',JSON.stringify(META,null,1),'delete lesson meta');})
      .then(function(){ $('#editor').hidden=true; msg('#lessonMsg','تم حذف الدرس.',true); renderLessons(); })
      .catch(function(e){msg('#lessonMsg','خطأ: '+e.message);});
  }

  /* ---------- levels ---------- */
  function renderLevels(){
    var box=$('#levelList'); box.innerHTML='';
    langLevels(state.lang).sort(function(a,b){return a.order-b.order;}).forEach(function(l){
      var d=document.createElement('div'); d.className='row'; d.draggable=true; d.dataset.num=l.num;
      d.innerHTML='<span class="drag">⋮⋮</span><span class="g"><input type="text" data-name="'+l.num+'" value="'+esc(l.title)+'" style="direction:auto"></span>'+
        '<span class="mt">'+l.lessons.length+' درسًا'+(l.hidden?' · مخفي':'')+'</span>'+
        '<button class="btn sm" data-hidelevel="'+l.num+'">'+(l.hidden?'إظهار':'إخفاء')+'</button>'+
        '<button class="btn sm" data-dellevel="'+l.num+'" style="color:#b3261e">حذف</button>';
      box.appendChild(d);
    });
    box.querySelectorAll('[data-dellevel]').forEach(function(b){ b.addEventListener('click',function(){ deleteLevel(+b.getAttribute('data-dellevel')); }); });
    box.querySelectorAll('[data-hidelevel]').forEach(function(b){ b.addEventListener('click',function(){
      var n=+b.getAttribute('data-hidelevel'); var l=levelObj(n); l.hidden=!l.hidden;
      writeFile('meta.json',JSON.stringify(META,null,1),'toggle level '+n)
        .then(function(){ msg('#levelMsg', l.hidden?'تم إخفاء القسم — اختفى من الموقع فورًا.':'تم إظهار القسم.',true); renderLevels(); })
        .catch(function(e){ msg('#levelMsg','خطأ: '+e.message); });
    }); });
    box.querySelectorAll('[data-name]').forEach(function(inp){
      inp.addEventListener('change',function(){ var n=+inp.getAttribute('data-name'); levelObj(n).title=inp.value; });
    });
    var dragEl=null;
    box.querySelectorAll('.row').forEach(function(row){
      row.addEventListener('dragstart',function(){dragEl=row;});
      row.addEventListener('dragover',function(e){e.preventDefault();});
      row.addEventListener('drop',function(e){e.preventDefault();
        if(!dragEl||dragEl===row)return;
        var rows=Array.prototype.slice.call(box.children);
        if(rows.indexOf(dragEl)<rows.indexOf(row)) row.after(dragEl); else row.before(dragEl);
      });
    });
  }
  function attachToLesson(){
    var inp=$('#edFile'); if(!inp.files||!inp.files[0]){ msg('#lessonMsg','اختر ملفًا أولًا'); return; }
    var f=inp.files[0]; var id=state.lesson; var m=lessonMeta(id); if(!m) return;
    if(f.size>45*1024*1024){ msg('#lessonMsg','الحد 45 ميجا للملف'); return; }
    var rd=new FileReader();
    rd.onload=function(){
      var b64=String(rd.result).split(',')[1];
      var safe=f.name.replace(/[^\w.\-\u0600-\u06FF]+/g,'_');
      var path='files/'+state.lang+'/'+Date.now().toString(36)+'-'+safe;
      api('/api/upload',{method:'POST',body:{path:path,base64:b64,message:'upload '+safe}}).then(function(){
        var ext=(safe.split('.').pop()||'').toLowerCase();
        var kind=(ext==='pdf')?'pdf':(['mp3','m4a','wav','ogg','opus'].indexOf(ext)>=0?'audio':(['mp4','webm','mov'].indexOf(ext)>=0?'video':(ext==='txt'?'txt':(ext==='docx'?'docx':'file'))));
        var fid='f'+Date.now().toString(36);
        META.files.push({id:fid,name:f.name,label:f.name,file_name:f.name,size:'',bytes:f.size,kind:kind,source:'',url:path,role:'upload',level:m.level,lesson:id,lang:state.lang});
        m.files=(m.files||[]).concat([fid]);
        return writeFile('meta.json',JSON.stringify(META,null,1),'attach file to '+id);
      }).then(function(){ msg('#lessonMsg','تم رفع الملف وربطه بالدرس — ظاهر على الموقع فورًا.',true); renderLessons(); })
        .catch(function(e){ msg('#lessonMsg','خطأ: '+e.message); });
    };
    rd.readAsDataURL(f);
  }
  function newLevel(){
    var title=prompt('اسم المستوى الجديد:','مستوى جديد'); if(!title) return;
    var nums=langLevels(state.lang).map(function(l){return l.num;});
    var num=(nums.length?Math.max.apply(null,nums):0)+1;
    META.levels.push({id:state.lang+'-l'+num,lang:state.lang,num:num,title:title,order:num,lessons:[],lesson_count:0,from_num:0,to_num:0,memos:[],questions:[]});
    BUNDLES[bkey(state.lang,num)]={};
    writeFile('lessons-'+state.lang+'-l'+num+'.json','{}','create level '+num)
      .then(function(){ return writeFile('meta.json',JSON.stringify(META,null,1),'create level '+num); })
      .then(function(){ state.level=num; renderLevelSelect(); renderLessons(); renderLevels(); renderFileScope(); msg('#levelMsg','أُضيف المستوى. أضف دروسه من تبويب الدروس.',true); })
      .catch(function(e){ msg('#levelMsg','خطأ: '+e.message); });
  }
  function saveLevels(){
    var nums=Array.prototype.map.call($('#levelList').children,function(r){return +r.dataset.num;});
    nums.forEach(function(n,i){ levelObj(n).order=i+1; });
    META.levels.sort(function(a,b){return a.order-b.order;});
    writeFile('meta.json',JSON.stringify(META,null,1),'update levels').then(function(){msg('#levelMsg','تم الحفظ',true);renderLevelSelect();})
      .catch(function(e){msg('#levelMsg','خطأ: '+e.message);});
  }

  /* ---------- files ---------- */
  function renderFileScope(){
    var s=$('#fileScope'); s.innerHTML='';
    langLevels(state.lang).forEach(function(l){
      var g=document.createElement('optgroup'); g.label=l.title;
      var o=document.createElement('option'); o.value='level:'+l.num; o.textContent='— مذكرات/أسئلة '+l.title; g.appendChild(o);
      l.lessons.forEach(function(id){ var m=lessonMeta(id); if(!m)return;
        var o2=document.createElement('option'); o2.value='lesson:'+id; o2.textContent='الدرس '+m.num+' — '+m.title.slice(0,40); g.appendChild(o2);
      });
      s.appendChild(g);
    });
  }
  function fileObjs(){
    var v=$('#fileScope').value||'';
    if(v.indexOf('lesson:')===0){ var m=lessonMeta(v.slice(7)); return (m&&m.files||[]).map(function(id){return META.files.filter(function(f){return f.id===id;})[0];}).filter(Boolean); }
    if(v.indexOf('level:')===0){ var n=+v.slice(6); var lv=levelObj(n);
      return (lv.memos||[]).concat(lv.questions||[]).map(function(id){return META.files.filter(function(f){return f.id===id;})[0];}).filter(Boolean); }
    return [];
  }
  function renderFiles(){
    var box=$('#fileList'); box.innerHTML='';
    var fs=fileObjs();
    if(!fs.length){ box.innerHTML='<div class="empty">لا ملفات مرتبطة.</div>'; return; }
    fs.forEach(function(f){
      var d=document.createElement('div'); d.className='row';
      d.innerHTML='<span class="g"><span class="nm" dir="'+dirOf(f.name)+'" style="text-align:'+(dirOf(f.name)==='rtl'?'right':'left')+'">'+esc(f.name)+'</span><span class="mt">'+(f.kind||'')+' · '+(f.bytes||0)+' بايت · '+(f.url?'منسوخ':'في المصدر فقط')+'</span></span>'+
        (f.url?'<a class="btn sm" target="_blank" href="'+esc(f.url)+'">فتح</a>':'')+
        '<button class="btn sm" data-rename="'+esc(f.id)+'">تعديل الاسم</button>'+
        '<button class="btn sm" data-replace="'+esc(f.id)+'">استبدال</button>'+
        '<button class="btn sm" data-del="'+esc(f.id)+'" style="color:#b3261e">حذف</button>'+
        '<button class="btn sm" data-unlink="'+esc(f.id)+'">فصل</button>';
      box.appendChild(d);
    });
    box.querySelectorAll('[data-unlink]').forEach(function(b){b.addEventListener('click',function(){unlinkFile(b.getAttribute('data-unlink'));});});
    box.querySelectorAll('[data-rename]').forEach(function(b){b.addEventListener('click',function(){renameFile(b.getAttribute('data-rename'));});});
    box.querySelectorAll('[data-replace]').forEach(function(b){b.addEventListener('click',function(){replaceFile(b.getAttribute('data-replace'));});});
    box.querySelectorAll('[data-del]').forEach(function(b){b.addEventListener('click',function(){deleteFile(b.getAttribute('data-del'));});});
  }
  function unlinkFile(fid){
    var v=$('#fileScope').value;
    if(v.indexOf('lesson:')===0){ var m=lessonMeta(v.slice(7)); m.files=(m.files||[]).filter(function(x){return x!==fid;}); }
    else { var lv=levelObj(+v.slice(6)); lv.memos=(lv.memos||[]).filter(function(x){return x!==fid;}); lv.questions=(lv.questions||[]).filter(function(x){return x!==fid;}); }
    writeFile('meta.json',JSON.stringify(META,null,1),'unlink file').then(function(){renderFiles();msg('#fileMsg','تم فصل الملف',true);})
      .catch(function(e){msg('#fileMsg','خطأ: '+e.message);});
  }
  function replaceFile(fid){
    var f=(META.files||[]).filter(function(x){return x.id===fid;})[0]; if(!f) return;
    var old=document.getElementById('repl-'+fid); if(old) old.remove();
    var row=document.createElement('div'); row.className='row'; row.id='repl-'+fid;
    row.style.flexWrap='wrap'; row.style.background='#f6fbf8';
    row.innerHTML='<input class="replUrl" placeholder="اللينك الجديد (https://…)" value="'+esc(f.url||'')+'" style="direction:ltr;flex:1;min-width:220px">'+
      '<input class="replName" placeholder="اسم الملف المعروض" value="'+esc(f.name||'')+'" style="max-width:240px">'+
      '<button class="btn sm primary" type="button">حفظ الاستبدال</button>'+
      '<button class="btn sm" type="button">إلغاء</button>';
    var box=$('#fileList'); var target=[].slice.call(box.children).filter(function(c){return c.contains&&c.querySelector&&c.querySelector('[data-replace="'+fid+'"]');})[0];
    if(target&&target.parentNode) target.parentNode.insertBefore(row,target.nextSibling); else box.appendChild(row);
    var inputs=row.querySelectorAll('input'); var btns=row.querySelectorAll('button');
    btns[1].addEventListener('click',function(){ row.remove(); });
    btns[0].addEventListener('click',function(){
      var u=inputs[0].value.trim(), nm=inputs[1].value.trim();
      if(!/^https?:\/\//.test(u)){ msg('#fileMsg','لازم لينك يبدأ بـ https://'); return; }
      f.url=u; if(nm) f.name=nm;
      writeFile('meta.json',JSON.stringify(META,null,1),'replace file '+fid)
        .then(function(){ msg('#fileMsg','تم استبدال الملف — ظاهر على الموقع فورًا.',true); renderFiles(); })
        .catch(function(e){ msg('#fileMsg','خطأ: '+e.message); });
    });
  }
  function uploadFile(){
    var inp=$('#upFile'); if(!inp.files||!inp.files[0]){msg('#fileMsg','اختر ملفًا أولًا');return;}
    var f=inp.files[0];
    if(f.size>45*1024*1024){msg('#fileMsg','الحد 45 ميجا للملف الواحد');return;}
    var rd=new FileReader();
    rd.onload=function(){
      var b64=String(rd.result).split(',')[1];
      var safe=f.name.replace(/[^\w.\-\u0600-\u06FF]+/g,'_');
      var path='files/'+Date.now().toString(36)+'-'+safe;
      api('/api/upload',{method:'POST',body:{path:path,base64:b64,message:'upload '+safe}}).then(function(){
        var kind=/\.pdf$/i.test(safe)?'pdf':/\.(mp3|m4a|wav|ogg|opus)$/i.test(safe)?'audio':/\.(jpg|jpeg|png|webp)$/i.test(safe)?'image':/\.txt$/i.test(safe)?'txt':'file';
        var fid='f'+Date.now().toString(36);
        META.files.push({id:fid,name:f.name,size:'',bytes:f.size,kind:kind,source:'',url:path,role:'upload',level:null,lesson:null});
        var v=$('#fileScope').value;
        if(v.indexOf('lesson:')===0){ var m=lessonMeta(v.slice(7)); m.files=(m.files||[]).concat([fid]); var fobj=META.files.filter(function(x){return x.id===fid;})[0]; fobj.lesson=m.id; fobj.level=m.level; }
        else { var lv=levelObj(+v.slice(6)); lv.memos=(lv.memos||[]).concat([fid]); var f2=META.files.filter(function(x){return x.id===fid;})[0]; f2.role='memo'; f2.level=lv.num; }
        return writeFile('meta.json',JSON.stringify(META,null,1),'link uploaded file');
      }).then(function(){ msg('#fileMsg','تم الرفع والربط',true); renderFiles(); })
        .catch(function(e){msg('#fileMsg','خطأ: '+e.message);});
    };
    rd.readAsDataURL(f);
  }

  /* ---------- languages ---------- */
  function renderLangs(){
    var box=$('#langList'); box.innerHTML='';
    (META.languages||[]).forEach(function(l,i){
      var d=document.createElement('div'); d.className='row';
      d.innerHTML='<span class="g"><input type="text" data-lname="'+i+'" dir="'+dirOf(l.name)+'" value="'+esc(l.name)+'" style="text-align:'+(dirOf(l.name)==='rtl'?'right':'left')+'">'+
        '<span class="mt">'+esc(l.name_ar||'')+' · '+l.id+'</span></span>'+
        '<label class="mt"><input type="checkbox" data-len="'+i+'" '+(l.enabled?'checked':'')+'> مفعّلة</label>';
      box.appendChild(d);
    });
    box.querySelectorAll('[data-lname]').forEach(function(inp){inp.addEventListener('change',function(){META.languages[+inp.getAttribute('data-lname')].name=inp.value;});});
    box.querySelectorAll('[data-len]').forEach(function(c){c.addEventListener('change',function(){META.languages[+c.getAttribute('data-len')].enabled=c.checked;});});
  }
  function addLanguage(){
    var code=($('#newLangCode')||{}).value||''; code=code.trim().toLowerCase();
    var name=($('#newLangName')||{}).value||''; name=name.trim();
    var ar=($('#newLangAr')||{}).value||''; ar=ar.trim();
    if(!/^[a-z]{2,5}$/.test(code)||!name){ msg('#langMsg','اكتب كود اللغة (حرفين) واسمها.'); return; }
    if((META.languages||[]).some(function(l){return l.id===code;})){ msg('#langMsg','اللغة موجودة بالفعل.'); return; }
    META.languages.push({id:code,code:code,name:name,name_ar:ar,dir:'ltr',enabled:true,order:(META.languages||[]).length+1,source:''});
    writeFile('meta.json',JSON.stringify(META,null,1),'add language '+code)
      .then(function(){ msg('#langMsg','أُضيفت اللغة '+name+' وظهرت في اختيار اللغة على الموقع.',true); renderLangs(); renderLangSelect(); })
      .catch(function(e){ msg('#langMsg','خطأ: '+e.message); });
  }
  function saveLangs(){
    writeFile('meta.json',JSON.stringify(META,null,1),'update languages').then(function(){msg('#langMsg','تم الحفظ',true);})
      .catch(function(e){msg('#langMsg','خطأ: '+e.message);});
  }

  /* ---------- boot ---------- */
  function showApp(){
    $('#login').hidden=true; $('#bar').hidden=false; $('#app').hidden=false;
    loadAll().then(function(){
      var errs=[];
      [['langsel',renderLangSelect],['levels',renderLevelSelect],['lessons',renderLessons],['levellist',renderLevels],['scope',renderFileScope],['files',renderFiles],['langs',renderLangs]].forEach(function(pair){
        try{ pair[1](); }catch(e){ errs.push(pair[0]+': '+e.message); }
      });
      var b=document.getElementById('bootErr');
      if(errs.length && b){ b.style.display='block'; b.textContent='أخطاء عرض: '+errs.join(' | '); }
      try{ $('#statsOut').textContent=JSON.stringify(META.stats,null,2); }catch(e){}
    }).catch(function(e){
      sessionStorage.removeItem('nme.token'); TOK=null;
      $('#app').hidden=true; $('#bar').hidden=true; $('#login').hidden=false;
      msg('#loginMsg','انتهت الجلسة أو تعذّر التحميل — سجّل الدخول من جديد.');
    });
  }
  $('#loginBtn').addEventListener('click',function(){
    var pw=$('#pw').value;
    api('/api/login',{method:'POST',body:{password:pw}}).then(function(r){
      TOK=r.token; sessionStorage.setItem('nme.token',TOK); showApp();
    }).catch(function(e){ msg('#loginMsg','تعذّر الدخول: '+e.message); });
  });
  $('#pw').addEventListener('keydown',function(e){ if(e.key==='Enter') $('#loginBtn').click(); });
  $('#logout').addEventListener('click',function(){ sessionStorage.removeItem('nme.token'); location.reload(); });
  document.querySelectorAll('.tabs button').forEach(function(b){
    b.addEventListener('click',function(){
      document.querySelectorAll('.tabs button').forEach(function(x){x.classList.remove('on');});
      document.querySelectorAll('.pane').forEach(function(x){x.classList.remove('on');});
      b.classList.add('on'); $('#pane-'+b.dataset.tab).classList.add('on');
    });
  });
  $('#levelSel').addEventListener('change',function(){ state.level=+this.value; $('#editor').hidden=true; renderLessons(); });
  var lsEl=$('#langSel'); if(lsEl) lsEl.addEventListener('change',function(){ state.lang=this.value; var lv=langLevels(state.lang)[0]; state.level=lv?lv.num:1; $('#editor').hidden=true; renderLevelSelect(); renderLessons(); renderLevels(); renderFileScope(); renderFiles(); });
  $('#newLesson').addEventListener('click',newLesson);
  $('#saveLesson').addEventListener('click',saveLesson);
  $('#deleteLesson').addEventListener('click',deleteLesson);
  $('#cancelLesson').addEventListener('click',function(){ $('#editor').hidden=true; });
  var _lb=document.getElementById('linkAddBtn');
  if(_lb) _lb.addEventListener('click',function(){
    var m=lessonMeta(state.lesson); if(!m) return;
    var u=(document.getElementById('edLinkUrl').value||'').trim(), nm=(document.getElementById('edLinkName').value||'').trim(), k=document.getElementById('edLinkKind').value;
    if(!/^https?:\/\//.test(u)){ msg('#lessonMsg','اللينك لازم يبدأ بـ https://'); return; }
    var id=m.lang+'-l'+Date.now().toString(36);
    META.files.push({id:id,name:nm||(u.split('/').pop()||'ملف'),size:'',bytes:0,kind:k,source:'',url:u,level:m.level,lesson:m.id,role:'lesson-file',lang:m.lang});
    m.files=(m.files||[]).concat([id]);
    edState('جارٍ الحفظ…','saving');
    writeFile('meta.json',JSON.stringify(META,null,1),'add link file '+m.id).then(function(){
      edState('تم الحفظ','saved'); document.getElementById('edLinkUrl').value=''; document.getElementById('edLinkName').value='';
      msg('#lessonMsg','تمت إضافة الملف باللينك — ظاهر على الموقع فورًا.',true); renderEditorFiles(m);
    }).catch(function(e){ edState('خطأ'); msg('#lessonMsg','خطأ: '+e.message); });
  });
  var _et=document.getElementById('edText');
  if(_et){ _et.addEventListener('input',function(){ edCount(); edState('تعديلات غير محفوظة'); }); }
  $('#saveLevels').addEventListener('click',saveLevels);
  var _attBtn=document.getElementById('attachBtn');
  if(_attBtn) _attBtn.addEventListener('click',function(){
    var inp=document.getElementById('edFile'); var m=lessonMeta(state.lesson); if(!m){ msg('#lessonMsg','افتح درسًا أولًا'); return; }
    if(!inp.files||!inp.files[0]){ msg('#lessonMsg','اختر ملفًا أولًا'); return; }
    if(inp.files[0].size>45*1024*1024){ msg('#lessonMsg','الحد 45 ميجا للملف الواحد'); return; }
    uploadLessonFile(m,inp.files[0],null);
  });
  $('#newLevel').addEventListener('click',newLevel);
  $('#saveLangs').addEventListener('click',saveLangs);
  var _alb=document.getElementById('addLangBtn'); if(_alb) _alb.addEventListener('click',addLanguage);
  $('#fileScope').addEventListener('change',renderFiles);
  $('#upBtn').addEventListener('click',uploadFile);
  if(TOK) showApp();
})();
