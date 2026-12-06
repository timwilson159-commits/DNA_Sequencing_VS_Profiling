'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

/* ---------- progress ---------- */
const PROG={
  get(){try{return JSON.parse(localStorage.getItem('dnalabs')||'{}')}catch(e){return {}}},
  done(id){try{const p=this.get();p[id]=1;localStorage.setItem('dnalabs',JSON.stringify(p))}catch(e){}}
};

/* ---------- toast / modal ---------- */
function toast(msg,kind='info'){
  let box=$('#toasts'); if(!box){box=document.createElement('div');box.id='toasts';document.body.appendChild(box);}
  const t=document.createElement('div');t.className='toast '+kind;t.innerHTML=msg;box.appendChild(t);if(kind==='bad')SFX.bad();else if(kind==='good')SFX.good();
  setTimeout(()=>t.remove(),4200);
}
function modal(html,actions){
  const m=document.createElement('div');m.className='modal';
  m.innerHTML='<div class="modal-box">'+html+'<div class="modal-actions"></div></div>';
  (actions||[]).forEach(a=>{const b=document.createElement('button');b.className='btn '+(a.cls||'');b.textContent=a.label;
    b.onclick=()=>{a.fn&&a.fn();m.remove();};$('.modal-actions',m).appendChild(b);});
  document.body.appendChild(m);fixImgs(m);return m;
}
function stepperHTML(names,cur){
  return '<div class="stepper">'+names.map((n,i)=>`<span class="${i===cur?'on':i<cur?'past':''}">${i<cur?'✓ ':''}${n}</span>`).join('')+'</div>';
}

/* ---------- images with drawn placeholders ---------- */
function phSVG(kind,alt,hue,src){
  const h=hue,bg=`hsl(${h},35%,22%)`,bg2=`hsl(${(h+30)%360},35%,12%)`;
  let art='';
  if(kind==='person'){
    art=`<circle cx="60" cy="48" r="20" fill="hsl(${h},25%,72%)"/><ellipse cx="60" cy="112" rx="38" ry="32" fill="hsl(${h},30%,45%)"/>`;
  }else if(kind==='creature'){
    art=`<path d="M22 70 Q4 50 14 34 Q30 48 36 62Z" fill="hsl(${h},55%,45%)"/><ellipse cx="56" cy="72" rx="34" ry="24" fill="hsl(${h},60%,55%)"/><circle cx="88" cy="56" r="15" fill="hsl(${h},60%,60%)"/><circle cx="93" cy="52" r="4" fill="#fff"/><circle cx="94" cy="52" r="2" fill="#111"/><circle cx="46" cy="66" r="4" fill="hsl(${h},60%,38%)"/><circle cx="62" cy="78" r="5" fill="hsl(${h},60%,38%)"/><path d="M82 42 L88 28 L94 42Z" fill="hsl(${h},60%,45%)"/>`;
  }else{
    art=`<rect x="26" y="24" width="68" height="50" rx="4" fill="none" stroke="hsl(${h},30%,65%)" stroke-width="3"/><path d="M26 74 L48 48 L64 64 L76 52 L94 74Z" fill="hsl(${h},30%,45%)"/><circle cx="78" cy="38" r="6" fill="hsl(${h},50%,70%)"/>`;
  }
  const name=esc(alt).slice(0,26),file=esc(src||'').replace('images/','');
  return `<svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g${h}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs><rect width="120" height="120" fill="url(#g${h})"/>${art}<text x="60" y="104" text-anchor="middle" font-size="7" fill="#fff" opacity=".8" font-family="sans-serif">${name}</text><text x="60" y="114" text-anchor="middle" font-size="5" fill="#fff" opacity=".45" font-family="monospace">${file}</text></svg>`;
}
function fallbackImg(i){
  if(i.dataset.done)return;
  const d=document.createElement('div');
  d.className='ph '+i.className;
  d.innerHTML=phSVG(i.dataset.kind||'scene',i.alt,+i.dataset.hue||210,i.dataset.src);
  i.dataset.done=1;i.replaceWith(d);
}
function fixImgs(root=document){$$('img[data-kind]',root).forEach(i=>{if(i.complete&&i.naturalWidth===0)fallbackImg(i);});}
function IMGT(src,alt,o={}){
  return `<img class="${o.cls||'portrait'}" src="images/${src}" alt="${esc(alt)}" data-kind="${o.kind||'scene'}" data-hue="${o.hue||210}" data-src="images/${src}" onerror="fallbackImg(this)">`;
}
function personCard(p,extra=''){
  return `<div class="person ${extra}" data-id="${p.id}">${IMGT(p.img,p.name,{kind:'person',hue:p.hue})}<div class="pb"><b>${esc(p.name)}</b><span class="muted">${esc(p.sub||'')}</span></div></div>`;
}

