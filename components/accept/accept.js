/* Accept proposal.
   - Reads the scope and totals from the proposal (window.EUREKA_SCOPE) when present.
   - On load, asks data-api (GET /api/accept?proposal=) whether the proposal is already accepted in Notion.
     If it is, anyone opening the link sees the confirmation (who and when, from Notion) and the payment
     details, never the form, and the Reset button is hidden. Notion is the source of truth.
   - Posts the acceptance to data-api (default /api/accept), which emails the client and the team.
     A 409 means someone accepted it first: the page shows that acceptance instead.
   - Saves the acceptance in the browser as a fallback for when the endpoint isn't there (local file, preview). */
(function(){
  var el=document.getElementById('accept'); if(!el) return;
  var U=window.EUREKA_UI||{}, lang=el.dataset.lang||'en';
  var key='eureka-accept:'+el.dataset.key, form=el.querySelector('form'), err=el.querySelector('.acc-err');
  function t(k,d){return U[k]||d}
  function load(){try{return JSON.parse(localStorage.getItem(key)||'null')}catch(e){return null}}
  function save(v){try{localStorage.setItem(key,JSON.stringify(v))}catch(e){}}
  function clear(){try{localStorage.removeItem(key)}catch(e){}}
  function money(c,n){return c+' '+Math.round(n).toLocaleString('en-US')}
  function esc(v){return String(v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function scope(){return window.EUREKA_SCOPE?window.EUREKA_SCOPE():null}
  function paint(s){
    if(!s) return;
    var dep=money(s.currency,s.deposit);
    [].forEach.call(el.querySelectorAll('[data-acc-dep]'),function(x){x.textContent=dep});
    var fee=+(el.dataset.fee||0);
    [].forEach.call(el.querySelectorAll('[data-acc-card]'),function(x){x.textContent=money(s.currency,s.deposit*(1+fee/100))});
    [].forEach.call(el.querySelectorAll('[data-acc-dlabel]'),function(x){x.textContent=s.pct+'% '+t('on_accept','when you accept')+' · '+t('total','Total')+' '+money(s.currency,s.total)});
    var li=function(i,cls,extra){return '<li class="'+cls+'"><span class="n">'+(i.n||'')+'</span><span class="nm">'+esc(i.name)+(extra||'')+'</span><span class="pr">'+money(s.currency,i.price)+'</span></li>'};
    var rows=s.items.map(function(i){return li(i,'')}).join('')
      +'<li class="tot"><span class="n"></span><span class="nm">'+t('total','Total')+'</span><span class="pr">'+money(s.currency,s.total)+'</span></li>';
    [].forEach.call(el.querySelectorAll('[data-acc-items]'),function(x){x.innerHTML=rows});
  }
  function done(a){
    var d=new Date(a.at);
    if(a.locked) el.classList.add('locked');
    el.querySelector('.acc-ok span').textContent=t('accepted_by','Accepted by')+' '+a.name+' '+t('on','on')+' '+d.toLocaleDateString(lang==='es'?'es-CO':'en-US',{month:'long',day:'numeric',year:'numeric'})+'.';
    paint(scope()||a.scope);
    var m=el.querySelector('.acc-mail');
    if(m){m.hidden=!(a.emailed&&a.email); if(a.email) m.textContent=t('emailed','We also sent these details to')+' '+a.email+'.'}
    el.classList.remove('open'); el.classList.add('done');
  }
  paint(scope());
  el.querySelector('[data-acc-open]').addEventListener('click',function(){el.classList.add('open');el.querySelector('#acc-name').focus()});
  el.querySelector('[data-acc-terms]').addEventListener('click',function(e){e.preventDefault();el.querySelector('#acc-terms').open=true});
  // No real form submit: some embedded viewers block it, so the button calls accept() directly.
  form.addEventListener('submit',function(e){e.preventDefault();accept()});
  el.querySelector('[data-acc-submit]').addEventListener('click',accept);
  form.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();accept()}});
  function accept(){
    var f=form.elements, name=f.name.value.trim(), email=f.email.value.trim();
    if(!name) return err.textContent=t('err_name','Please add your full name.');
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err.textContent=t('err_email','Please add a valid email.');
    if(!f.terms.checked) return err.textContent=t('err_terms','Please accept the terms to continue.');
    err.textContent='';
    var a={name:name,email:email,at:new Date().toISOString(),scope:scope(),emailed:false};
    save(a); done(a);
    el.scrollIntoView({behavior:'smooth',block:'start'});
    send(a);
  }
  function send(a){
    var api=el.dataset.api; if(!api||location.protocol==='file:') return;
    var body={proposal:el.dataset.key,name:a.name,email:a.email,at:a.at};
    try{
      fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
        .then(function(r){return r.status===409?r.json().then(function(j){j.already=true;return j}):(r.ok?r.json():null)})
        .then(function(j){
          if(j&&j.already){clear();done(fromServer(j));return}
          if(j&&j.emailed){a.emailed=true;save(a);done(a)}
        })
        .catch(function(){});
    }catch(e){}
  }
  [].forEach.call(el.querySelectorAll('.acc-tabs button'),function(b){
    b.addEventListener('click',function(){
      [].forEach.call(el.querySelectorAll('.acc-tabs button'),function(x){x.classList.toggle('on',x===b)});
      [].forEach.call(el.querySelectorAll('.acc-panel'),function(x){x.hidden=x.dataset.bank!==b.dataset.bank});
    });
  });
  el.addEventListener('click',function(e){
    var c=e.target.closest('.acc-copy'); if(!c) return;
    var v=c.parentNode.querySelector('dd').textContent, lbl=c.textContent;
    (navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).then(function(){c.textContent='✓';setTimeout(function(){c.textContent=lbl},1500)},function(){});
  });
  el.querySelector('[data-acc-reset]').addEventListener('click',function(){
    clear();el.classList.remove('done');form.reset();
    paint(scope());
  });
  function fromServer(j){return {name:j.accepted_by||t('client','the client'),at:j.accepted_on||new Date().toISOString(),locked:true,emailed:false}}
  // Notion decides. Local storage only fills in when there is no server answer (local file, preview, Notion not set up).
  var a=load(); if(a) done(a);
  var api=el.dataset.api;
  if(api&&location.protocol!=='file:'){
    try{
      fetch(api+(api.indexOf('?')<0?'?':'&')+'proposal='+encodeURIComponent(el.dataset.key),{cache:'no-store'})
        .then(function(r){return r.ok?r.json():null})
        .then(function(j){
          if(!j||j.source!=='notion') return;
          if(j.accepted){done(fromServer(j))}
          else if(a){clear();el.classList.remove('done');form.reset();paint(scope())}
        })
        .catch(function(){});
    }catch(e){}
  }
})();
