(()=>{const R=document.documentElement,$=(s,n=document)=>n.querySelector(s),$$=(s,n=document)=>[...n.querySelectorAll(s)];
// language: Korean until somebody picks English
$('[data-lang]').addEventListener('click',()=>{const l=R.dataset.l==='ko'?'en':'ko';R.dataset.l=R.lang=l;try{localStorage.familyLang2=l}catch(e){}});
// the way down: which year is on screen, and who of the two lines was alive in it (counted age, as the family books count)
const yr=$('#yr');if(yr){const L=JSON.parse($('#living').textContent),A=$('#alive');let shown='',year=0,tick=0;
// the year belongs to what lies on the reading line, 45% down. It stands still while a dated thing passes and falls in the space between two. Notes side by side share the row's height. Over a list of a whole age (clan leaf, map, documents, stories) the span of that age stands instead of a year.
const T=$$('[data-y]').filter(b=>!b.parentElement.closest('[data-y]')).map(b=>({b,y:+b.dataset.y,k:$$('[data-y]',b),span:b.dataset.span||b.matches('.book,.where,.shelf,.tales')&&b.closest('.age').dataset.span}));
const box=e=>e.getBoundingClientRect(),foot=N=>{const [l]=N.reduce((p,e)=>e[0].bottom>=p[0].bottom?e:p);return [l.bottom,Math.min(...N.filter(([r])=>Math.abs(r.top-l.top)<4).map(n=>n[1]))]},ends=t=>t.k.length?foot(t.k.map(e=>[box(e),+e.dataset.y]))[1]:t.y,mix=(a,z,f)=>Math.round(a+(z-a)*Math.min(1,Math.max(0,f)));
const read=m=>{let k=T.findIndex(t=>box(t.b).bottom>m);if(k<0)k=T.length-1;const t=T[k],q=box(t.b);
if(m<q.top&&k){const p=T[k-1],l=box(p.b).bottom;if(p.span&&t.span)return p.span;const z=t.span?ends(p):t.y,a=p.span?z:ends(p);return mix(a,z,(m-l)/(q.top-l))}
if(t.span)return t.span;if(!t.k.length)return t.y;
const N=t.k.map(e=>[box(e),+e.dataset.y]).filter(([r])=>r.height),on=N.filter(([r])=>r.top<=m&&r.bottom>m);
if(on.length){const a=Math.min(...on.map(([r])=>r.top)),z=Math.max(...on.map(([r])=>r.bottom)),Y=N.filter(([r])=>on.some(([o])=>Math.abs(o.top-r.top)<4)).map(n=>n[1]).sort((p,q)=>q-p);return Y[Math.min(Y.length-1,Math.floor((m-a)/(z-a)*Y.length))]}
const past=N.filter(([r])=>r.bottom<=m),up=past.length&&foot(past),dn=N.filter(([r])=>r.top>m).sort((p,q)=>p[0].top-q[0].top)[0];
return !up?t.y:!dn?up[1]:mix(up[1],dn[1],(m-up[0])/(dn[0].top-up[0]))};
const at=()=>{tick=0;const v=read(innerHeight*.45);
const under=e=>{const q=box(e);return q.top<=130&&q.bottom>200};/* the paper that lies under the year, not the one in mid-screen */const a=$$('main [data-age]').filter(under).pop()?.dataset.age;if(a&&R.dataset.age!==a)R.dataset.age=a;document.body.classList.toggle('over',$$('.sitter').some(under));if(v===year)return;year=v;yr.textContent=v;const whole=typeof v==='string';yr.parentElement.classList.toggle('long',whole);
const w=whole?[]:L.filter(p=>p[2]<=v&&p[3]>=v).sort((p,q)=>p[2]-q[2]),key=w.map(p=>p[0]).join();
if(key!==shown){const old=new Set(shown.split(','));shown=key;A.innerHTML=w.map(p=>`<li class="${p[4]}"${old.has(p[0])?' style="animation:none"':''}><a href="#p=${encodeURIComponent(p[0])}">${p[1]}</a> <span></span></li>`).join('')}
[...A.children].forEach((li,i)=>li.lastElementChild.textContent=v-w[i][2]+1)};
const go=()=>tick||=requestAnimationFrame(at);addEventListener('scroll',go,{passive:true});addEventListener('resize',go);at()}
// a stone is read line by line
$$('.strokes').forEach(o=>{const b=$$('button',o);o.addEventListener('click',e=>{const x=e.target.closest('button');if(x)b.forEach(y=>y.setAttribute('aria-pressed',y===x))});o.addEventListener('keydown',e=>{const k={ArrowLeft:1,ArrowRight:-1}[e.key];if(!k)return;const n=b[b.indexOf(document.activeElement)+k];if(n){n.focus();n.click();e.preventDefault()}});o.scrollLeft=o.scrollWidth});
// a clan-book leaf opens at its right edge, where the oldest name stands
const right=()=>$$('.leaf ol').forEach(o=>o.scrollLeft=o.scrollWidth);right();addEventListener('load',right);
})();

// a tap on an age in the list goes there and closes the list
document.getElementById('ages')?.addEventListener('click',e=>{if(e.target.closest('a'))e.currentTarget.hidePopover()});