/* ---------- mini pipeline (extract -> PCR -> gel) ---------- */
function runPipeline(root,steps,onDone){
  root.innerHTML=steps.map((s,i)=>`<div class="pipe"><div class="pipe-ico">${s.icon}</div><div class="pipe-body"><h4>${i+1}. ${s.title}</h4><p>${s.text}</p><div class="bar"><i></i></div></div><button class="btn" ${i?'disabled':''}>${s.btn}</button></div>`).join('');
  const rows=$$('.pipe',root);
  rows.forEach((row,i)=>{
    $('button',row).onclick=async()=>{
      const b=$('button',row);b.disabled=true;const bar=$('.bar i',row);
      bar.style.transition='width 1.3s linear';bar.style.width='100%';SFX.process(1.3);
      await sleep(1350);row.classList.add('done');b.textContent='✓ Done';SFX.done();
      if(rows[i+1])$('button',rows[i+1]).disabled=false;else onDone();
    };
  });
}

/* ---------- STR data (simplified, teaching frequencies) ---------- */
const LOCI=[
 {name:'TH01',base:150,alleles:[5,6,7,8,9,10,11],freq:[.02,.12,.14,.22,.20,.20,.10]},
 {name:'D3S1358',base:110,alleles:[12,13,14,15,16,17,18],freq:[.04,.08,.12,.25,.26,.17,.08]},
 {name:'vWA',base:130,alleles:[13,14,15,16,17,18,19,20],freq:[.02,.10,.12,.23,.22,.16,.10,.05]},
 {name:'FGA',base:120,alleles:[18,19,20,21,22,23,24,25],freq:[.03,.07,.14,.15,.19,.18,.14,.10]},
 {name:'D8S1179',base:140,alleles:[8,9,10,11,12,13,14,15],freq:[.02,.08,.10,.14,.26,.20,.14,.06]},
 {name:'D21S11',base:100,alleles:[27,28,29,30,31,32,33,34],freq:[.04,.16,.10,.14,.20,.16,.12,.08]},
 {name:'D18S51',base:160,alleles:[12,13,14,15,16,17,18,19],freq:[.12,.14,.17,.15,.13,.12,.09,.08]},
 {name:'D5S818',base:170,alleles:[8,9,10,11,12,13,14],freq:[.05,.07,.12,.14,.25,.22,.15]}
];
const fq=(L,a)=>L.freq[L.alleles.indexOf(a)];
const sortG=g=>g.slice().sort((x,y)=>x-y);
const sameG=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function genoFreq(L,g){const p=fq(L,g[0]),q=fq(L,g[1]);return g[0]===g[1]?p*p:2*p*q;}
function pickAllele(L,exclude=[]){
  const idx=L.alleles.map((a,i)=>i).filter(i=>!exclude.includes(L.alleles[i]));
  let tot=idx.reduce((s,i)=>s+L.freq[i],0),r=Math.random()*tot;
  for(const i of idx){r-=L.freq[i];if(r<=0)return L.alleles[i];}
  return L.alleles[idx[idx.length-1]];
}
const randGeno=L=>sortG([pickAllele(L),pickAllele(L)]);
const fmtOdds=x=>'1 in '+Math.round(1/x).toLocaleString('en-US');

/* HTML gel for one locus. lanes: [{id,label,alleles:[a,b],cls,foot,mark:{allele:'pat'}}] */
function gelHTML(L,lanes,o={}){
  const H=o.h||320,pad=10,rs=L.alleles;
  const sMin=L.base+4*rs[0]-5,sMax=L.base+4*rs[rs.length-1]+5;
  const y=r=>pad+(sMax-(L.base+4*r))/(sMax-sMin)*H;
  const bh=H+2*pad;
  let h=`<div class="gel"><div class="gel-inner"><div class="lane ladder"><div class="lane-label">Ladder<br>(repeats)</div><div class="well"></div><div class="lane-body" style="height:${bh}px">`;
  rs.forEach(r=>{h+=`<div class="ladder-num" style="top:${y(r)}px">${r}</div><div class="band" style="top:${y(r)-1}px"></div>`;});
  h+='</div></div>';
  lanes.forEach(l=>{
    const homo=l.alleles[0]===l.alleles[1];
    h+=`<div class="lane ${l.cls||''}" data-lane="${l.id}"><div class="lane-label">${esc(l.label)}</div><div class="well"></div><div class="lane-body" style="height:${bh}px">`;
    [...new Set(l.alleles)].forEach(a=>{
      h+=`<div class="band ${homo?'homo':''}" data-lane="${l.id}" data-allele="${a}" style="top:${y(a)-3}px" title="${esc(l.label)}: ${a} repeats (${L.base+4*a} bp)"></div>`;
    });
    h+='</div>'+(l.foot?`<div class="lane-foot">${l.foot}</div>`:'')+'</div>';
  });
  h+='<div class="guide"></div></div></div>';
  return h;
}
function attachGuide(root){
  const inner=$('.gel-inner',root);if(!inner)return;const g=$('.guide',inner);
  inner.addEventListener('pointermove',e=>{const r=inner.getBoundingClientRect();g.style.display='block';g.style.top=(e.clientY-r.top)+'px';});
  inner.addEventListener('pointerleave',()=>{g.style.display='none';});
}

