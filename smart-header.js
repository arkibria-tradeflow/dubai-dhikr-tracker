/* Mobile smart header: visible after upward scroll, hidden during downward
   reading. Clones only the active page's existing header; no content changes. */
(function installSmartScrollHeader(){
  'use strict';
  const maxWidth=767;
  const installed=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  const hiddenScreens=new Set([
    'focus','quran-reader','dua-reader','night-reader','daily21-reader',
    'asma-reader','asma-list'
  ]);
  const selector='.ex-top,.ex-backhead,.v2-simple-header,.header,.salah-head';
  let source=null,sourceSignature='',activeScreen=null,visible=false;
  let lastY=0,upTravel=0,downTravel=0,queued=false;
  const bar=document.createElement('div');
  bar.className='smart-head';
  bar.id='smart-mobile-header';
  bar.setAttribute('aria-hidden','true');
  bar.inert=true;
  document.body.appendChild(bar);

  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function viewportY(){
    const max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    return clamp(window.scrollY||window.pageYOffset||0,0,max);
  }
  function enabled(){
    return !installed()&&window.innerWidth<=maxWidth&&!hiddenScreens.has(screen)&&
      !document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]')&&
      !document.body.classList.contains('focus-mode')&&
      !document.querySelector('.bk-overlay,.geo-overlay,.dua-flow-overlay:not([hidden])');
  }
  function show(next){
    next=Boolean(next&&source&&enabled()&&viewportY()>source.getBoundingClientRect().height+18);
    if(next===visible)return;
    closeMenu(false);
    visible=next;
    bar.classList.toggle('is-visible',visible);
    bar.setAttribute('aria-hidden',visible?'false':'true');
    bar.inert=!visible;
    if(source){
      if(visible){source.setAttribute('aria-hidden','true');source.inert=true}
      else {source.removeAttribute('aria-hidden');source.inert=false}
    }
  }
  function findSource(){
    const root=document.getElementById('root');
    if(!root||!enabled())return null;
    return root.querySelector(selector);
  }
  // C02-C: retain existing header controls and add secondary navigation in place.
  const secondary={
    prayers:['নামাজ','পাঁচ ওয়াক্ত নামাজ','worship'],
    duas:['দোয়া','বিভিন্ন পরিস্থিতির দোয়া','worship'],
    night:['তাহাজ্জুদ','রাতের নফল নামাজ','worship'],
    daily21:['দৈনিক যিকির','নিয়মিত যিকির ও তাসবিহ','worship'],
    'asma-list':['আসমাউল হুসনা','আল্লাহর সুন্দর নামসমূহ','worship'],
    history:['আমার রেকর্ড','দৈনন্দিন আমলের ইতিহাস','more'],
    settings:['সেটিংস','ব্যক্তিগত পছন্দ ও ব্যবস্থাপনা','more']
  };
  const visits=[];
  let previousY=window.scrollY||0;
  window.addEventListener('scroll',()=>{if(lastPage===screen)previousY=window.scrollY||0},{passive:true});
  let lastPage=screen;
  function decorateSecondary(){
    if(lastPage!==screen){visits.push({page:lastPage,y:previousY});if(visits.length>40)visits.shift();lastPage=screen}
    const info=secondary[screen];
    if(!info)return;
    const root=document.getElementById('root');
    const head=root?.querySelector(selector);
    if(!head||head.querySelector('[data-native08-secondary]'))return;
    const group=document.createElement('div');
    group.dataset.native08Secondary='';
    group.style.cssText='display:flex;align-items:center;gap:8px;min-width:0;flex:1';
    const back=document.createElement('button');
    back.type='button';
    back.dataset.native08Back='';
    back.setAttribute('aria-label','আগের পৃষ্ঠায় ফিরে যান');
    back.style.cssText='min-width:44px;min-height:44px;flex:0 0 44px;border-radius:12px;background:transparent;color:inherit;border:1px solid currentColor';
    back.textContent='←';
    const copy=document.createElement('div');
    copy.style.cssText='min-width:0;flex:1;text-align:left';
    const title=document.createElement('strong');
    title.style.cssText='display:block;font-size:var(--native08-title-size);line-height:1.35';
    title.textContent=info[0];
    const sub=document.createElement('small');
    sub.style.cssText='display:block;font-size:var(--native08-subtitle-size);line-height:1.4';
    sub.textContent=info[1];
    copy.append(title,sub);group.append(back,copy);
    const mark=head.querySelector('.ex-appmark,.brand');
    if(mark)mark.replaceWith(group);
    else if(head.matches('.ex-backhead')){
      const oldBack=head.querySelector('button');
      const oldTitle=head.querySelector('span');
      if(oldBack&&oldTitle){oldBack.replaceWith(group);oldTitle.remove()}
    }
  }
  document.addEventListener('click',event=>{
    if(!event.target.closest('[data-native08-back]'))return;
    event.preventDefault();event.stopImmediatePropagation();
    const fallback=secondary[screen]?.[2]||'today';
    let dest=visits.pop();
    while(dest?.page===screen)dest=visits.pop();
    screen=dest?.page||fallback;lastPage=screen;
    render();window.scrollTo({top:installed()?(dest?.y||0):0,behavior:'instant'});
  },true);
  // C02-D: one shared popover, using existing delegated application actions.
  let menu=null,menuTrigger=null,menuY=0;
  function closeMenu(restore=false){
    if(!menu)return;
    menu.remove();menu=null;
    menuTrigger?.setAttribute('aria-expanded','false');
    if(restore&&menuTrigger?.isConnected&&!menuTrigger.closest('[inert]'))menuTrigger.focus();
    menuTrigger=null;
  }
  function decorateMenu(){
    if(hiddenScreens.has(screen))return;
    const head=document.getElementById('root')?.querySelector(selector);
    if(!head)return;
    head.querySelectorAll('.ex-top-action,.geo-header-pin,[data-native08-theme]').forEach(el=>el.remove());
    if(head.querySelector('[data-native08-menu]'))return;
    const trigger=document.createElement('button');
    trigger.type='button';trigger.dataset.native08Menu='';
    trigger.setAttribute('aria-label','আরও বিকল্প');
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.style.cssText='min-width:44px;min-height:44px;flex:0 0 44px;border:1px solid currentColor;border-radius:12px;background:transparent;color:inherit;font-size:24px';
    trigger.textContent='⋮';
    head.appendChild(trigger);
  }
  document.addEventListener('zikr:theme-changed',()=>closeMenu(true));
  function openMenu(trigger){
    if(menu){closeMenu(true);return}
    menuY=viewportY();menuTrigger=trigger;trigger.setAttribute('aria-expanded','true');
    menu=document.createElement('div');
    menu.className='native08-menu-panel';
    menu.setAttribute('role','dialog');menu.setAttribute('aria-label','আরও বিকল্প');
    menu.style.cssText='position:fixed;z-index:1000;right:16px;max-width:calc(100vw - 32px);width:240px;padding:8px;border:1px solid #507159;border-radius:12px;background:#143c31;color:#f5efda;box-shadow:0 8px 24px #0005;max-height:65dvh;overflow:auto';
    menu.style.top=Math.min(trigger.getBoundingClientRect().bottom+8,Math.max(8,window.innerHeight-260))+'px';
    const items=[['হোম','nav','today'],['লেখার আকার','font-size',''],['সেটিংস','nav','settings']];
    for(const [label,action,value] of items){
      const b=document.createElement('button');b.type='button';b.textContent=label;
      b.style.cssText='display:block;width:100%;min-height:44px;text-align:left;padding:8px 12px;background:transparent;color:inherit;border:0;border-radius:8px;font:inherit';
      if(action==='theme')b.dataset.native08Theme='';
      else if(action==='geo')b.dataset.geo=value;
      else {b.dataset.action=action;if(value)b.dataset.screen=value}
      menu.appendChild(b);
    }
    document.body.appendChild(menu);menu.querySelector('button').focus({preventScroll:true});
  }
  document.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-native08-menu]');
    if(trigger){event.preventDefault();event.stopImmediatePropagation();openMenu(trigger);return}
    if(menu&&!menu.contains(event.target))closeMenu(false);
    else if(menu&&event.target.closest('button')){const current=menu;queueMicrotask(()=>{if(menu===current)closeMenu(false)})}
  },true);
  document.addEventListener('keydown',event=>{
    if(menu&&event.key==='Escape'){event.preventDefault();closeMenu(true)}
  });
  window.addEventListener('resize',()=>{if(!menu)return;if(menuTrigger?.isConnected){menu.style.top=Math.min(menuTrigger.getBoundingClientRect().bottom+8,Math.max(8,window.innerHeight-260))+'px';menuY=viewportY()}else closeMenu(false)});
  window.addEventListener('scroll',()=>{if(menu&&Math.abs(viewportY()-menuY)>8&&!menuTrigger?.closest('#root'))closeMenu(false)},{passive:true});
  function rebuild(){
    const candidate=findSource();
    const changedScreen=activeScreen!==screen;
    if(changedScreen||candidate!==source){
      show(false);
      if(source&&source.isConnected){source.removeAttribute('aria-hidden');source.inert=false}
      source=candidate;
      activeScreen=screen;
      upTravel=downTravel=0;
    }
    if(!source){
      sourceSignature='';
      bar.replaceChildren();
      return;
    }
    const signature=source.outerHTML;
    if(signature===sourceSignature&&bar.firstElementChild)return;
    sourceSignature=signature;
    const cloned=source.cloneNode(true);
    cloned.removeAttribute('id');
    cloned.removeAttribute('aria-hidden');
    cloned.inert=false;
    cloned.classList.add('smart-head-content');
    cloned.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    cloned.querySelectorAll('[data-native08-menu]').forEach(el=>el.setAttribute('aria-expanded','false'));
    // Keep legacy actions until their regression coverage is migrated; compact only the floating copy.
    cloned.style.gap='4px';
    cloned.querySelectorAll('button').forEach(el=>{el.style.flexShrink='0'});
    const heading=cloned.querySelector('.ex-appmark,[data-native08-secondary],.brand');
    if(heading){heading.style.minWidth='0';heading.style.overflow='hidden';heading.querySelectorAll('strong,small').forEach(el=>{el.style.whiteSpace='nowrap';el.style.overflow='hidden';el.style.textOverflow='ellipsis'})}
    const wrap=document.createElement('div');
    wrap.className='smart-head-inner';
    wrap.appendChild(cloned);
    if(source.matches('.ex-top')){
      const top=document.createElement('button');
      top.type='button';
      top.className='smart-head-top';
      top.setAttribute('data-smart-head','top');
      top.setAttribute('aria-label','পৃষ্ঠার শুরুতে যান');
      top.textContent='↑';
      cloned.appendChild(top);
    }
    bar.replaceChildren(wrap);
    if(visible){
      bar.setAttribute('aria-hidden','false');
      bar.inert=false;
      source.setAttribute('aria-hidden','true');
      source.inert=true;
    }
  }
  function update(){
    queued=false;
    const now=viewportY();
    if(!enabled()){
      show(false);
      lastY=now;
      upTravel=downTravel=0;
      return;
    }
    if(!source||!source.isConnected){rebuild()}
    if(!source){lastY=now;return}
    const delta=now-lastY;
    lastY=now;
    if(now<Math.max(72,source.offsetHeight+12)){
      show(false);upTravel=downTravel=0;return;
    }
    if(menu&&menuTrigger?.closest('#root'))return;
    if(Math.abs(delta)<1)return;
    if(delta<0){
      upTravel=Math.min(100,upTravel-delta);
      downTravel=0;
      if(upTravel>=13)show(true);
    }else{
      downTravel=Math.min(100,downTravel+delta);
      upTravel=0;
      if(downTravel>=9)show(false);
    }
  }
  function queue(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(update);
  }
  const previousRender=render;
  render=function(){
    // Hide before the app replaces the old header so no stale header can stay interactive.
    const keepMenu=menu&&activeScreen===screen&&menuTrigger?.closest('#root');
    const retainedMenu=keepMenu?menu:null;
    if(!keepMenu)closeMenu(false);
    show(false);
    document.getElementById('p10-header-host')?.replaceChildren();
    const output=previousRender();
    decorateSecondary();
    decorateMenu();
    markInstalledHeader();
    rebuild();
    if(retainedMenu&&menu===retainedMenu){
      const trigger=document.querySelector('#p10-header-host [data-native08-menu],#root [data-native08-menu]');
      if(trigger){menuTrigger=trigger;trigger.setAttribute('aria-expanded','true');menuY=viewportY();menu.style.top=Math.min(trigger.getBoundingClientRect().bottom+8,Math.max(8,window.innerHeight-260))+'px';}
      else closeMenu(false);
    }
    lastY=viewportY();
    return output;
  };
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',()=>{show(false);rebuild();lastY=viewportY();queue()},{passive:true});
  window.addEventListener('pageshow',()=>{show(false);rebuild();lastY=viewportY()});
  document.addEventListener('focusin',event=>{
    if(event.target?.matches('input,textarea,select,[contenteditable="true"]'))show(false);
  },true);
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-smart-head="top"]');
    if(!button)return;
    event.preventDefault();event.stopPropagation();
    show(false);
    window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  },true);
  function markInstalledHeader(){
    const head=document.getElementById('root')?.querySelector(selector);
    if(!installed()||window.innerWidth>maxWidth||!head||hiddenScreens.has(screen)||document.body.classList.contains('focus-mode'))return;
    let host=document.getElementById('p10-header-host');
    if(!host){host=document.createElement('div');host.id='p10-header-host';document.body.prepend(host);}
    const spacer=document.createElement('div');spacer.className='p10-header-spacer';spacer.setAttribute('aria-hidden','true');
    head.before(spacer);head.classList.add('p10-native-header');host.replaceChildren(head);
  }
  decorateSecondary();
  decorateMenu();
  markInstalledHeader();
  rebuild();
  lastY=viewportY();
})();