// The wall: one kind at a time, wall or index, and the paper of the age on screen. The address keeps the choice (?k=…&v=list).
(()=>{const W=document.getElementById('wall');if(!W)return;const R=document.documentElement,$$=(s,n=document)=>[...n.querySelectorAll(s)],L=document.getElementById('list'),q=new URLSearchParams(location.search);let k=q.get('k')||'',v=q.get('v')==='list'?'list':'wall';
const draw=()=>{if(k&&!$$('[data-kind]').some(b=>b.dataset.kind===k))k='';W.classList.toggle('some',!!k);$$('[data-k]').forEach(e=>e.hidden=!!k&&e.dataset.k!==k);$$('.stack,.hangs',W).forEach(e=>e.hidden=!!k&&!e.querySelector('[data-k]:not([hidden])'));
$$('.wall',W).forEach(s=>s.hidden=!s.querySelector('[data-k]:not([hidden])'));$$('tbody',L).forEach(b=>b.hidden=!b.querySelector('tr[data-k]:not([hidden])'));W.hidden=v==='list';L.hidden=v!=='list';
$$('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===k));$$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===v));right();age()};
const keep=()=>{const p=new URLSearchParams;if(k)p.set('k',k);if(v==='list')p.set('v','list');history.replaceState(history.state,'',location.pathname+(p.size?'?'+p:'')+location.hash)};
const top=()=>{const m=document.getElementById('main').getBoundingClientRect().top;if(m<0)scrollBy({top:m-110,behavior:'instant'})};
$$('[data-kind]').forEach(b=>b.addEventListener('click',()=>{k=b.dataset.kind;draw();keep();top();b.scrollIntoView({block:'nearest',inline:'center'})}));$$('[data-view]').forEach(b=>b.addEventListener('click',()=>{v=b.dataset.view;draw();keep();top()}));
// sorting: a second press turns the order round; sorted rows leave their ages
let by=null,down=false;$$('[data-sort]').forEach(b=>b.addEventListener('click',()=>{const n=+b.dataset.sort;down=by===n?!down:n===0;by=n;const t=L.querySelector('table'),rows=$$('tr[data-k]',t),lang=R.dataset.l,key=r=>{const c=r.children[n];if(n===0)return+c.firstElementChild?.closest('td').dataset.v||+c.dataset.v||(down?-1:9999);return(c.querySelector('.'+lang)||c).textContent.trim()||'힣'};
rows.sort((a,c)=>{const x=key(a),y=key(c),o=n===0?x-y:x.localeCompare(y,lang);return down?-o:o});const body=$$('tbody',t);body.slice(1).forEach(x=>x.remove());$$('.ag',body[0]).forEach(x=>x.remove());body[0].append(...rows);$$('thead th',t).forEach((h,i)=>i===n?h.setAttribute('aria-sort',down?'descending':'ascending'):h.removeAttribute('aria-sort'));draw()}));
// a book opens at its right edge; the page wears the paper of the age it shows
const right=()=>$$('.clan ol',W).forEach(o=>o.scrollLeft=o.scrollWidth);let t=0;const age=()=>{t=0;if(W.hidden){R.dataset.age='modern';return}const s=$$('.wall:not([hidden])',W).findLast(s=>s.getBoundingClientRect().top<innerHeight*.4)||W.querySelector('.wall:not([hidden])');if(s&&R.dataset.age!==s.dataset.age)R.dataset.age=s.dataset.age};
addEventListener('scroll',()=>t||=requestAnimationFrame(age),{passive:true});addEventListener('load',right);draw();if(/^#(kept|modern|colonial|late|early|goryeo|silla|books)$/.test(location.hash))document.querySelector(location.hash)?.scrollIntoView()})();

// The person panel (#p=<id> on every page) and the search. Data: data/people.json, kin.json, p/<nn>.json, facts.json, stories.json, places.json, fetched when first needed.
(()=>{const R=document.documentElement,$=(s,n=document)=>n.querySelector(s),$$=(s,n=document)=>[...n.querySelectorAll(s)];
const small=matchMedia('(max-width:760px),(max-height:480px)'),cache={},get=f=>cache[f]||=fetch('data/'+f).then(r=>{if(!r.ok)throw Error(f);return r.json()}).catch(e=>{delete cache[f];throw e});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),han=s=>s.replace(/[\u3400-\u9fff\uf900-\ufaff]+/g,'<span lang="ko-Hant">$&</span>'),
bi=(ko,en)=>ko===en||en==null?ko??'':`<span class="ko" lang="ko">${ko}</span><span class="en" lang="en">${en}</span>`,two=(p,f=x=>x)=>bi(f(p[1]),f(p[0])),both=v=>Array.isArray(v)?bi(esc(v[0]),esc(v[1])):esc(v||''),link=i=>'#p='+encodeURIComponent(i),plain=s=>s.replace(/<[^>]+>/g,'');
let P,K,I,A;const base=()=>Promise.all([get('people.json'),get('kin.json')]).then(([p,k])=>{if(!P){A=p;P=p.p;K=k;I=new Map(P.map((x,n)=>[x.i,n]));for(const s of['u','dash','trad','said'])K[s]=new Set(K[s])}});
const shard=async i=>{const {n}=await get('p/index.json');let s=0;for(let k=0;k<i.length;k++)s+=i.charCodeAt(k);return(await get(`p/${String(s%n).padStart(2,'0')}.json`))[i]};
const name=(n,cls='n')=>{const p=P[n];return`<a class="${cls} ${p.s==='p'?'park':'yi'}" href="${link(p.i)}">${p.n?bi(esc(p.h),esc(p.n)):esc(p.h)}</a>`};
// ---- what the panel says
const sec=(cls,ko,en,html)=>html?`<section class="w-${cls}"><h3>${bi(ko,en)}</h3>${html}</section>`:'';
const paras=l=>(l||[]).map(p=>`<p>${two(p)}</p>`).join(''),now=t=>t.now?`<div class="w-today"><h4>${bi('오늘날로 치면','In today’s terms')}</h4>${paras(t.now)}</div>`:'',row=(k,v)=>`<dt>${two(k)}</dt><dd>${v}</dd>`;
const source=(ko,en,url)=>!ko&&!url?'':`<details class="src"><summary>${bi('출처','Source')}</summary><p>${url?`<a href="${esc(url)}" target="_blank" rel="noopener">${han(bi(esc(ko||url),esc(en||ko||url)))}</a>`:han(bi(esc(ko),esc(en||ko)))}</p></details>`;
function doc(s){const r=s.w/s.h,t=(k,ko,en,v,x='')=>v?`<details><summary>${bi(ko,en)}</summary><p class="${k}"${x}>${v}</p></details>`:'';
const set=K.typed[s.s]&&plain(s.t).split('\n').map(l=>l.trim()).filter(Boolean).map(l=>`<i>${esc(l)}</i>`).join('');  // a scan we may not show: its words, set in type
return`<figure class="${set?'set':r<.62?'tall':r>3?'wide':''}">${set?`<a class="doc typed" href="documents.html#d=${s.s}"><span lang="ko-Hant">${set}</span></a>`:`<a class="doc sheet" href="documents.html#d=${s.s}" style="--r:${r.toFixed(4)};--w:${s.w}px"><img src="img/s/${s.s}.webp" srcset="img/s/${s.s}.webp ${Math.round(s.w*Math.min(1,480/Math.max(s.w,s.h)))}w, img/${s.s}.webp ${s.w}w" sizes="${r<.62?'240px':'(max-width:760px) 92vw, 470px'}" width="${s.w}" height="${s.h}" alt="${esc(plain(s.c[1]))}" loading="lazy" decoding="async"></a>`}<figcaption>${two(s.c)}${t('tr','번역','Translation',s.en&&bi(s.ko||s.en,s.en))}${t('or','원문','Original text',s.t,' lang="ko-Hant"')}</figcaption></figure>`}
const plate=p=>`<figure class="${p[1]/p[2]<.62?'tall':''}"><a class="pic${p[8]?" sheet":""}" href="documents.html#d=${p[0]}"><img src="pics/${p[0]}-s.webp" width="${p[1]}" height="${p[2]}" alt="${esc(p[3])}" loading="lazy" decoding="async"></a><figcaption>${han(bi(esc(p[3]),esc(p[4])))} <small>${han(bi(esc(p[5]),esc(p[6]||p[5])))}</small></figcaption></figure>`;
function family(n){const r=K.rel[n]||{},one=(x,own)=>{const p=P[x],w=!own&&K.word[x],h=K.rel[x]?.h;return`<li>${name(x)}${w?` <small>${bi(w,ENW[w]||w)}</small>`:''}${p.d?` <small>${both(p.d)}</small>`:''}${p.i.endsWith('♀')&&h?` <small>${bi('남편','husband')}</small> ${name(h[0])}`:''}</li>`},g=(k,ko,en,own=1)=>r[k]?`<dt>${bi(ko,en)}</dt><dd><ul>${r[k].map(x=>one(x,own)).join('')}</ul></dd>`:'';
const o=!P[n].i.replace(/.*\//,'').includes('~'),h=g('f',r.b?'양아버지':'아버지',r.b?'Adoptive father':'Father')+g('b','친아버지','Birth father')+g('m',r.b?'양어머니':'어머니',r.b?'Adoptive mother':'Mother')+g('h','남편','Husband')+g('w','부인','Wife')+g('s','형제자매','Brothers and sisters',!o)+g('c','자녀','Children');
return h&&`<dl>${h}</dl>`}
const ENW={형:'older brother',오빠:'older brother',남동생:'younger brother',누나:'older sister',언니:'older sister',여동생:'younger sister',누이:'sister',자매:'sister',형제:'brother',이복형제:'half-brother','양가 형제':'adoptive brother','생가 자매':'birth sister'};
// the tree page draws the tree itself (window.FamilyTree); here stands only how the panel and the search hand a person over to it. history.state.road: this address shows a road in the tree, not the panel
const onTree=()=>!!$('nav [aria-current][href="tree.html"]'),road=i=>window.FamilyTree?.show(i);
const band=n=>A.ages[K.at[n]];  // the paper a person lies on in the tree; the panel, the way down and the link to the age go by it
function way(n){let h='',d=0,x=n;const li=(age,gen,cls,html)=>`<li class="${cls}" data-age="${age}"><span class="g">${gen}</span><span class="nm2">${html}</span></li>`;
for(;x>=0;x=K.nx[x]){const p=P[x],w=K.rel[x]?.h?.[0]===K.nx[x],q=K.dash.has(x);d||=q;h+=li(band(x),p.g?bi(p.g+'대','Gen. '+p.g):'',(p.s==='p'?'park':'yi')+(q?' q':'')+(x===n?' me':'')+(w?' wed':''),(x===n?`<b>${esc(p.h)}</b>`:name(x))+(p.j?` <small lang="ko-Hant">${esc(p.j)}</small>`:''))}
return`<ol>${h}${li('modern','','end',`<b>${esc(K.end.h)}</b>`)}</ol>${d?`<p class="note">${bi('점선으로 이은 관계는 훨씬 뒤에 쓴 글에만 나오거나 두 기록을 맞추어 본 것이다.','A dashed line means that the link is known only from a text written long afterwards, or by joining two texts.')}</p>`:''}`}
function where(keys,age,L){if(!keys.length)return'';const m=L.map,pl=keys.map(k=>[k,L.places[k]]),used=[];
const lab=pl.map(([k,p])=>{const t=p.n[1].split(',')[0].split(' ').pop();if(used.some(([x,y])=>Math.abs(x-p.x)<34&&Math.abs(y-p.y)<13))return'';used.push([p.x,p.y]);const e=p.x>112;return`<text class="ko" x="${p.x+(e?-5:5)}" y="${p.y+4}"${e?' text-anchor="end"':''}>${esc(t)}</text>`}).join('');
return`<div class="spot"><svg viewBox="14 8 ${m.w-14} ${m.h-26}" aria-hidden="true"><path class="o" d="${m.other}"/><path class="k" d="${m.korea}"/>${pl.map(([,p])=>`<circle cx="${p.x}" cy="${p.y}" r="3.2"/>`).join('')}${lab}</svg><ul>${pl.map(([k,p])=>`<li><a href="places.html#${age}/${k}">${bi(esc(p.n[1]),esc(p.n[0]))}</a>${p.a?` <small>${bi('대략','approximate')}</small>`:''}</li>`).join('')}</ul></div>`}
const TALE={kwon:1,whip:1,magpie:1},tag=k=>TALE[k]?` <small class="w-trad">${bi('집안에 전하는 이야기','clan tradition')}</small>`:'';
// an English sentence names its places in Latin letters, as the map does: Mayor of Kaesong. Only after of, from, at, in, to, the, and; within a clan's name (경주 정씨), before hanja (a son named 원주 元柱) and for 平陽, which is not 平壤, the Hangul stays
function latinPlaces(html,L){const b=document.createElement('template');b.innerHTML=html;for(const x of b.content.querySelectorAll('.en button.pl')){const n=L.places[x.dataset.p]?.n;if(!n||x.textContent!==n[1].split(',')[0].split(' ').pop())continue;const e=x.closest('.en'),r=document.createRange(),s=document.createRange();r.setStartAfter(x);r.setEndAfter(e.lastChild);s.setStart(e,0);s.setEndBefore(x);if(/\b(of|from|at|in|to|the|and)\s$/i.test(s.toString())&&!/^\s?([가-힣㐀-鿿]|\(平陽)/.test(r.toString()))x.textContent=n[0].split(',')[0]}return b.innerHTML}
async function card(i){await base();const n=I.get(i);if(n===undefined)return null;const p=P[n],[c,F,S,L]=await Promise.all([shard(i),get('facts.json').catch(()=>({F:[],by:{},P:[],pics:{}})),P[n].f?.includes('s')||1?get('stories.json'):{},get('places.json')]);
const age=c.age,st=c.st||[],own=st.map(k=>[k,S[k]]),f=c.f,rw=c.rw||[];
const rows=c.dt.map(d=>row(d,`${two([d[2],d[3]])}${d[4]?`<small>${two([d[4],d[5]])}</small>`:''}`)).join('')+rw.map(r=>row(r,paras(r[2]))).join('');
const life=(c.x?`<div class="bio">${paras(c.x)}</div>`:'')+(rows?`<dl>${rows}</dl>`:'')+(f.length?`<ul class="w-rows">${f.map(x=>`<li>${two(x)}</li>`).join('')}</ul>`:'')+now(c);
const tale=own.map(([k,t])=>`<section class="w-story"><h3><a href="stories.html#s=${k}">${two(t.t)}</a>${tag(k)}</h3><p class="yr">${two(t.y)}</p>${paras(t.x)}${now(t)}${t.who.length>1?`<p class="with">${bi('함께 나오는 사람들','Also in this story')} ${t.who.filter(w=>w!==i&&I.has(w)).map(w=>name(I.get(w))).join(' ')}</p>`:''}</section>`).join('')
+(c.al?sec('also',st.length?'다른 이야기에도 나옴':'이야기에 나옴',st.length?'Also appears in':'Appears in this story',`<ul>${c.al.map(k=>`<li><a href="stories.html#s=${k}">${two(S[k].t)}</a>${tag(k)}</li>`).join('')}</ul>`):'');
const figs=[...c.sc.map(doc),...(F.pics[i]||[]).map(k=>plate(F.P[k]))],sc=figs.slice(0,5).join('')+(figs.length>5?`<details class="rest"><summary>${bi(`나머지 ${figs.length-5}점`,`${figs.length-5} more`)}</summary>${figs.slice(5).join('')}</details>`:''),fx=(F.by[i]||[]).map(k=>F.F[k]).map(x=>`<li><b class="when">${bi(esc(x[0]),esc(x[1]))}</b><p>${han(bi(esc(x[2]),esc(x[3])))}</p>${source(x[4],x[5],x[6])}</li>`).join('');
const all=JSON.stringify([c.x,rw,f,c.dt,c.sc.map(s=>[s.c,s.ko]),own.map(o=>o[1].x)]),here=k=>{const o=L.open?.[k]?.[age];return o&&(o.includes(i)||st.some(s=>o.includes('s:'+s)))},keys=[...new Set([...all.matchAll(/data-p=\\"([^"\\]+)/g)].map(m=>m[1]))].filter(here);
const src=[...(c.src||[]),...own.flatMap(o=>o[1].src||[])].filter((s,k,l)=>l.findIndex(o=>o[0]===s[0])===k).map(s=>`<li>${s[2]?`<a href="${esc(s[2])}" target="_blank" rel="noopener">${two(s)}</a>`:two(s)}</li>`).join('');
const len=[...p.h.replace(/ /g,'')].length,un=K.trad.has(n)?bi('집안에 전하는 말로만 이어지는 사람이다. 가계도에는 점선으로 그렸다.','Known from clan tradition alone. Drawn with a dashed line in the tree.'):K.u.has(n)?bi('집안 문서에만 있거나 관계가 확실하지 않은 사람이다. 가계도에는 점선으로 그렸다.','Known from family papers only, or the link is uncertain. Drawn with a dashed line in the tree.'):'';
let o=I.get(i.slice(0,i.lastIndexOf('~')))??-1;const html=`<header class="${p.s==='p'?'park':'yi'}" style="--n:${len<4?4.4:len===4?3.7:len<7?2.9:2.2}rem"><h2 id="who-h" tabindex="-1"><b lang="ko">${esc(p.h)}</b>${p.j?`<span lang="ko-Hant">${esc(p.j)}</span>`:''}</h2><div>${c.face?`<img class="face" src="img/${c.face}.webp" alt="${esc(p.h)}">`:''}${c.n?`<p class="en eng" lang="en">${esc(c.n)}</p>`:''}${c.ti?`<p class="ti">${c.ti}</p>`:''}<p class="rel">${two(c.r)}</p>${c.d?`<p class="d">${c.d}</p>`:''}${un?`<p class="un">${un}</p>`:''}</div></header>
<nav class="acts" aria-label="${esc(p.h)}"><a href="tree.html${link(i)}" data-tree>${bi('가계도에서 보기','Show in the tree')}</a>${K.said.has(n)?`<a href="index.html#at=${encodeURIComponent(i)}">${bi('그 시대로 가기','Go to the age')}</a>`:''}${sc?`<button type="button" data-docs>${bi('문서','Documents')}</button>`:''}${keys[0]?`<a href="places.html#${age}/${keys[0]}">${bi('지도','Map')}</a>`:''}</nav>
${sec('life',c.x||c.rw?'생애':'기록',c.x||c.rw?'Life':'Details',life)}${sec('kin','가족','Family',family(n))}${tale}${sec('docs','문서와 사진','Documents and pictures',sc)}${sec('bits','짧은 기록','Short notes',fx&&`<ul class="facts">${fx}</ul>`)}${sec('places','곳','Places',where(keys,age,L))}${K.nx[n]>=0||p.g===1&&!/~/.test(i)?sec('way','박종우까지 내려오는 길','The way down to 박종우',way(n)):o>=0?sec('way',`${P[o].h}에서 박종우까지`,`From ${P[o].h} down to 박종우`,way(o)):''}${sec('sources','출처','Sources',src&&`<ul>${src}</ul>`)}`;
return{html:latinPlaces(html,L).replace(/<button class="pl" data-p="([^"]+)">(.*?)<\/button>/g,(m,k,t)=>here(k)?`<a class="pl" href="places.html#${age}/${k}">${t}</a>`:t),age:band(n),n,with:own.flatMap(o=>o[1].who).filter(w=>I.has(w)).map(w=>I.get(w))}}
// names in running text open their person: only near relatives and the people of the same story, so that a namesake is never linked
function names(n,more,root){const near=new Set(more),add=x=>{for(const l of Object.values(K.rel[x]||{}))if(Array.isArray(l))l.forEach(y=>near.add(y))};add(n);[...near].forEach(add);near.delete(n);
const M=new Map;for(const x of near){const h=P[x].h;if(/^[가-힣]{2,}$/.test(h)&&!h.endsWith('씨'))M.set(h,M.has(h)&&M.get(h)!==x?-1:x)}const N=[...M].filter(e=>e[1]>=0).sort((a,b)=>b[0].length-a[0].length),re=N.length&&new RegExp('(?<![가-힣])('+N.map(e=>e[0].length>2?e[0]:e[0]+'(?=[은는이가을를의과와도에,.’\\s(]|$)').join('|')+')','g');
const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),T=[];while(w.nextNode())T.push(w.currentNode);
for(const t of T){const v=t.data.replace(/(\d)[~∼](?=\d)/g,'$1–');if(v!==t.data)t.data=v;if(!re||t.parentElement.closest('a,h2,h3,summary,.or')||!re.test(v))continue;re.lastIndex=0;const f=document.createElement('template');f.innerHTML=esc(v).replace(re,m=>{const p=P[M.get(m)];return`<a class="n ${p.s==='p'?'park':'yi'}" href="${link(p.i)}">${m}</a>`});t.replaceWith(f.content)}}
// ---- opening and closing: on a desktop beside the page, on a phone over all of it. The address holds the person, so back and forward work
const Q=document.createElement('dialog');Q.className='person';Q.setAttribute('aria-labelledby','who-h');Q.innerHTML=`<div class="top"><button type="button" data-x>${bi('닫기','Close')}</button></div><div class="in"></div>`;document.body.append(Q);
const inn=$('.in',Q);let cur=null,back=null,spot=null,turn=0;const pos=()=>window.navigation?.currentEntry?.index;
function stand(){Q.style.animation=Q.open?'none':'';if(small.matches){if(!Q.matches(':modal')){if(Q.open)Q.close();Q.showModal()}}else if(!Q.open||Q.matches(':modal')){if(Q.open)Q.close();Q.show()}R.classList.toggle('has-person',Q.open)}
async function show(i){const t=++turn,first=!Q.open;if(i===cur&&Q.open)return;let c;try{c=await card(i)}catch(e){c={html:`<p class="note">${bi('자료를 불러오지 못했다. 인터넷 연결을 확인하고 다시 눌러 주십시오.','The data could not be loaded. Check the connection and try again.')}</p>`,age:R.dataset.age,n:-1}}
if(t!==turn)return;if(!c){hide();return}cur=i;Q.dataset.age=c.age;inn.innerHTML=c.html;if(c.n>=0)names(c.n,c.with,inn);
if(first&&!small.matches){const w=27*parseFloat(getComputedStyle(R).fontSize),r=spot?.getBoundingClientRect?.();Q.classList.toggle('left',!onTree()&&!!r&&r.right>innerWidth-w-8&&r.left>w+8)}
stand();Q.scrollTop=0;$('#who-h',Q)?.focus({preventScroll:true});document.dispatchEvent(new CustomEvent('person',{detail:{id:i,n:c.n,first}}))}
function hide(){turn++;cur=null;if(!Q.open)return;Q.close();R.classList.remove('has-person');const b=back;back=spot=null;document.dispatchEvent(new CustomEvent('person',{detail:{id:null}}));if(b?.isConnected)b.focus({preventScroll:true})}
function route(){const m=location.hash.match(/^#p=(.+)/);if(m&&!route.on&&onTree()&&small.matches)history.replaceState({road:1},'');  // a phone has room for the tree or the panel: the link to the tree shows the tree
if(m&&!history.state?.road){let s=history.state;if(s?.who==null){s={...s,who:cur!==null?(route.b??0)+1:0,at:cur!==null?route.at:route.on?pos()-1:null};if(cur===null&&route.on)s.who=1;history.replaceState(s,'')}route.b=s.who;route.at=s.at;let i;try{i=decodeURIComponent(m[1])}catch(e){i=m[1]}show(i)}else if(!/^#d=/.test(location.hash))hide();route.on=1}
function shut(){const s=history.state;if(s?.who>0){const d=s.at!=null&&pos()!=null?pos()-s.at:s.who;history.go(-Math.max(1,d))}else{history.replaceState(null,'',location.pathname+location.search);hide()}}
addEventListener('popstate',route);addEventListener('hashchange',route);
// index.html#at=<id>: the place in the way back in time where this person is named, in the age of the tree if there is one
async function arrive(){const m=location.hash.match(/^#at=(.+)/);if(!m||!$('main .age'))return;await base();const i=decodeURIComponent(m[1]),a=band(I.get(i)),l=[...document.querySelectorAll('main a[href^="#p="]')].filter(x=>decodeURIComponent(x.hash.slice(3))===i),x=l.find(x=>x.getClientRects().length&&x.closest('.age').id===a)||l.find(x=>x.getClientRects().length)||l[0];if(!x)return;for(let d=x.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
$('.w-here')?.classList.remove('w-here');x.classList.add('w-here');x.focus({preventScroll:true});const go=()=>x.scrollIntoView({block:'center',inline:'center',behavior:'instant'});go();const y=scrollY;await document.fonts.ready;if(Math.abs(scrollY-y)<4)go()}
addEventListener('hashchange',arrive);arrive();
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#p="]');if(a&&!Q.contains(a)){spot=a;if(!Q.open||!back)back=a}},true);
document.addEventListener('pointerover',e=>{const a=e.target.closest?.('a[href^="#p="]');if(a&&e.pointerType==='mouse'){base();get('p/index.json');shard(decodeURIComponent(a.hash.slice(3))).catch(()=>{})}},{passive:true});
Q.addEventListener('click',e=>{if(e.target.closest('[data-x]'))shut();if(e.target.closest('[data-docs]')){const h=$('.w-docs h3',Q);h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}const t=e.target.closest('[data-tree]');if(t&&onTree()&&!e.metaKey&&!e.ctrlKey){e.preventDefault();const i=cur;if(small.matches){back=null;shut()}setTimeout(()=>road(i),small.matches?120:0)}});Q.addEventListener('cancel',e=>{if(e.target===Q){e.preventDefault();shut()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&Q.open&&!Q.matches(':modal')&&!$('dialog:modal')&&!e.defaultPrevented)shut()});
small.addEventListener('change',()=>{if(Q.open)stand()});
window.family={onTree,road,get,base,bi,esc,han,name,link,both,shut,small,pick(i,from){spot=back=from||null;if(location.hash===link(i))show(i);else location.hash=link(i)},get P(){return P},get K(){return K},get I(){return I},get A(){return A}};
route()})();
// ---- the search: [data-find], / or Cmd-K. Hangul (also half-typed syllables and first letters alone), hanja, Latin in any usual spelling, titles, clans, years, generations, places
(()=>{const R=document.documentElement,$=(s,n=document)=>n.querySelector(s),T=window.family,{bi,esc,han,both}=T;
const L='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',V='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',C=['','ㄱ','ㄲ','ㄱㅅ','ㄴ','ㄴㅈ','ㄴㅎ','ㄷ','ㄹ','ㄹㄱ','ㄹㅁ','ㄹㅂ','ㄹㅅ','ㄹㅌ','ㄹㅍ','ㄹㅎ','ㅁ','ㅂ','ㅂㅅ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'],W={ㅘ:'ㅗㅏ',ㅙ:'ㅗㅐ',ㅚ:'ㅗㅣ',ㅝ:'ㅜㅓ',ㅞ:'ㅜㅔ',ㅟ:'ㅜㅣ',ㅢ:'ㅡㅣ'};
const cut=c=>{const n=c.charCodeAt(0)-0xac00;return n<0||n>11171?null:[n/588|0,(n%588)/28|0,n%28]},jamo=s=>[...s].map(c=>{const k=cut(c);return k?L[k[0]]+(W[V[k[1]]]||V[k[1]])+C[k[2]]:W[c]||({ㄳ:'ㄱㅅ',ㄵ:'ㄴㅈ',ㄶ:'ㄴㅎ',ㄺ:'ㄹㄱ',ㄻ:'ㄹㅁ',ㄼ:'ㄹㅂ',ㅄ:'ㅂㅅ'}[c]||c)}).join(''),heads=s=>[...s].map(c=>{const k=cut(c);return k?L[k[0]]:''}).join('');
const RL='g kk n d tt r m b pp s ss  j jj ch k t p h'.split(' '),RV='a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'.split(' '),RC=' k k k n n n t l l l l l l l l m p p t t ng t t k t p t'.split(' '),latin=s=>[...s].map(c=>{const k=cut(c);return k?RL[k[0]]+RV[k[1]]+RC[k[2]]:''}).join('');
// one spelling for all spellings: Park, Pak, Bak; Yi, Lee, Rhee; Jeong, Chung, Jung; Gwon, Kwon
const fold=s=>s.toLowerCase().replace(/[^a-z]/g,'').replace(/ark/g,'ak').replace(/ch/g,'j').replace(/sh/g,'s').replace(/(?<=[aeiou])h(?=[^aeiou]|$)|(?<=r)h/g,'').replace(/ee|yi/g,'i').replace(/oe|oi/g,'E').replace(/ae|ai/g,'e').replace(/eo|eu|ou|oo|u/g,'o').replace(/w/g,'').replace(/y/g,'i').replace(/[kq]/g,'g').replace(/t/g,'d').replace(/p/g,'b').replace(/r/g,'l').replace(/(.)\1+/g,'$1');
const AGE={modern:['해방 뒤','After 1945'],colonial:['일제강점기','Under Japan'],late:['조선 후기','Later Joseon'],early:['조선 전기','Early Joseon'],goryeo:['고려','Goryeo'],silla:['신라','Silla']},flat=v=>(Array.isArray(v)?v.join(' '):v||'').toLowerCase(),bare=s=>s.replace(/<[^>]+>/g,'');
let X,D,S,Pl,load;
const ready=()=>load||=Promise.all([T.base(),T.get('docs.json'),T.get('stories.json'),T.get('places.json')]).then(([,d,s,p])=>{const {P,K,A}=T;const clan=new Map;for(const[c,l]of Object.entries(K.clan))for(const n of l)clan.set(n,c);
X=P.map((p,n)=>{const h=p.h.replace(/ /g,''),r=latin(h),f=[fold(r)];if(/^[이류임노양유]/.test(h))f.push(fold('l'+(h[0]==='유'?r:h[0]==='류'||h[0]==='노'?r.slice(1):r)));if(/^류/.test(h))f.push(fold(r.slice(1)));
return{n,h,jm:jamo(h),hd:heads(h),j:p.j||'',f,fs:[...h].slice(1).map((_,k)=>fold(latin(h.slice(k+1)))),o:(K.aka[n]||[]).map(([h,j])=>({h,j,jm:jamo(h),f:fold(latin(h))})),t:p.t!=null?A.ti[p.t]:null,r:A.rel[p.r]||['',''],x:flat(A.rel[p.r])+' '+flat(p.t!=null?A.ti[p.t]:'')+' '+flat(p.n)+' '+(clan.get(n)||''),d:flat(p.d),c:clan.get(n)?.replace(' ','')||'',w:(K.word[n]?0:4)+(p.f?.includes('s')?9:0)+(p.f?.includes('b')?6:0)+(p.f?.includes('c')?3:0)+(clan.has(n)?8:0)}});
D=d.map(o=>({o,t:flat([o.ko,o.en]),k:o.ko}));S=Object.entries(s).map(([k,o])=>({k,o,t:flat(o.t),y:(bare(o.y[0]).match(/\d{3,4}/g)||[]).map(Number),x:bare(flat(o.x.flat())),w:o.who.map(i=>P[T.I.get(i)]?.h).join(' ')}));Pl=Object.entries(p.places).map(([k,o])=>({k,o,t:flat(o.n),l:fold(o.n[0])}))}).catch(e=>{load=null;throw e});
function person(x,q){// how well one person answers one word: by the name in the tree, or by another name (자, 호, first name, the spelling of another book)
const a=self(x,q);let b=0,hit=null;if(a<80&&!q.year&&!q.gen&&!q.head)for(const o of x.o){const two=q.s.length>1,v=q.han?(o.j===q.s?95:two&&o.j.includes(q.s)?60:0):q.kor?(o.h===q.s?95:two&&o.h.startsWith(q.s)?70:two&&o.jm.startsWith(q.jm)?60:0):q.f.length>2&&o.f.startsWith(q.f)?(o.f===q.f?80:55):0;if(v>b){b=v;hit=o}}if(b>a){x.hit=hit;return b}return a}
function self(x,q){
if(q.year)return x.d.includes(q.s)?60:0;if(q.gen)return T.P[x.n].g===q.gen?50+(x.c?20:0):0;
if(q.han)return x.j===q.s?100:x.j.startsWith(q.s)?80:x.j.includes(q.s)?60:0;
if(q.head){const k=x.hd.indexOf(q.s);return x.hd===q.s?70:k===0?55:k>0&&q.s.length>1?35:0}
if(q.kor){if(x.h===q.s)return 100;if(x.h.startsWith(q.s))return 85;if(x.c===q.s)return 75;if(x.jm.startsWith(q.jm))return 80;const k=x.h.indexOf(q.s);if(k>0)return q.s.length>1?65:45;if(x.x.replace(/ /g,'').includes(q.s))return 40;return q.jm.length>3&&x.jm.includes(q.jm)?30:0}
let b=0;for(const f of x.f){if(f===q.f)b=Math.max(b,90);else if(q.f.length>1&&f.startsWith(q.f))b=Math.max(b,72);}if(q.f.length>2&&x.fs.some(f=>f.startsWith(q.f)))b=Math.max(b,55);return Math.max(b,q.s.length>2&&inn(x.x,q)?50:0)}
const inn=(t,q)=>q.re?q.re.test(t):t.includes(q.s);
const word=s=>({s,re:/^[a-z]/.test(s)?new RegExp('(?<![a-z])'+s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')):null,jm:jamo(s),f:fold(s),year:/^\d{3,4}$/.test(s),gen:+(s.match(/^(\d{1,2})대조?$/)?.[1]||0),han:/^[\u3400-\u9fff\uf900-\ufaff]+$/.test(s),head:/^[ㄱ-ㅎ]+$/.test(s),kor:/[가-힣ㄱ-ㅣ]/.test(s)});
function find(raw){const s=raw.toLowerCase().normalize('NFC').replace(/년(?=\s|$)/g,'').trim();if(!s)return null;const ws=s.split(/[\s·,]+/).filter(Boolean),one=word(ws.join('')),Q=ws.map(word),many=ws.length>1,rev=many&&!one.kor?word([...ws].reverse().join('')):null;
const P=[];for(const x of X){x.hit=null;let v=person(x,one);if(rev)v=Math.max(v,person(x,rev));if(many){let m=0,all=1;for(const q of Q){const k=person(x,q);if(!k){all=0;break}m+=k}if(all)v=Math.max(v,m/ws.length)}if(v)P.push([v+x.w,x])}P.sort((a,b)=>b[0]-a[0]||a[1].h.length-b[1].h.length);
const has=(t,f)=>Q.every(q=>f?.(q)||inn(t,q)),docs=D.filter(d=>has(d.t,q=>q.year&&(d.o.year===+q.s||d.o.made===+q.s))),tales=S.map(t=>[has(t.t+' '+t.w,q=>q.year&&(t.y.length>1?t.y[0]<=q.s&&t.y.at(-1)>=q.s:t.y[0]==q.s))?2:s.length>1&&has(t.x)?1:0,t]).filter(t=>t[0]).sort((a,b)=>b[0]-a[0]).map(t=>t[1]),spots=Pl.filter(p=>has(p.t,q=>!q.kor&&q.f.length>2&&p.l.startsWith(q.f)));return{P:P.map(p=>p[1]),docs,tales,spots}}
// ---- the page of results
const F=document.createElement('dialog');F.className='find';F.setAttribute('aria-label','찾기');F.innerHTML=`<form method="dialog"><input type="text" role="combobox" aria-expanded="true" aria-controls="found" aria-autocomplete="list" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" data-shut>${bi('닫기','Close')}</button></form><div id="found" role="listbox"></div><p class="sr" role="status"></p>`;document.body.append(F);
const q=$('input',F),B=$('#found',F),say=$('.sr',F),en=()=>R.dataset.l==='en';let at=-1,wide=new Set;
const opt=(href,html,x='')=>`<a role="option" tabindex="-1" aria-selected="false" href="${href}"${x}>${html}</a>`;
function near(n){const {P,K}=T,r=K.rel[n]||{},h=r.h?.[0]??-1;if(h>=0)return bi(`${esc(P[h].h)}의 부인`,`wife of ${esc(P[h].h)}`);if(K.word[n])return'';if(r.f)return bi(`아버지 ${esc(P[r.f[0]].h)}`,`father ${esc(P[r.f[0]].h)}`);return K.nx[n]>=0?bi(`자녀 ${esc(P[K.nx[n]].h)}`,`child ${esc(P[K.nx[n]].h)}`):''}
const man=x=>{const p=T.P[x.n],g=AGE[T.A.ages[p.a]];return opt(T.link(p.i),`<b class="${p.s==='p'?'park':'yi'}">${p.n?bi(esc(p.h),esc(p.n)):esc(p.h)}</b>${x.j?`<span lang="ko-Hant">${esc(x.j)}</span>`:''}<span class="d">${p.d?both(p.d):bi(...g)}</span><small>${[x.hit&&bi(`다른 이름 ${x.hit.h}(${x.hit.j})`,`also ${x.hit.h} (${x.hit.j})`),x.t&&bi(esc(x.t[0]),esc(x.t[1])),bi(...x.r),near(x.n)].filter(Boolean).join(' · ')}</small>`)};
const paper=d=>opt('documents.html#d='+encodeURIComponent(d.o.f),`${T.K.typed[d.o.f]?`<span class="first" lang="ko-Hant" aria-hidden="true">${T.K.typed[d.o.f]}</span>`:`<img src="img/s/${d.o.f}.webp" alt="" loading="lazy">`}<span class="cap">${han(bi(esc(d.o.ko),esc(d.o.en)))}</span>`,' class="doc-row"');
const tale=t=>opt('stories.html#s='+t.k,`<b>${bi(t.o.t[1],t.o.t[0])}</b><span class="d">${bi(t.o.y[1],t.o.y[0])}</span><small>${t.o.who.slice(0,4).map(i=>T.P[T.I.get(i)]?.h).filter(Boolean).join(', ')}</small>`);
const spot=p=>{const e=Object.entries(p.o.who).sort((a,b)=>b[1].length-a[1].length);return opt(`places.html#${e[0]?.[0]||'late'}/${p.k}`,`<b>${bi(esc(p.o.n[1]),esc(p.o.n[0]))}</b><small>${bi(e.map(([a,l])=>`${AGE[a][0]} ${l.length}명`).join(' · '),e.map(([a,l])=>`${AGE[a][1]} ${l.length}`).join(' · '))}</small>`)};
function group(k,ko,eng,l,f,n){if(!l.length)return'';const m=wide.has(k)?Math.min(l.length,300):n;return`<div role="group" aria-label="${ko}"><h3>${bi(ko,eng)} <small>${l.length.toLocaleString()}</small></h3>${l.slice(0,m).map(f).join('')}${l.length>m&&!wide.has(k)?`<button type="button" class="more" data-more="${k}">${bi(`${l.length-m}개 더 보기`,`${l.length-m} more`)}</button>`:''}</div>`}
const TRY=['이색','李穡','한산 이씨','이조판서','1456','안동','ㅂㅍㄴ'];
async function draw(){const v=q.value;try{await ready()}catch(e){B.innerHTML=`<p class="hint">${bi('자료를 불러오지 못했다. 인터넷 연결을 확인하고 다시 써 주십시오.','The data could not be loaded. Check the connection and type again.')}</p>`;return}if(v!==q.value)return;const r=find(v);at=-1;q.removeAttribute('aria-activedescendant');
if(!r){B.innerHTML=`<p class="hint">${bi('이름, 한자, 벼슬, 본관, 연도, 곳으로 찾는다. 첫소리만 써도 된다.','Type a name in Hangul, hanja or Latin letters, an office, a clan, a year or a place.')}</p><p class="try">${TRY.map(t=>`<button type="button" data-try="${t}">${t}</button>`).join('')}</p>`;say.textContent='';return}
const n=r.P.length+r.docs.length+r.tales.length+r.spots.length;B.innerHTML=n?group('p','사람','People',r.P,man,8)+group('d','문서','Documents',r.docs,paper,4)+group('s','이야기','Stories',r.tales,tale,4)+group('l','곳','Places',r.spots,spot,5):`<p class="hint">${bi(`‘${esc(v.trim())}’에 맞는 것이 없다. 이름 두 글자, 한자, 연도로 다시 찾아볼 수 있다.`,`Nothing matches “${esc(v.trim())}”. Try two letters of the name, its hanja, or a year.`)}</p>`;
B.scrollTop=0;[...B.querySelectorAll('[role=option]')].forEach((o,i)=>o.id='o'+i);if(n)mark(0,1);say.textContent=en()?`${n} results`:`${n}개`}
function mark(i,still){const O=B.querySelectorAll('[role=option]');if(!O.length)return;O[at]?.setAttribute('aria-selected','false');at=(i+O.length)%O.length;O[at].setAttribute('aria-selected','true');q.setAttribute('aria-activedescendant',O[at].id);if(!still)O[at].scrollIntoView({block:at?'nearest':'end'})}
function open(){if(F.open)return;history.pushState({...history.state,find:1},'');F.dataset.age=T.small.matches?R.dataset.age:R.dataset.age;F.showModal();q.placeholder=en()?'Name, hanja, office, year':'이름, 한자, 벼슬, 연도';q.select();draw()}
function leave(){if(F.open)history.state?.find?history.back():F.close()}
// a chosen result takes the place of the search in the history, so that Back leads to the page and not to the search
function take(a){const u=new URL(a.href),here=u.pathname===location.pathname;F.close();if(u.hash.startsWith('#p=')&&T.onTree()){history.replaceState({road:1},'',u.hash);dispatchEvent(new HashChangeEvent('hashchange'));T.road(decodeURIComponent(u.hash.slice(3)))}else if(u.hash.startsWith('#p=')){const s={...history.state};delete s.find;const was=s.who;history.replaceState(was!=null?null:s,'',u.hash);dispatchEvent(new HashChangeEvent('hashchange'))}else if(u.hash.startsWith('#d=')){history.replaceState({v:1},'',u.hash);dispatchEvent(new HashChangeEvent('hashchange'))}else if(here){history.replaceState(null,'',u.hash);dispatchEvent(new HashChangeEvent('hashchange'));document.getElementById(u.hash.slice(1))?.scrollIntoView()}else location.replace(u)}
q.addEventListener('input',()=>{wide.clear();draw()});
F.addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();mark(at+(e.key==='ArrowDown'?1:-1));if(document.activeElement!==q)q.focus()}else if(e.key==='Enter'&&(e.target===q)){e.preventDefault();const o=B.querySelectorAll('[role=option]')[at];if(o)take(o)}});
F.addEventListener('submit',e=>e.preventDefault());
F.addEventListener('click',e=>{if(e.target===F)return leave();const b=e.target.closest('button,a');if(!b)return;if('shut'in b.dataset)leave();else if(b.dataset.try){q.value=b.dataset.try;q.focus();draw()}else if(b.dataset.more){wide.add(b.dataset.more);const y=B.scrollTop;draw().then(()=>{B.scrollTop=y;q.focus({preventScroll:true})})}else if(b.matches('a')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.button){e.preventDefault();e.stopPropagation();take(b)}});
F.addEventListener('cancel',e=>{e.preventDefault();leave()});addEventListener('popstate',()=>{if(F.open&&!history.state?.find)F.close()});
document.addEventListener('click',e=>{if(e.target.closest?.('[data-find]'))open()});document.addEventListener('pointerover',e=>{if(e.target.closest?.('[data-find]'))ready().catch(()=>{})},{passive:true});
document.addEventListener('keydown',e=>{if(e.isComposing)return;const k=(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.code==='KeyK',s=e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest?.('input,textarea,select,[contenteditable]');if(k||s){e.preventDefault();F.open?leave():open()}});
const vv=window.visualViewport;vv?.addEventListener('resize',()=>F.style.setProperty('--vh',vv.height+'px'));window.family.find=s=>ready().then(()=>find(s))})();

(()=>{const M=document.querySelector('main.places');if(!M)return;
const AG=['modern','colonial','late','early','goryeo','silla'],$$=(s,n=M)=>[...n.querySelectorAll(s)],R=document.documentElement,chart=M.querySelector('.chart');
M.classList.add('js');let age='modern',key=null;
const show=(a,k,focus)=>{const sheet=k&&M.querySelector(`.pl-sheet[data-k="${CSS.escape(k)}"]`);key=sheet?k:null;age=a;
AG.forEach(x=>M.classList.toggle(x,x===a));M.dataset.a=R.dataset.age=a;
$$('.ag,.list').forEach(e=>e.classList.toggle('on',e.dataset.a===a));
$$('.epochs a[data-a]').forEach(e=>e.dataset.a===a?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current'));
$$('.edge').forEach(e=>e.classList.toggle('on',e.dataset.a===a));
$$('.pl-sheet').forEach(e=>e.classList.toggle('on',e===sheet));M.classList.toggle('has-spot',!!sheet);
$$('.land a').forEach(e=>e.classList.toggle('sel',e.dataset.k===k));
if(sheet){$$('.by',sheet).forEach(s=>s.style.order=s.dataset.a===a?-1:AG.indexOf(s.dataset.a));sheet.querySelector('.back').hash=a;
if(focus){sheet.querySelector('h2').focus({preventScroll:true});const r=sheet.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.6)sheet.scrollIntoView({block:'start'})}}};
const route=focus=>{const h=decodeURIComponent(location.hash.slice(1)),[a,k]=h.split('/');if(AG.includes(a))show(a,k,focus);else if(!h)show(age,null)};
const go=(a,k)=>{history.replaceState(null,'','#'+a+(k?'/'+k:''));show(a,k)};
const step=d=>{const i=AG.indexOf(age)+d;if(i<0||i>=AG.length)return false;const a=AG[i],s=key&&M.querySelector(`.pl-sheet[data-k="${key}"]`);go(a,s&&s.dataset.ages.split(' ').includes(a)?key:null);return true};
addEventListener('hashchange',()=>route(true));
// picking the age by name keeps the open place when it has people in that age
M.querySelector('.epochs').addEventListener('click',e=>{const t=e.target.closest('a[data-a]');if(!t)return;e.preventDefault();const s=key&&M.querySelector(`.pl-sheet[data-k="${key}"]`);go(t.dataset.a,s&&s.dataset.ages.split(' ').includes(t.dataset.a)?key:null)});
let sum=0,last=0;chart.addEventListener('wheel',e=>{if(e.ctrlKey)return;const d=Math.sign(e.deltaY),i=AG.indexOf(age);if(!d||(d<0&&i===0)||(d>0&&i===AG.length-1))return;e.preventDefault();const now=performance.now();if(now-last<450){sum=0;return}sum+=e.deltaY;if(Math.abs(sum)>40){step(d);sum=0;last=now}},{passive:false});
let x0,y0;chart.addEventListener('touchstart',e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY},{passive:true});
chart.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))step(dx<0?1:-1)},{passive:true});
addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
const near=e.target.closest&&e.target.closest('.epochs,.chart');const d={ArrowRight:1,ArrowLeft:-1,ArrowDown:near?1:0,ArrowUp:near?-1:0}[e.key];
if(d&&step(d)){e.preventDefault();if(e.target.closest('.epochs'))M.querySelector(`.epochs a[data-a="${age}"]`).focus()}
if(e.key==='Escape'&&key)go(age,null)});
route(false);
})();

(()=>{const M=document.querySelector('main.stories');if(!M)return;
const R=document.documentElement,first=R.dataset.age;M.classList.add('js');let shown=null,back=0;
const route=()=>{const h=decodeURIComponent(location.hash.slice(1));if(h.startsWith('p=')||h.startsWith('d='))return;
const s=h.startsWith('s=')&&M.querySelector(`.story[data-k="${CSS.escape(h.slice(2))}"]`);
if(s){if(s===shown)return;if(!shown)back=scrollY;shown?.classList.remove('on');s.classList.add('on');M.classList.add('reading');shown=s;R.dataset.age=s.dataset.age;
scrollTo({top:0,behavior:'instant'});s.querySelector('h2').focus({preventScroll:true});return}
const was=shown;shown?.classList.remove('on');shown=null;M.classList.remove('reading');R.dataset.age=first;
const band=h&&M.querySelector(`.band-age[data-age="${CSS.escape(h)}"]`);if(band){R.dataset.age=h;band.scrollIntoView({behavior:'instant'})}else if(was)scrollTo({top:back,behavior:'instant'})};
addEventListener('hashchange',route);route();
})();

// The viewer: open exactly while the address says #d=<file>. Links and picture plates on any page lead to it.
(()=>{const R=document.documentElement,$=(s,n=document)=>n.querySelector(s),$$=(s,n=document)=>[...n.querySelectorAll(s)],bi=(k,e)=>`<span class="ko" lang="ko">${k}</span><span class="en" lang="en">${e}</span>`,en=()=>R.dataset.l==='en';
const PL='.plate img,.band img',idOf=a=>decodeURIComponent((a.getAttribute('href')||'').split('#d=')[1]||''),picOf=m=>(m.getAttribute('src')||'').replace(/^.*\/|(-s)?\.\w+$/g,''),LINK='a[href*="#d="]';
let D,T,V,cur,set=[],box,z=1,x=0,y=0,fitZ=1,fitted=true,at=-1,mark=-1,tab,last;
const get=f=>fetch('data/'+f).then(r=>{if(!r.ok)throw r.status;return r.json()});
$$(PL).forEach(m=>{if(!m.closest('a')){m.tabIndex=0;m.setAttribute('role','button')}});
// ---- opening and closing follow the address
const now=()=>location.hash.startsWith('#d=')?decodeURIComponent(location.hash.slice(3)):'';let mine=false;
function open(id,from){const g=from?.closest('[data-set],.row,.scene,.facts,dialog,article,main');let l=[];if(g){l=[...g.querySelectorAll(LINK+','+PL)].filter(e=>e.getClientRects().length).map(e=>e.matches(LINK)?idOf(e):picOf(e))}set=[...new Set(l)];mine=true;last=from;location.hash='d='+encodeURIComponent(id)}
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest(LINK+','+PL);if(!a)return;const id=a.matches(LINK)?idOf(a):picOf(a);if(!id)return;e.preventDefault();if(V?.contains(a))go(id);else open(id,a)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.(PL)&&!e.target.closest('a')){e.preventDefault();open(picOf(e.target),e.target)}});
const close=()=>history.state?.v?history.back():(history.replaceState(null,'',location.pathname+location.search),sync());
async function sync(){let id=now();if(!id){if(V?.open)V.close();return}
if(mine){mine=false;history.replaceState({v:1},'')}
if(!D)try{[D,T]=await Promise.all([get('viewer.json'),get('viewer-text.json')])}catch(e){return}
id=D.same[id]||id;if(now()&&D.d[id]){build();const shut=!V.open;if(shut){V.showModal();box.focus({preventScroll:true})}show(id);if(shut&&innerWidth<900)sheet(snap()[T[id]?1:0])}else if(!D.d[id])close()}
addEventListener('hashchange',sync);
function go(id){id=D.same[id]||id;if(!D.d[id])return;history.replaceState(history.state,'','#d='+encodeURIComponent(id));show(id);if(!V.contains(document.activeElement))box.focus({preventScroll:true})}
const list=()=>{const l=[...new Set(set.map(i=>D.same[i]||i).filter(i=>D.d[i]))];return l.length>1&&l.includes(cur)?l:D.order.includes(cur)?D.order.filter(i=>D.d[i].g===D.d[cur].g):[cur]};
const step=n=>{const l=list(),k=l.indexOf(cur)+n;if(l[k])go(l[k])};
// ---- the frame
function build(){if(V)return;V=document.createElement('dialog');V.className='viewer';V.dataset.age='silla';V.setAttribute('aria-labelledby','vcap');
V.innerHTML=`<div class="vstage" tabindex="-1"><div class="vlayer"><img alt="" draggable="false"><div class="vset" lang="ko-Hant"></div></div></div>
<div class="vbar"><button type="button" data-a="prev">${bi('이전','Previous')}</button><span class="vn" aria-live="polite"></span><button type="button" data-a="next">${bi('다음','Next')}</button><span class="vz"><button type="button" data-a="out" aria-label="− ">−</button><output></output><button type="button" data-a="in" aria-label="+">+</button><button type="button" data-a="fit">${bi('맞춤','Fit')}</button></span></div>
<button type="button" class="vx" data-a="close">${bi('닫기','Close')}</button>
<section class="vside"><button type="button" class="vgrip" aria-expanded="false"><i aria-hidden="true"></i><span class="up">${bi('글 보기','Show the text')}</span><span class="dn">${bi('글 내리기','Hide the text')}</span></button><div class="vtext"></div></section>`;
document.body.append(V);box=$('.vstage',V);
V.addEventListener('cancel',e=>{e.preventDefault();close()});V.addEventListener('close',()=>{if(now())close();else setTimeout(()=>{const e=document.activeElement;if(!V.open&&(!e||e===document.body||V.contains(e)))last?.focus({preventScroll:true})})});
V.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)({prev:()=>step(-1),next:()=>step(1),in:()=>zoom(1.5),out:()=>zoom(1/1.5),fit,close})[b.dataset.a]();
const m=e.target.closest('[data-m]');if(m)jump(+m.dataset.m);const l=e.target.closest('[data-tab]');if(l){tab=l.dataset.tab;text()}const w=e.target.closest('[data-set-as]');if(w){V.classList.toggle('flat',w.dataset.setAs==='flat');text()}
const s=e.target.closest('[data-i]');if(s&&!e.target.closest('a')){const o=s.closest('.vorig'),i=+s.dataset.i;line(i===at&&!matchMedia('(hover:hover)').matches?-1:i,o?'r':undefined)}});
V.addEventListener('mousemove',e=>{if(e.buttons||!e.movementX&&!e.movementY)return;/* the text scrolled, not the hand */const s=e.target.closest('[data-i]');if(s&&matchMedia('(hover:hover)').matches&&+s.dataset.i>=0&&+s.dataset.i!==at)line(+s.dataset.i,s.closest('.vread')?'o':'r')});
V.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;const r=e.target.closest('.vread,.vorig');
if(r&&(e.key==='ArrowDown'||e.key==='ArrowUp')){const n=$$('.vread [data-i]',V).length;line(Math.max(0,Math.min(n-1,at+(e.key==='ArrowDown'?1:-1))));e.preventDefault();return}
const f={ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),'+':()=>zoom(1.5),'=':()=>zoom(1.5),'-':()=>zoom(1/1.5),'0':fit}[e.key];if(f){f();e.preventDefault()}});
hands();grip();new ResizeObserver(()=>{if(cur&&fitted)fit();else put()}).observe(box)}
// ---- one document
function show(id){if(cur===id&&$('.vtext',V).innerHTML)return;cur=id;const d=D.d[id],L=$('.vlayer',V),m=$('img',L);at=mark=-1;
L.style.width=d.w+'px';L.style.height=d.h+'px';L.className='vlayer'+(d.sheet?' sheet':'')+(d.set?' set':'');V.classList.toggle('typeset',!!d.set);L.dataset.age=d.age;$$('.vm',L).forEach(n=>n.remove());
m.alt=d.alt;m.width=d.w;m.height=d.h;if(d.set)m.removeAttribute('src');else{m.src=d.sm;const big=new Image();big.src=d.src;big.decode().then(()=>{if(cur===id)m.src=d.src}).catch(()=>{if(cur===id)m.src=d.src})}
(d.m||[]).forEach((q,k)=>{const f=document.createElement('i');f.className='vm';f.dataset.age='early';f.style.cssText=`left:${q[1]*100}%;top:${q[2]*100}%;width:${q[3]*100}%;height:${q[4]*100}%`;L.append(f)});
const l=list(),k=l.indexOf(id);$('.vn',V).textContent=`${k+1} / ${l.length}`;$('[data-a=prev]',V).disabled=k<1;$('[data-a=next]',V).disabled=k>=l.length-1;
const nx=D.d[l[k+1]];if(nx?.src)new Image().src=nx.src;tab=en()?'en':'ko';text();start();$('.vtext',V).scrollTop=0}
const nm=i=>{const p=D.p[i];return`<a class="n ${D.d[cur].mix?'':p[2]}" href="#p=${encodeURIComponent(i)}">${p[0]}</a>`};
// the original, sentence by sentence; the hanja of a person of ours is a link
const old=(t,d,e)=>{const N=(d.who||[]).flatMap(i=>{const j=D.p[i][1]||'';return[[j,i],[j.slice(1),i]]}).filter(n=>n[0].length>1).sort((a,b)=>b[0].length-a[0].length),M=new Map(N.toReversed()),re=N.length&&new RegExp(N.map(n=>n[0]).join('|'),'g');
return t.o.map(([s,a,b])=>{s=s.replace(/ … /g,' …\n').replace(/&/g,'&amp;').replace(/</g,'&lt;');return`<span data-i="${e?b:a}">${re?s.replace(re,m=>`<a class="n" href="#p=${encodeURIComponent(M.get(m))}">${m}</a>`):s}</span>`}).join('')};
function text(){const d=D.d[cur],t=T[cur],H=[],e=tab==='en';const [ck,ce]=d.c,yk=d.y[0],q=(a,b)=>a===b?a:bi(a,b);
H.push(`<h2 id="vcap">${q(ck,ce)}</h2><p class="vmeta">${[d.title&&q(d.title[0],d.title[1]),yk&&!(d.title&&/\d{4}/.test(d.title[0]))&&q(d.y[0],d.y[1]),d.k,d.hold[0]&&q(d.hold[0],d.hold[1]),d.call&&q(d.call[0],d.call[1]),d.lic&&q(d.lic[0],d.lic[1])].filter(Boolean).join(' · ')}${d.url&&!d.set?` · <a href="${d.url}" target="_blank" rel="noopener">${bi('소장처에서 보기','At the holder')}</a>`:''}</p>`);
if(d.set){const at=(h)=>d.url?`<a href="${d.url}" target="_blank" rel="noopener">${h}</a>`:h;H.push(`<p class="vnote">${bi(`원본 사진 대신 글자를 새로 짜서 보인다. 원본은 ${at(d.hold[0])}에서 볼 수 있다.`,`The words are set in type here. The original can be seen at ${at(d.hold[1])}.`)}</p>`)}
if(d.m)H.push(`<ul class="vnames">${d.m.map((m,k)=>`<li><button type="button" data-m="${k}" aria-pressed="${k===mark}"><b lang="ko">${D.p[m[0]][0]}</b> <span lang="ko-Hant">${D.p[m[0]][1]}</span></button><a href="#p=${encodeURIComponent(m[0])}">${bi('인물 보기','Open person')}</a></li>`).join('')}</ul>`);
const has=new Set((d.m||[]).map(m=>m[0])),w=(d.who||[]).filter(i=>!has.has(i)&&!(ck.includes(`#p=${i}"`)));if(w.length)H.push(`<p class="vwho">${bi('나오는 사람','People in it')} ${w.map(nm).join(' ')}</p>`);
if(d.s)H.push(`<p class="vgo">${d.s.map(s=>`<a href="stories.html#s=${s[0]}">${bi('이야기: '+s[1],'Story: '+s[2])}</a>`).join('')}</p>`);
if(t&&(t.o.length||t.ko.length)){const flat=V.classList.contains('flat')||!t.v;
H.push(`<div class="vhead" role="tablist"><button type="button" role="tab" data-tab="ko" aria-selected="${!e}" lang="ko">한국어</button><button type="button" role="tab" data-tab="en" aria-selected="${e}" lang="en">English</button></div><div class="vread" tabindex="0" role="tabpanel" lang="${tab}"><p>${t[tab].map((s,i)=>`<span data-i="${i}" data-g="${e?t.g[i]:i}">${s.trim()}</span>${s.endsWith('\n')&&i<t[tab].length-1?'</p><p>':' '}`).join('')}</p></div>`);
if(t.o.length)H.push(`<div class="vpin"><div class="vhead"><h3>${bi('원문','Original')}</h3>${t.v?`<span role="group"><button type="button" data-set-as="up" aria-pressed="${!flat}">${bi('세로','Columns')}</button><button type="button" data-set-as="flat" aria-pressed="${flat}">${bi('가로','Lines')}</button></span>`:''}</div><div class="vorig${flat?'':' up'}" tabindex="0" lang="${t.v?'ko-Hant':'ko'}"><p>${old(t,d,e)}</p></div></div>`);}
else if(!/photo|사진|초상/.test(d.k))H.push(`<p class="vnote">${bi('아직 옮겨 적지 않았다.','Not transcribed yet.')}</p>`);
$('.vtext',V).innerHTML=H.join('');$('.vset',V).innerHTML=d.set&&t?`<p>${old(t,d,e)}</p>`:'';at=-1;const o=$('.vorig.up',V);if(o)o.scrollLeft=0}
// original and reading move together
function line(i,quiet){const G=quiet==='r'||i<0?i:+($(`.vread [data-i="${i}"]`,V)?.dataset.g??i);at=i;for(const c of ['.vset','.vorig','.vread']){const b=$(c,V);if(!b)continue;const S=i<0?[]:$$('[data-i]',b).filter(s=>(c!=='.vread'?+s.dataset.i===G:quiet==='r'?+s.dataset.g===i:+s.dataset.i===i)&&s.textContent.trim());b.classList.toggle('on',i>=0&&(c==='.vread'||S.length>0));$$('.is',b).forEach(s=>s.classList.remove('is'));S.forEach(s=>s.classList.add('is'));
if(c==='.vset'){if(S[0]&&!fitted&&quiet!=='r'){const r=S[0].getBoundingClientRect(),q=box.getBoundingClientRect();x+=q.left+q.width/2-(r.left+r.right)/2;if(r.height<q.height)y+=q.top+q.height/2-(r.top+r.bottom)/2;put(true)}continue}
if(S[0]&&!(quiet&&(quiet==='r')!==(c==='.vread'))){const r=S[0].getBoundingClientRect(),q=(c==='.vread'?$('.vtext',V):b).getBoundingClientRect(),how={behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'};
if(c==='.vorig'){const l=S.at(-1).getBoundingClientRect(),a=Math.min(r.left,l.left),z=Math.max(r.right,l.right);if(a<q.left||z>q.right)b.scrollBy({left:z-q.right+(q.width-Math.min(q.width,z-a))/2,...how});if(r.top<q.top||r.bottom>q.bottom)b.scrollBy({top:r.top-q.top-20,...how})}
else{const pin=$('.vpin',V),low=pin?.offsetHeight&&getComputedStyle(pin).position==='sticky'?Math.min(q.bottom,pin.getBoundingClientRect().top):q.bottom;if(r.top<q.top||r.bottom>low)$('.vtext',V).scrollBy({top:r.top-q.top-Math.max(20,(low-q.top)/3),...how})}}}}
// ---- the picture under the hand
const put=(slow)=>{const d=D.d[cur],W=box.clientWidth,H=box.clientHeight,w=d.w*z,h=d.h*z,L=$('.vlayer',V);x=w<=W?(W-w)/2:Math.min(24,Math.max(W-w-24,x));y=h<=H?(H-h)/2:Math.min(24,Math.max(H-h-24,y));L.classList.toggle('slow',!!slow);L.style.transform=`translate(${x}px,${y}px) scale(${z})`;L.style.setProperty('--z',z);$('output',V).textContent=Math.round(z/fitZ*100)+'%'};
const measure=()=>{const d=D.d[cur],p=box.clientWidth<700?12:40;fitZ=Math.max(.02,Math.min((box.clientWidth-2*p)/d.w,(box.clientHeight-2*p)/d.h,d.set?2.4:1.29))/* a scan opens at no more than 1.3 times its own pixels */};
function fit(){measure();z=fitZ;fitted=true;mark=-1;frames();put(true)}
function start(){const d=D.d[cur];measure();z=fitZ;fitted=true;if(d.w/d.h<.3&&d.w*fitZ<150){z=Math.min(d.set?1.8:1.29,Math.max(fitZ,Math.min(box.clientWidth*.7,230)/d.w));fitted=z===fitZ;y=24}if(d.set&&64*z<19){z=19/64;fitted=false;x=-1e6;y=24}put()}
function zoom(f,cx=box.clientWidth/2,cy=box.clientHeight/2,slow=true){const n=Math.min(Math.max(fitZ*8,3),Math.max(Math.min(fitZ,1)*.8,z*f));x=cx-(cx-x)*n/z;y=cy-(cy-y)*n/z;z=n;fitted=Math.abs(z-fitZ)<.001;put(slow)}
const frames=()=>{$$('.vm',V).forEach((f,k)=>f.classList.toggle('is',k===mark));$('.vlayer',V).classList.toggle('on',mark>=0);$$('[data-m]',V).forEach((b,k)=>b.setAttribute('aria-pressed',k===mark))};
function jump(k){if(k===mark)return fit();const d=D.d[cur],[,a,b,c,e]=d.m[k];mark=k;const w=c*d.w,h=e*d.h;z=Math.min(Math.max(fitZ*8,3),Math.max(fitZ,Math.min(box.clientWidth*.5/w,box.clientHeight*.5/h,2.6)));x=box.clientWidth/2-(a*d.w+w/2)*z;y=box.clientHeight/2-(b*d.h+h/2)*z;fitted=false;frames();put(true);if(innerWidth<900)sheet(snap()[0])}
function hands(){const P=new Map;let d0=0,moved=0,sx=0,sy=0,t0=0,last=0,lx=0,ly=0,pinched=false;const pos=e=>{const r=box.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
box.addEventListener('wheel',e=>{e.preventDefault();const[a,b]=pos(e);zoom(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*(e.ctrlKey?.012:.004)),a,b,false)},{passive:false});
box.addEventListener('pointerdown',e=>{if(e.button)return;try{box.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,pos(e));if(P.size===1){[sx,sy]=pos(e);moved=0;t0=e.timeStamp;pinched=false}else{pinched=true;const[a,b]=[...P.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1])}});
box.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const n=pos(e);P.set(e.pointerId,n);if(P.size===2){const[a,b]=[...P.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d0)zoom(q/d0,(a[0]+b[0])/2,(a[1]+b[1])/2,false);d0=q;x+=(n[0]-o[0])/2;y+=(n[1]-o[1])/2;put()}else{moved=Math.max(moved,Math.hypot(n[0]-sx,n[1]-sy));x+=n[0]-o[0];y+=n[1]-o[1];if(fitted&&e.pointerType==='touch'){const L=$('.vlayer',V),d=D.d[cur];L.classList.remove('slow');L.style.transform=`translate(${(box.clientWidth-d.w*z)/2+n[0]-sx}px,${(box.clientHeight-d.h*z)/2}px) scale(${z})`}else put()}});
const up=e=>{if(!P.delete(e.pointerId))return;if(P.size)return;const[a,b]=pos(e);if(pinched){if(z<fitZ)fit();return}
if(e.type==='pointercancel'){put(true);return}
if(fitted&&e.pointerType==='touch'&&Math.abs(a-sx)>55&&Math.abs(a-sx)>1.4*Math.abs(b-sy)){const q=cur;step(a<sx?1:-1);if(q===cur)put(true);return}
if(moved<8){const d=D.d[cur],on=d.set&&document.elementFromPoint(e.clientX,e.clientY),to=on&&on.closest('.vset a'),ln=on&&on.closest('.vset [data-i]');if(to){location.hash=to.hash;return}if(ln&&+ln.dataset.i>=0)line(+ln.dataset.i,'r');if(e.timeStamp-last<320&&Math.hypot(a-lx,b-ly)<30){last=0;if(z>fitZ*1.05)fit();else zoom(2.6,a,b);return}last=e.timeStamp;lx=a;ly=b;
const k=(d.m||[]).findIndex(m=>{const u=(a-x)/z/d.w,v=(b-y)/z/d.h;return u>m[1]&&u<m[1]+m[3]&&v>m[2]&&v<m[2]+m[4]});if(k>=0){mark=k;frames()}}
put(fitted)};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up)}
// ---- on a phone the text is a sheet pulled up from below
const snap=()=>[Math.min(150,innerHeight*.22),innerHeight*.56,innerHeight-96],sheet=h=>{V.style.setProperty('--s',h+'px');const up=h>snap()[0]+20;V.classList.toggle('pulled',up);$('.vgrip',V).setAttribute('aria-expanded',up)};
function grip(){const g=$('.vgrip',V),S=$('.vside',V);let y0=null,h0=0,m=0,hold=0;sheet(snap()[0]);
g.addEventListener('pointerdown',e=>{y0=e.clientY;h0=S.offsetHeight;m=0;g.setPointerCapture(e.pointerId)});
g.addEventListener('pointermove',e=>{if(y0===null)return;m=Math.max(m,Math.abs(e.clientY-y0));if(m>5){V.style.setProperty('--s',Math.max(90,Math.min(innerHeight-96,h0+y0-e.clientY))+'px')}});
g.addEventListener('pointerup',()=>{if(y0===null)return;y0=null;if(m>5){hold=1;const h=S.offsetHeight,s=snap();sheet(s.reduce((a,b)=>Math.abs(b-h)<Math.abs(a-h)?b:a))}});
g.addEventListener('click',()=>{if(hold){hold=0;return}sheet(V.classList.contains('pulled')?snap()[0]:snap()[1])});
addEventListener('resize',()=>sheet(V.classList.contains('pulled')?snap()[1]:snap()[0]))}
sync()})();
