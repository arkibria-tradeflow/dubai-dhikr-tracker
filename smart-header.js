/* Mobile smart header: visible after upward scroll, hidden during downward
   reading. Clones only the active page's existing header; no content changes. */
(function installSmartScrollHeader(){
  'use strict';
  const maxWidth=767;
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


  const primary={today:['আজকের আমল','আজকের যিকির, দোয়া ও আমল'],worship:['ইবাদত','নামাজ, যিকির ও দোয়া'],quran:['আল-কুরআন','তিলাওয়াত ও বাংলা অর্থ'],stories:['ইসলামিক গল্প','ঈমান, শিক্ষা ও অনুপ্রেরণা'],more:['আরও','রেকর্ড, সেটিংস ও অন্যান্য']};
  const secondary={prayers:['নামাজ','পাঁচ ওয়াক্ত নামাজ'],duas:['দোয়া','বিভিন্ন পরিস্থিতির দোয়া'],night:['তাহাজ্জুদ','রাতের নফল নামাজ'],daily21:['দৈনিক যিকির','নিয়মিত যিকির ও তাসবিহ'],history:['আমার রেকর্ড','দৈনন্দিন আমলের ইতিহাস'],settings:['সেটিংস','ব্যক্তিগত পছন্দ ও ব্যবস্থাপনা']};
  const trail=[];let previousScreen=screen;
  const style=document.createElement('style');
  style.textContent='.native08-head{display:flex!important;align-items:center;gap:12px;min-height:60px;padding:8px 0!important;position:relative}.native08-copy{flex:1;min-width:0}.native08-copy strong,.native08-copy small{display:block}.native08-copy strong{font-size:18px;line-height:1.4}.native08-copy small{font-size:12px;opacity:.75}.native08-btn{min-width:44px;min-height:44px;border:0;border-radius:12px;background:transparent;color:inherit;font-size:22px}.native08-menu{position:absolute;right:0;top:100%;z-index:80;min-width:190px;padding:8px;border:1px solid currentColor;border-radius:12px;background:var(--paper,#102128);color:var(--ink,#fff);box-shadow:0 8px 24px #0004}.native08-menu button{display:block;width:100%;text-align:left;min-height:44px;background:transparent;border:0;color:inherit;padding:8px}.native08-menu[hidden]{display:none!important}.nav #nav.nav-in{display:grid!important;width:100%!important;max-width:600px!important;box-sizing:border-box!important;grid-template-columns:repeat(5,minmax(44px,1fr))!important;gap:0!important;padding:0!important;margin:0 auto!important}.nav #nav .nav-btn{width:100%!important;min-width:44px!important;max-width:none!important;box-sizing:border-box!important;min-height:58px!important;padding:4px!important}.nav-btn svg{width:24px;height:24px}.nav[hidden]{display:none!important}';
  document.head.appendChild(style);
  function decorate(){
    if(hiddenScreens.has(screen))return;
    const root=document.getElementById('root'),head=root?.querySelector(selector),copy=primary[screen]||secondary[screen];
    if(!head||!copy||head.classList.contains('native08-head'))return;
    head.classList.add('native08-head');
    head.replaceChildren();
    const lead=document.createElement('button');lead.className='native08-btn';lead.type='button';lead.dataset.native08=primary[screen]?'home':'back';lead.setAttribute('aria-label',primary[screen]?'হোম':'ফিরে যান');lead.textContent=primary[screen]?'☪':'‹';if(primary[screen]){lead.style.background='#6548a8';lead.style.color='white'}
    const title=document.createElement('div');title.className='native08-copy';const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=copy[0];small.textContent=copy[1];title.append(strong,small);
    const more=document.createElement('button');more.type='button';more.className='native08-btn';more.dataset.native08='menu';more.textContent='⋯';more.setAttribute('aria-label','অপশন');more.setAttribute('aria-expanded','false');
    const menu=document.createElement('div');menu.className='native08-menu';menu.hidden=true;
    for(const [action,label] of [['home','হোম'],['settings','সেটিংস ও থিম'],['font','লেখার আকার'],['location','অবস্থান ও নামাজের সময়']]){const b=document.createElement('button');b.type='button';b.dataset.native08=action;b.textContent=label;menu.append(b)}
    head.append(lead,title,more,menu);
  }
  function closeMenus(){document.querySelectorAll('.native08-menu').forEach(m=>{m.hidden=true;m.previousElementSibling?.setAttribute('aria-expanded','false')})}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){const open=document.querySelector('.native08-menu:not([hidden])');if(open){const trigger=open.previousElementSibling;closeMenus();trigger?.focus()}}});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-native08]');if(!b){if(!e.target.closest('.native08-menu'))closeMenus();return}const a=b.dataset.native08;if(a==='menu'){const m=b.nextElementSibling,was=m.hidden;closeMenus();m.hidden=!was;b.setAttribute('aria-expanded',String(was));if(was)m.querySelector('button')?.focus();return}closeMenus();if(a==='font'){readingSize=readingSize==='normal'?'large':'normal';safeWrite('dhikr_dubai_reading_size_v3',readingSize);render();return}if(a==='back'){const prior=trail.pop();screen=prior?.screen||'worship';previousScreen=screen;render();window.scrollTo(0,prior?.y||0);return}screen=a==='home'?'today':'settings';render();window.scrollTo(0,0)});

  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  function viewportY(){
    const max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    return clamp(window.scrollY||window.pageYOffset||0,0,max);
  }
  function enabled(){
    return window.innerWidth<=maxWidth&&!hiddenScreens.has(screen)&&
      !document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]')&&
      !document.body.classList.contains('focus-mode')&&
      !document.querySelector('.bk-overlay,.geo-overlay,.dua-flow-overlay:not([hidden])');
  }
  function show(next){
    next=Boolean(next&&source&&enabled()&&viewportY()>source.getBoundingClientRect().height+18);
    if(next===visible)return;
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
    if(signature===sourceSignature)return;
    sourceSignature=signature;
    const cloned=source.cloneNode(true);
    cloned.removeAttribute('id');
    cloned.removeAttribute('aria-hidden');
    cloned.inert=false;
    cloned.classList.add('smart-head-content');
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
    show(false);
    if(previousScreen!==screen){trail.push({screen:previousScreen,y:lastY});if(trail.length>40)trail.shift();previousScreen=screen;}
    const output=previousRender();
    decorate();
    rebuild();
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
  decorate();
  rebuild();
  lastY=viewportY();
})();
