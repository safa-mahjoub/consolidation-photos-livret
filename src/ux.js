  /* ----- Ergonomie : menu latéral, parcours en quatre étapes, filtres et recherche. Présentation seulement : aucune règle de calcul ici. ----- */
  const UX = { ready:false, stage:0, filter:'all', query:'', accounts:'', signature:'', enhancing:false, garde:new Set() };
  const uxT = (key, vars) => t('ux.' + key, vars);
  const UX_PATHS={learn:'<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11v5c3.5 3 8.5 3 12 0v-5M22 9v6"/>',home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',files:'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h1m3 0h1m3 0h0M8 15h1m3 0h1m3 0h0M8 18h1m3 0h1m3 0h0"/>',report:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z"/><path d="M14 3v6h6M8 13h8m-8 4h6"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .4c0 1.8-2.5 1.8-2.5 3.6m0 3h0"/>',upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',check:'<path d="m5 12 4 4L19 6"/>',search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',layers:'<path d="m3 7 9-4 9 4-9 4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>'};
  const uxIcon = key => `<svg class="ux-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${UX_PATHS[key]||UX_PATHS.help}</svg>`;
  function uxLabel(key) { const s=document.createElement('span'); s.dataset.uxText=key; s.textContent=uxT(key); return s; }
  function uxDisclosure(id,key,cls) { const d=document.createElement('details'); d.id=id; d.className=cls||'sub'; const s=document.createElement('summary'); s.append(uxLabel(key)); d.append(s); return d; }
  function uxReviewModels() {
    if(S.empty||!S.ap) return [];
    const accounts=S.dos.filter(d=>d.level!=='V'||S.dec[d.id]).map(d=>({kind:'dos',id:d.id,pending:['todo','reco'].includes(dosEtat(d).st),done:['fait','manuel'].includes(dosEtat(d).st)}));
    const globals=checks().filter(c=>c.st!=='info').map(c=>({kind:'check',id:c.id,pending:c.st==='todo',done:c.st==='done'}));
    return accounts.concat(globals);
  }
  function uxPendingCount() { return uxReviewModels().filter(m=>m.pending).length; }
  function uxEnhanceGuide() {
    const host=$('guide'); if(host.querySelector('.ux-hero')?.dataset.lang===S.lang) return;
    const old=host.querySelector('#ux-guide-content'); let children=old?[...old.childNodes]:[...host.childNodes]; host.replaceChildren();
    const hero=document.createElement('section'); hero.className='ux-hero'; hero.dataset.lang=S.lang;
    hero.innerHTML=`<div><p class="ux-eyebrow">${esc(uxT('heroKicker'))}</p><h2>${esc(uxT('heroTitle'))}</h2><p class="ux-hero-desc">${esc(uxT('heroText'))}</p><div class="row"><button type="button" class="primary" data-ux-action="start">${esc(uxT('start'))}</button><button type="button" data-ux-action="dossiers" id="ux-mes" hidden></button><button type="button" data-ux-action="example">${esc(uxT('example'))}</button></div><p class="ux-hero-note">${esc(uxT('heroNote'))}</p></div><div class="ux-hero-visual"><span>${esc(uxT('visualKicker'))}</span><h3>${esc(uxT('visualTitle'))}</h3>${[0,1,2,3].map(i=>`<div class="ux-hero-line">${uxIcon('check')}<span>${esc(uxT('stage'+i))}</span></div>`).join('')}</div>`;
    const grid=document.createElement('div'); grid.className='ux-start-grid'; grid.innerHTML=[['upload','card0','card0p'],['check','card1','card1p'],['report','card2','card2p']].map(([icon,title,desc])=>`<article class="ux-start-card">${uxIcon(icon)}<h3>${esc(uxT(title))}</h3><p>${esc(uxT(desc))}</p></article>`).join('');
    const details=uxDisclosure('ux-guide-details','guide'); const content=document.createElement('div'); content.id='ux-guide-content'; content.append(...children); details.append(content); host.append(hero,grid,details);
  }
  function uxStage(n, scroll) {
    UX.stage=Math.max(0,Math.min(3,n));
    for(let i=0;i<4;i++) $('step'+(i+1)).hidden=i!==UX.stage;
    document.querySelectorAll('[data-ux-stage]').forEach(b=>{ if(+b.dataset.uxStage===UX.stage)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current'); b.disabled=!!S.empty&&+b.dataset.uxStage>0; });
    const caption=$('ux-stage-caption'); if(caption)caption.textContent=uxT('stepOf',{n:UX.stage+1});
    const prev=$('ux-prev'); if(prev)prev.hidden=UX.stage===0;
    const next=$('ux-next'); if(next){next.textContent=uxT('next'+(UX.stage+1));next.disabled=!!S.empty;}
    if(UX.ready&&!S.empty&&UX.signature)store.set('etape',UX.signature+'§'+UX.stage);
    if(scroll)$('ux-wizard').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }
  function uxRevealTarget(el) { if(!UX.ready||!el)return; const step=el.closest('[id^="step"]'); if(step&&/^step[1-4]$/.test(step.id))uxStage(+step.id.slice(-1)-1,false);
    /* un renvoi doit montrer sa cible, même masquée par un filtre ou une recherche */
    if(el.closest('#dossiers,#checks')&&(UX.filter!=='all'||UX.query)){UX.filter='all';UX.query='';$('ux-review-q').value='';uxFilterReview();}
    if(el.closest('#accounts')&&UX.accounts){UX.accounts='';$('ux-accounts-q').value='';uxFilterAccounts();} }
  function uxDecorateQuestions() {
    for(const card of document.querySelectorAll('#dossiers .dos')) {
      const body=card.querySelector('.dos-b'); if(!body||body.dataset.uxDone)continue; body.dataset.uxDone='1';
      const q=body.querySelector('.q'); if(!q)continue;
      const evidence=[]; for(const child of [...body.children]){if(child===q)break;evidence.push(child);}
      if(evidence.length){const d=uxDisclosure('','evidence','ux-evidence');d.removeAttribute('id');d.append(...evidence);body.append(d);}
    }
    for(const item of document.querySelectorAll('#checks li[data-id]')) {
      if(item.dataset.uxDone)continue; item.dataset.uxDone='1';const content=item.querySelector(':scope>div');if(!content)continue;
      const p=content.querySelector(':scope>p.small');
      if(p){const d=uxDisclosure('','questionDetails','ux-evidence');d.removeAttribute('id');d.append(p);content.append(d);}
      const id=item.dataset.id; const amount=id==='stock'?S.det.stockVente:id==='ct'?S.det.emprunts:id==='intpaid'?S.det.interetsPayes:null;
      if(amount!=null){const v=document.createElement('span');v.className='ux-check-value num';v.textContent=money(amount);content.querySelector('p')?.append(v);}
    }
  }
  /* sous « À traiter », un point qu'on vient de trancher reste affiché, le temps de le justifier : garde est refait au clic sur un filtre */
  const uxGarde = () => { UX.garde = new Set(uxReviewModels().filter(m => m.pending).map(m => m.kind + ':' + m.id)); };
  function uxFilterReview() {
    const models=uxReviewModels(), byId=new Map(models.map(m=>[m.kind+':'+m.id,m]));const query=UX.query.trim().toLocaleLowerCase();let shown=0;
    for(const [selector,kind] of [['#dossiers .dos','dos'],['#checks li[data-id]','check']]) for(const el of document.querySelectorAll(selector)){
      const model=byId.get(kind+':'+el.dataset.id);let visible=UX.filter==='all'||(UX.filter==='pending'?model?.pending||UX.garde.has(kind+':'+el.dataset.id):model?.done);
      if(query&&!el.textContent.toLocaleLowerCase().includes(query))visible=false;el.hidden=!visible;if(visible)shown++;
    }
    document.querySelectorAll('[data-ux-filter]').forEach(b=>{const key=b.dataset.uxFilter,n=key==='all'?models.length:models.filter(m=>key==='pending'?m.pending:m.done).length;b.setAttribute('aria-pressed',String(UX.filter===key));b.innerHTML=esc(uxT(key))+` <b>${n}</b>`;});
    const empty=$('ux-review-empty');if(empty){empty.hidden=shown>0||!!S.empty;empty.textContent=uxT(UX.filter==='pending'&&!query?'noPending':'noResults');}
    const auto=document.querySelector('#dossiers .dos-auto');if(auto)auto.hidden=UX.filter!=='all'||!!query;
    for(const h of document.querySelectorAll('#step3>h3.sep'))if(h.querySelector('[data-i18n="ds.global"]'))h.hidden=![...document.querySelectorAll('#checks>li')].some(li=>!li.hidden);
  }
  function uxFilterAccounts() {
    if(!UX.ready)return;const q=UX.accounts.trim().toLocaleLowerCase();let n=0;
    for(const group of document.querySelectorAll('#accounts details.grp')){let found=0;for(const row of group.querySelectorAll('tr')){const show=!q||row.textContent.toLocaleLowerCase().includes(q);row.hidden=!show;if(show){found++;n++;}}group.hidden=!found;if(q&&found)group.open=true;}
    const out=$('ux-account-found');if(out)out.textContent=uxT('accountFound',{n});
  }
  function uxSync() {
    if(!UX.ready||UX.enhancing)return;UX.enhancing=true;
    try {
      document.querySelectorAll('[data-ux-text]').forEach(el=>{el.textContent=uxT(el.dataset.uxText);});
      const nav={guide:['home','home'],dossiers:['files','files'],simulation:['simulation','calc'],rapport:['report','report'],methode:['method','help'],formation:['formation','learn']};
      for(const [id,[key,icon]] of Object.entries(nav)){const a=document.querySelector(`#tabs a[data-tab="${id}"]`);a.querySelector('.tn').innerHTML=uxIcon(icon);const label=a.querySelector('[data-i18n]');const compact=matchMedia('(max-width:760px)').matches;label.textContent=uxT(compact&&id==='simulation'?'mobileSimulation':compact&&id==='methode'?'mobileMethod':key);label.dataset.uxNav=key;}
      uxEnhanceGuide();$('ux-mes').hidden=!PJ.list.length;$('ux-mes').textContent=t('gd.liste',{n:PJ.list.length});$('ux-wizard').setAttribute('aria-label',uxT('steps'));
      const sig=S.empty?'':(S.sample?'example:':'')+S.name+'|'+S.id;
      if(sig!==UX.signature){const v=(store.get('etape')||'').split('§');UX.stage=!sig?0:v[0]===sig&&/^[0-3]$/.test(v[1])?+v[1]:S.sample?2:1;UX.filter='all';UX.query='';$('ux-review-q').value='';}
      UX.signature=sig;uxStage(UX.stage,false);
      for(let i=0;i<4;i++)$('ux-intro-'+i).textContent=uxT('intro'+i);
      $('ux-review-q').placeholder=uxT('search');$('ux-review-q').setAttribute('aria-label',uxT('search'));
      $('ux-accounts-q').placeholder=uxT('accountSearch');$('ux-accounts-q').setAttribute('aria-label',uxT('accountSearch'));
      $('ux-filter-row').setAttribute('aria-label',uxT('filters'));
      $('ux-file-details').hidden=!!S.empty;$('ux-file-label').textContent=S.empty?uxT('emptyLabel'):S.name;
      const n=uxPendingCount(),review=$('ux-review-cta');review.hidden=!!S.empty;review.querySelector('span').textContent=uxT(n===1?'reviewOne':n?'review':'reviewDone',{n});
      $('todo-count').textContent=n?uxT(n===1?'reviewOne':'review',{n}):uxT('done');$('todo-count').hidden=!!S.empty;
      $('todo-count').className='tag'+(n?'':' ok');$('ux-syn').hidden=!!S.empty;
      const due=document.querySelector('.result [data-i18n="r.due"]');if(due)due.textContent=uxT('estimated');
      const report=document.querySelector('.result .rpbtn');report.setAttribute('aria-disabled',String(!!S.empty));report.style.pointerEvents=S.empty?'none':'';report.style.opacity=S.empty?'.5':'';
      const badge=$('ux-mobile-result');badge.hidden=S.tab!=='simulation'||!!S.empty;badge.querySelector('strong').textContent=$('res-zakat').textContent;badge.setAttribute('aria-label',uxT('resultDetails')+' '+$('res-zakat').textContent);
      uxDecorateQuestions();uxFilterReview();uxFilterAccounts();
    } finally {UX.enhancing=false;}
  }
  function uxInit() {
    document.body.classList.add('ux');
    const rail=document.createElement('aside');rail.id='ux-rail';rail.className='ux-rail';const brand=document.createElement('div');brand.className='ux-brand';const logo=document.querySelector('header.top .logo').cloneNode();brand.append(logo,uxLabel('workspace'));rail.append(brand);
    rail.append($('tabs'));
    const foot=document.createElement('div');foot.className='ux-rail-foot';const title=document.createElement('strong');title.append(uxLabel('railTitle'));foot.append(title,uxLabel('railNote'));rail.append(foot);document.body.prepend(rail);
    const projectMore=uxDisclosure('ux-project-actions','projectMore','ux-more ux-project-actions');const projectMenu=document.createElement('div');projectMenu.className='ux-menu';projectMenu.append($('pj-liste'),$('pj-his'),$('pj-ren'),$('pj-exp'),$('pj-del'));projectMore.append(projectMenu);$('pjbar').append(projectMore);
    const wizard=document.createElement('nav');wizard.id='ux-wizard';wizard.className='ux-wizard';for(let i=0;i<4;i++){const b=document.createElement('button');b.type='button';b.dataset.uxStage=String(i);b.innerHTML=`<span class="ux-step-num">${i+1}</span><span data-ux-text="stage${i}">${esc(uxT('stage'+i))}</span>`;wizard.append(b);}$('tab-simulation').prepend(wizard);
    for(let i=0;i<4;i++){const intro=document.createElement('p');intro.id='ux-intro-'+i;intro.className='ux-step-intro';$('step'+(i+1)).querySelector('h2').after(intro);}
    const more=uxDisclosure('ux-import-settings','importMore');const mapping=$('mapfile').closest('.field');mapping.parentElement.classList.remove('cols2');more.append(mapping,$('cols'));$('step1').append(more);
    const fileDetails=uxDisclosure('ux-file-details','imported','sub ux-file-meta');const filename=document.createElement('span');filename.id='ux-file-label';filename.className='num small';fileDetails.querySelector('summary').append(filename);$('fileinfo').before(fileDetails);fileDetails.append($('fileinfo'));
    const pmore=uxDisclosure('ux-param-advanced','parametersMore');const pgrid=document.createElement('div');pgrid.className='fields cols2';for(const id of ['f-p-tauxp','f-p-tauxj','f-p-pxjust','f-p-mois'])pgrid.append($(id));pmore.append(pgrid);$('meth-card').before(pmore);
    const owner=document.createElement('div');owner.id='ux-owner-settings';owner.append($('f-p-forme'));$('forme-note').before(owner);
    const manual=uxDisclosure('ux-manual','manual');manual.append($('stk-box'),$('ori-box'),$('corrections'),$('loan-box'));const correctionHeading=[...$('step3').querySelectorAll('h3')].find(h=>h.querySelector('[data-i18n="c.h"]'));const correctionDesc=correctionHeading?.nextElementSibling;correctionHeading?.remove();correctionDesc?.remove();$('step3').append(manual);
    const filters=document.createElement('div');filters.className='ux-filter-tools';filters.innerHTML=`<div class="ux-filter-row" id="ux-filter-row" role="group">${['all','pending','done'].map(key=>`<button type="button" data-ux-filter="${key}">${esc(uxT(key))}</button>`).join('')}</div><div class="ux-search">${uxIcon('search')}<input type="search" id="ux-review-q" autocomplete="off"></div>`;$('dossiers').before(filters);filters.before($('enc-box'));
    const empty=document.createElement('p');empty.className='ux-empty-filter';empty.id='ux-review-empty';empty.hidden=true;$('checks').after(empty);
    const technical=uxDisclosure('ux-technical','technical','sub ux-tech');const techBody=document.createElement('div');technical.append(techBody);for(const id of ['nis-card','ind','hist-card','acc-card'])techBody.append($(id));document.querySelector('#tab-simulation .main').append(technical);
    const tools=document.createElement('div');tools.className='ux-stage-tools';tools.innerHTML='<span class="ux-stage-caption" id="ux-stage-caption"></span><button type="button" id="ux-prev" data-ux-text="previous"></button><button type="button" class="primary" id="ux-next"></button>';technical.before(tools);
    const search=document.createElement('div');search.className='ux-search ux-account-search';search.innerHTML=uxIcon('search')+'<input type="search" id="ux-accounts-q" autocomplete="off">';const found=document.createElement('p');found.className='ux-account-found';found.id='ux-account-found';found.setAttribute('aria-live','polite');$('accounts').before(search,found);
    const syn=uxDisclosure('ux-syn','range','calcbox');$('syn-box').before(syn);syn.append($('syn-box'));syn.open=true;
    const review=document.createElement('button');review.type='button';review.className='ux-review-cta';review.id='ux-review-cta';review.innerHTML='<span></span>'+uxIcon('layers');document.querySelector('.result dl').after(review);
    const extra=uxDisclosure('ux-export-more','exportMore','ux-more');const exportMenu=document.createElement('div');exportMenu.className='ux-menu';exportMenu.append($('btn-rp-xlsx'),$('btn-rp-save'),$('btn-rp-copy'));extra.append(exportMenu);$('btn-rp-pdf').after(extra);
    const mobile=document.createElement('button');mobile.type='button';mobile.id='ux-mobile-result';mobile.hidden=true;mobile.innerHTML='<span><span data-ux-text="estimated"></span><strong class="num"></strong></span>'+uxIcon('calc');document.body.append(mobile);
    if(!window.claude?.use){const note=document.createElement('div');note.className='card ux-host-note';note.innerHTML='<p data-ux-text="hostNote"></p><button type="button" data-ux-action="start" data-ux-text="importAction"></button>';$('tab-dossiers').prepend(note);}
    document.addEventListener('click',e=>{
      const step=e.target.closest('[data-ux-stage]');if(step){uxStage(+step.dataset.uxStage,true);return;}
      const filter=e.target.closest('[data-ux-filter]');if(filter){UX.filter=filter.dataset.uxFilter;uxGarde();uxFilterReview();return;}
      const action=e.target.closest('[data-ux-action]')?.dataset.uxAction;if(action==='start')nouveauDossier();else if(action==='dossiers')goTab('dossiers');else if(action==='example'){loadSample();goTab('simulation');uxStage(2,true);}
      if(!e.target.closest('.ux-more'))document.querySelectorAll('.ux-more[open]').forEach(d=>d.open=false);
    });
    $('ux-prev').addEventListener('click',()=>uxStage(UX.stage-1,true));$('ux-next').addEventListener('click',()=>{if(UX.stage===3)goTab('rapport');else uxStage(UX.stage+1,true);});
    $('ux-review-cta').addEventListener('click',()=>{goTab('simulation');UX.filter='pending';UX.query='';$('ux-review-q').value='';uxGarde();uxStage(2,true);uxFilterReview();});
    $('ux-review-q').addEventListener('input',e=>{UX.query=e.target.value;uxFilterReview();});$('ux-accounts-q').addEventListener('input',e=>{UX.accounts=e.target.value;uxFilterAccounts();});
    $('ux-mobile-result').addEventListener('click',()=>document.querySelector('.result').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
    $('btn-sample').addEventListener('click',()=>{UX.query='';$('ux-review-q').value='';UX.filter='all';uxStage(2,true);uxSync();});
    $('p-taux').addEventListener('change',()=>{if(S.tauxPerso)$('ux-param-advanced').open=true;});
    $('nis-open').addEventListener('click',()=>{$('ux-technical').open=true;},{capture:true});
    document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.ux-more[open]').forEach(d=>d.open=false);});
    matchMedia('(max-width:760px)').addEventListener('change',()=>uxSync());
    UX.ready=true;uxSync();
  }