/* ---------- sound effects (WebAudio, no files) ---------- */
const SFX=(()=>{
  let ctx=null,muted=false;
  try{muted=localStorage.getItem('dnalabs_mute')==='1';}catch(e){}
  const ac=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(ctx&&ctx.state==='suspended')ctx.resume();return ctx;};
  function tone(f,t0,dur,type='sine',vol=.15,slide){
    const c=ac();if(!c||muted)return;
    const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+t0;
    o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.05);
  }
  function noise(dur,vol,f0,f1){
    const c=ac();if(!c||muted)return;
    const n=Math.floor(c.sampleRate*dur),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const s=c.createBufferSource();s.buffer=b;const bp=c.createBiquadFilter();bp.type='bandpass';bp.Q.value=4;
    bp.frequency.setValueAtTime(f0,c.currentTime);bp.frequency.exponentialRampToValueAtTime(f1,c.currentTime+dur);
    const g=c.createGain();g.gain.setValueAtTime(vol,c.currentTime);g.gain.linearRampToValueAtTime(0,c.currentTime+dur);
    s.connect(bp);bp.connect(g);g.connect(c.destination);s.start();
  }
  const NOTE={A:523.25,C:587.33,G:659.25,T:783.99};
  return {
    get muted(){return muted;},
    toggle(){muted=!muted;try{localStorage.setItem('dnalabs_mute',muted?'1':'0')}catch(e){}if(!muted)this.click();return muted;},
    click(){tone(660,0,.05,'square',.04);},
    pick(){tone(440,0,.07,'triangle',.1);},
    good(){tone(523,0,.12,'triangle',.14);tone(784,.1,.2,'triangle',.14);},
    bad(){tone(190,0,.25,'sawtooth',.08,110);},
    process(d=1.3){noise(d,.08,300,2600);tone(110,0,d,'sine',.05,240);},
    done(){tone(880,0,.1,'sine',.12);tone(1175,.09,.16,'sine',.12);},
    base(b){tone(NOTE[b]||600,0,.12,'triangle',.13);},
    join(){tone(392,0,.1,'triangle',.14);tone(587,.09,.18,'triangle',.14);},
    exclude(){tone(340,0,.12,'sawtooth',.06,190);},
    win(){[523,659,784,1047].forEach((f,i)=>tone(f,i*.12,.25,'triangle',.15));tone(1047,.55,.55,'triangle',.12);},
    lose(){tone(300,0,.25,'sawtooth',.1,200);tone(220,.22,.4,'sawtooth',.1,140);}
  };
})();
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button,.pick,.cl,.cp,.zone')&&!e.target.closest('[data-nosfx]'))SFX.click();},true);
document.addEventListener('DOMContentLoaded',()=>{
  const h=$('header.top');if(!h)return;
  const b=document.createElement('button');b.className='btn';b.style.cssText='margin-left:auto;padding:5px 12px;font-size:13px';b.setAttribute('data-nosfx','1');
  const upd=()=>b.textContent=SFX.muted?'🔇 Sound off':'🔊 Sound on';
  b.onclick=()=>{SFX.toggle();upd();};upd();h.appendChild(b);
});

/* ---------- score + completion page ---------- */
const Score={n:0,miss(){this.n++;SFX.bad();},reset(){this.n=0;}};
function completePage(root,o){
  SFX.win();PROG.done(o.id);
  root.innerHTML=`<div class="card complete"><div class="trophy">🏆</div><h2>${o.title}</h2><p class="muted" style="margin:0 0 10px">${o.sub||''}</p>
  <div class="stats">${o.stats.map(s=>`<div><b>${s[1]}</b><span>${s[0]}</span></div>`).join('')}</div>
  ${o.extra||''}
  <div class="learned"><b>What you did</b><ul>${o.learned.map(l=>`<li>${l}</li>`).join('')}</ul></div>
  <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="cp_replay">↻ Play again</button>${o.next?`<a class="btn primary" href="${o.next.href}">${o.next.label} →</a>`:''}<a class="btn" href="index.html">All labs</a></div></div>`;
  $('#cp_replay').onclick=o.replay;
}
