(()=>{const R=document.documentElement,$=(s,n=document)=>n.querySelector(s),$$=(s,n=document)=>[...n.querySelectorAll(s)];
// language: Korean until somebody picks English
$('[data-lang]').addEventListener('click',()=>{const l=R.dataset.l==='ko'?'en':'ko';R.dataset.l=R.lang=l;try{localStorage.familyLang3=l}catch(e){}});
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

// a person's name anywhere leads to his article (links made by scripts may still say #p=ID)
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#p="]');if(a&&!/person\.html$/.test(location.pathname)){e.preventDefault();e.stopImmediatePropagation();location.href='person.html'+a.getAttribute('href')}},true);

// ages.html: every step in the history keeps its height (state.y), so that closing a picture or the search, and Back, lead to the line one was reading
// #park, #yi, #park/early; the old #early opens that age on the side last seen; #at=ID goes to the first entry that names this person
(()=>{const M=document.querySelector('.ages main');if(!M)return;history.scrollRestoration='manual';const R=document.documentElement,$$=(s,n=M)=>[...n.querySelectorAll(s)],mem=(k,v)=>{try{return v?localStorage[k]=v:localStorage[k]}catch(e){}};
let side='park';const open=s=>{side=s;mem('agesSide',s);$$('.side').forEach(d=>d.hidden=d.id!=='side-'+s);$$('.tabs a').forEach(a=>a.getAttribute('href')==='#'+s?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
// where an address leads: the side, and the age or entry in it
const find=h=>{const last=mem('agesSide')==='yi'?'yi':'park';
if(h.startsWith('at=')){const id=h.slice(3),a=['.say p:not(.roll) a','.entry a','.folk a'].map(q=>$$(q).find(a=>decodeURIComponent(a.hash)==='#p='+id)).find(Boolean),to=a?.closest('.entry,.ep');return to?[to.closest('.side').id.slice(5),to]:[last]}
if(/^(modern|colonial|late|early|goryeo|silla)$/.test(h)){const s=[last,last==='yi'?'park':'yi'].find(s=>document.getElementById(s+'/'+h));return[s,document.getElementById(s+'/'+h)]}
const s=h.split('/')[0];return s==='park'||s==='yi'?[s,h===s?null:document.getElementById(h)]:h?null:['park']};
const go=first=>{const h=decodeURIComponent(location.hash.slice(1)),f=find(h),y=history.state?.y;if(!f)return at();open(f[0]);
if(y!=null){scrollTo({top:y,behavior:'instant'});return at()}
if(f[1]){const b=document.getElementById('side-'+side).querySelector('.bar'),top=f[1].getBoundingClientRect().top+scrollY;scrollTo(0,top-b.offsetHeight-(parseFloat(getComputedStyle(b).top)||0)+1)}else if(h||!first)scrollTo(0,0);at()};
// the year on the line under the bar, and the paper of its age
let tick=0;const at=()=>{tick=0;const S=document.getElementById('side-'+side),bar=S.querySelector('.bar'),foot=bar.getBoundingClientRect().bottom,above=(s,y,n)=>$$(s,n).filter(e=>e.getBoundingClientRect().top<=y).pop();
const line=foot+innerHeight*.18,ep=above('.ep',line,S)||S.querySelector('.ep'),en=above('.entry',line,ep)||ep.querySelector('.entry');
S.querySelector('.yn').innerHTML='about'in en.dataset?`<span class="ko" lang="ko">${en.dataset.y}년 무렵</span><span class="en" lang="en">about ${en.dataset.y}</span>`:en.dataset.y+'<span class="ko" lang="ko">년</span>';const age=(above('.ep',foot+40,S)||S.querySelector('.ep')).dataset.age;if(R.dataset.age!==age)R.dataset.age=age;
$$('.bar a',S).forEach(a=>a.dataset.age===ep.dataset.age?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
const over=()=>history.state?.d||history.state?.find||document.querySelector('dialog[open]');let rest=0;const keep=()=>{if(document.readyState==='complete'&&!over())history.replaceState({...history.state,y:Math.round(scrollY)},'')};
const soon=()=>{tick||=requestAnimationFrame(at);clearTimeout(rest);rest=setTimeout(keep,150)};addEventListener('scroll',soon,{passive:true});addEventListener('resize',soon);addEventListener('hashchange',()=>{if(!over())go()});
M.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();history.replaceState(null,'');go()}});go(true);addEventListener('load',()=>location.hash&&go(true))})();

// The wall: two sides, one shown at a time, as on ages.html (#park, #yi, #yi/books; the old #books goes to the first side that has it). #d=ID belongs to viewer.js, which asks here for the side of its document.
// Every step in the history keeps its height (state.y): Back, and closing a document, lead to the line one was reading. Then the paper of the age on screen, and the heading the reader is under.
(()=>{const W=document.getElementById('wall');if(!W)return;history.scrollRestoration='manual';const R=document.documentElement,M=W.parentNode,$$=(s,n=M)=>[...n.querySelectorAll(s)],mid=matchMedia('(min-width:761px) and (max-width:1100px)');let side='park',t=0,rest=0;
const age=()=>{t=0;const S=document.getElementById('side-'+side),s=$$('.wall',S).findLast(s=>s.getBoundingClientRect().top<innerHeight*.4)||S.querySelector('.wall');if(R.dataset.age!==s.dataset.age)R.dataset.age=s.dataset.age;$$('.walljump a',S).forEach(a=>a.hash==='#'+s.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
const show=s=>{side=s;$$('.side').forEach(d=>d.hidden=d.id!=='side-'+s);$$('.tabs a').forEach(a=>a.hash==='#'+s?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
window.wallSide=s=>{if(s&&s!==side){show(s);age()}return side};
const find=h=>{const s=h.split('/')[0]||'park',e=h&&h!==s?document.getElementById(h):s==='park'||s==='yi'?null:document.getElementById('park/'+h)||document.getElementById('yi/'+h);return e?.closest('.side')?[e.closest('.side').id.slice(5),e]:s==='park'||s==='yi'?[s]:null};
const go=first=>{const h=decodeURIComponent(location.hash.slice(1)),y=history.state?.y,f=h.startsWith('d=')?null:find(h);if(f){show(f[0]);if(y!=null)scrollTo({top:y,behavior:'instant'});else if(f[1])f[1].scrollIntoView({behavior:'instant'});else if(h||!first)scrollTo({top:0,behavior:'instant'})}age()};
const over=()=>history.state?.d||history.state?.find||document.querySelector('dialog[open]'),keep=()=>{if(document.readyState==='complete'&&!over())history.replaceState({...history.state,y:Math.round(scrollY)},'')};
addEventListener('scroll',()=>{t||=requestAnimationFrame(age);clearTimeout(rest);rest=setTimeout(keep,150)},{passive:true});addEventListener('hashchange',()=>{if(!over())go()});
M.addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.metaKey||e.ctrlKey)return;keep();if(a.getAttribute('href')[0]==='#'&&a.hash===location.hash){e.preventDefault();history.replaceState(null,'');go()}},true);
const draw=()=>{W.classList.toggle('some',mid.matches);age()};mid.addEventListener('change',draw);draw();go(true);const put=scrollY;addEventListener('load',()=>{if(!over()&&Math.abs(scrollY-put)<2)go(true)})})();

// The People door (people.html): the father's side or the mother's, chosen with the two tabs (people.html#park, #yi; #park/early goes to an age). By generation from today back: first the house line, large, then the kings and the main people of that generation, then everybody else, each man with his wives beside him; or in the order of the alphabet. What the search field finds comes from both sides, each under its own heading.
addEventListener('DOMContentLoaded',async()=>{const box=document.querySelector('#folk');if(!box)return;const R=document.documentElement,T=window.family,{bi,esc,han,both,link,near}=T,field=document.querySelector('#who'),say=document.querySelector('.folk>.sr'),bar=document.querySelector('.folk .bar'),sort=document.querySelector('.sort');
let F,RANK;try{[,F,RANK]=await Promise.all([T.base(),T.get('faces.json'),T.get('rank.json').catch(()=>({}))])}catch(e){box.innerHTML=`<p>${bi('명단을 불러오지 못했다. 인터넷 연결을 확인하고 이 쪽을 다시 열어 주십시오.','The list could not be loaded. Check the connection and open this page again.')}</p>`;return}
const {P,K,A}=T,SIDE={p:['아버지 쪽','Father’s side','순천 박씨','Suncheon Park'],y:['어머니 쪽','Mother’s side','한산 이씨','Hansan Yi']},AGE={modern:['해방 뒤','After 1945'],colonial:['일제강점기','Under Japan'],late:['조선 후기','Later Joseon'],early:['조선 전기','Early Joseon'],goryeo:['고려','Goryeo'],silla:['신라','Silla']};
const LINE=new Set(Object.values(K.clan).flat()),rel=n=>K.rel[n]||{},wives=n=>(rel(n).w||[]).filter(w=>P[w].g===P[n].g&&P[w].s===P[n].s),kin=n=>!!K.word[n]||/~[^+]*$/.test(P[n].i.split('/').pop());
const nm=n=>`<a href="${link(P[n].i)}">${P[n].n?bi(esc(P[n].h),esc(P[n].n)):esc(P[n].h)}</a>`,hj=n=>P[n].j?` <span class="hj" lang="ko-Hant">${esc(P[n].j)}</span>`:'',yr=n=>P[n].d?` <span class="d">${both(P[n].d)}</span>`:'';
const face=n=>{const f=F[P[n].i];return f?`<img src="${f[0]}" width="${f[1]}" height="${f[2]}" alt="" loading="lazy" decoding="async">`:''};
// who stands out (data/rank.json): a king with his title in gold, a main person with a short title; anybody else as before, in the house line with the office
const rank=n=>RANK[P[n].i],is=n=>rank(n)?` is-${rank(n).k}`:'',office=n=>{const r=rank(n),t=r?r.o||(r.t[0]===P[n].h?A.ti[P[n].t]:0)||r.t:A.ti[P[n].t];return t?`<small class="${r?.k||''}">${bi(...t.map(esc))}</small>`:''};
const what=n=>{const w=F[P[n].i]?.[5];return w?` <small class="what">${bi(esc(w[1]),esc(w[0]))}</small>`:''}; // what the picture is: a statue, a tomb
const W=()=>`<small>${bi('부인','wife')}</small> `;
// one household on one line; with say: whose wife, brother or child somebody is
const row=(n,tell)=>`<li class="${is(n).trim()}">${face(n)}<span>${nm(n)}${hj(n)}${yr(n)}${rank(n)?` ${office(n)}`:''}${tell?` <small>${near(n)}</small>`:wives(n).map(w=>` <span class="w">${W()}${nm(w)}${yr(w)}${rank(w)?` ${office(w)}`:''}</span>`).join('')}</span></li>`;
// brothers and sisters: one running line for each family, the word (남동생, 매부 …) behind each name
const kinOf=n=>P[n].i.replace(/~[^~+/]*$/,''),sibs=l=>{const M=new Map;for(const n of l){const k=kinOf(n);M.has(k)?M.get(k).push(n):M.set(k,[n])}return[...M].map(([k,l])=>{const o=T.I.get(k);return`<p class="sib">${o===undefined?'':`<span class="of">${bi(`${esc(P[o].h)}의 형제자매`,`Brothers and sisters of ${P[o].n?esc(P[o].n):esc(P[o].h)}`)}</span>`}${l.map(n=>{const w=wives(n),her=w.filter(x=>P[x].i.endsWith('♀')),word=n=>K.word[n]?` <small>${bi(K.word[n],EN[K.word[n]]||'')}</small>`:'';return`<span class="one">${her.length?her.map(x=>`${nm(x)} <small>${bi('남편','husband')}</small> `).join('')+nm(n)+hj(n)+yr(n):nm(n)+hj(n)+yr(n)+word(n)+w.map(x=>` <span class="w">${W()}${nm(x)}${yr(x)}</span>`).join('')}</span>`}).join('')}</p>`}).join('')};
const EN={형:'older brother',오빠:'older brother',남동생:'younger brother',누나:'older sister',언니:'older sister',여동생:'younger sister',누이:'sister',자매:'sister',형제:'brother',이복형제:'half-brother','이복 남동생':'younger half-brother'};
const big=(n,cls)=>`<div class="line${cls===1?' also':''}"><div class="p${is(n)}">${face(n)}<p><b>${nm(n)}</b>${hj(n)}${yr(n)}${F[P[n].i]?.[4]?`<small>${bi(esc(F[P[n].i][4]),esc(F[P[n].i][3]))}</small>`:office(n)}${what(n)}</p></div>${wives(n).map(w=>`<div class="p${is(w)}">${face(w)}<p>${W()}<b class="w">${nm(w)}</b>${hj(w)}${yr(w)}${rank(w)?office(w):''}</p></div>`).join('')}</div>`;
const born=n=>{const d=P[n].d;if(!d)return 0;const m=/^(\d{3,4})(?:년생|–)/.exec(Array.isArray(d)?d[0]:d);return m?+m[1]:0};
const WORD=[,['부모 세대','Parents'],['조부모 세대','Grandparents'],['증조부모 세대','Great-grandparents'],['고조부모 세대','Great-great-grandparents']],gen=g=>WORD[g]||[`${g}대조`,`${g} generations back`];
const all=s=>P.map((p,n)=>n).filter(n=>P[n].s===s&&P[n].h);
function byGen(s){const G=[];for(const n of all(s))(G[P[n].g]||=[]).push(n);let a=0,B=[];const jump=[];
G.forEach((l,g)=>{const mine=l.filter(n=>LINE.has(n)),in_=new Set(l),taken=new Set(l.flatMap(n=>wives(n).filter(w=>in_.has(w)))),rest=l.filter(n=>!LINE.has(n)&&!taken.has(n)),votes=(mine.length?mine:l).map(n=>P[n].a).sort(),v=votes[votes.length>>1];
if(!B.length||v>a){a=Math.max(a,v);const k=A.ages[a];B.push([k,[]]);jump.push([`${HASH[s]}/${k}`,...AGE[k]])}
const y=l.filter(n=>!kin(n)).map(born).filter(Boolean),lo=Math.min(...y),hi=Math.max(...y),free=rest.filter(n=>!kin(n)),out=n=>rank(n)||wives(n).some(rank),also=free.filter(out),up=free.filter(n=>!out(n)),sib=rest.filter(kin);
B.at(-1)[1].push([`gen-${g}`,`<h3>${bi(...gen(g))}${y.length>1&&lo<hi?` <small>${bi(`${lo}–${hi}년에 태어남`,`born ${lo}–${hi}`)}</small>`:''}</h3>${mine.length+also.length?`<div class="lines">${mine.map(big).join('')}${also.length?`<div class="more">${also.map(n=>big(n,1)).join('')}</div>`:''}</div>`:''}<div class="all">${up.length?`<ul>${up.map(n=>row(n)).join('')}</ul>`:''}${sib.length?`<div class="sibs">${sibs(sib)}</div>`:''}</div>`])});
return[B.map(([k,l])=>`<div class="sheaf" data-age="${k}" id="${HASH[s]}/${k}">${l.map(x=>`<section class="${x[0]}">${x[1]}</section>`).join('')}</div>`).join(''),jump]}
const HEAD='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',PLAIN={ㄲ:'ㄱ',ㄸ:'ㄷ',ㅃ:'ㅂ',ㅆ:'ㅅ',ㅉ:'ㅈ'},first=h=>{const c=HEAD[(h.charCodeAt(0)-0xac00)/588|0]||'·';return PLAIN[c]||c},abc=new Intl.Collator('ko');
function byName(s){const M=new Map;for(const n of all(s).sort((a,b)=>abc.compare(P[a].h,P[b].h)||P[a].g-P[b].g)){const c=first(P[n].h);M.has(c)?M.get(c).push(n):M.set(c,[n])}
return[`<div class="sheaf">${[...M].map(([c,l])=>`<section id="${HASH[s]}/${c}"><h3>${c}</h3><ul>${l.map(n=>row(n,1)).join('')}</ul></section>`).join('')}</div>`,[...M.keys()].map(c=>[`${HASH[s]}/${c}`,c,c])]}
const main=document.querySelector('.folk'),tabs=[...document.querySelectorAll('.tabs a')],HASH={p:'park',y:'yi'};
const title=(s,x='')=>`<h2 class="${HASH[s]}">${bi(SIDE[s][0],SIDE[s][1])} <small>${bi(SIDE[s][2],SIDE[s][3])}</small>${x}</h2>`;
// the person the tree ends in stands above both sides; the field finds that name too
const ME=`<a href="${link(K.end.h)}"><b>${esc(K.end.h)}</b></a> ${both(K.end.d)}`,isMe=q=>[K.end.h,[...K.end.h].map(first).join('')].some(x=>x.includes(q.replace(/\s/g,'')));
document.querySelector('.ask .me').innerHTML=ME;
// st: the side, the order and the words in the field. The address holds the side, the history the rest and the height on the page
const st={s:'p',o:'gen',q:''},keep=()=>history.replaceState({...history.state,folk:{o:st.o,q:st.q},y:Math.round(scrollY)},'');
const mark=s=>tabs.forEach(a=>a.id===HASH[s]?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
let turn=0;async function draw(){const t=++turn,q=st.q.trim();bar.hidden=!!q;
sort.innerHTML=[['gen','세대 순','By generation'],['abc','가나다 순','By name']].map(([k,a,b])=>`<button type="button" data-o="${k}" aria-pressed="${!q&&st.o===k}">${bi(a,b)}</button>`).join('');
if(q){const r=(await T.find(q))?.P||[];if(t!==turn)return;const by=s=>r.filter(x=>P[x.n].s===s).map(x=>x.n),me=isMe(q),sum=r.length+me,L=['p','y'].map(s=>[s,by(s)]).filter(x=>x[1].length);
mark(L.length===1?L[0][0]:st.s);say.textContent=R.dataset.l==='en'?`${sum} found`:`${sum}명을 찾았다`;
box.innerHTML=sum?(me?`<p class="me">${ME}</p>`:'')+L.map(([s,l])=>`<div class="side">${title(s,` <small>${bi(l.length.toLocaleString()+'명',l.length.toLocaleString())}</small>`)}<div class="sheaf"><section><ul>${l.map(n=>row(n,1)).join('')}</ul></section></div></div>`).join(''):`<p class="none">${bi(`‘${esc(q)}’에 맞는 사람이 없다. 이름의 한 글자나 첫소리만 써도 찾을 수 있다.`,`Nobody matches “${esc(q)}”. One syllable or the first consonants are enough.`)}</p>`;return}
say.textContent='';mark(st.s);const [h,j]=(st.o==='gen'?byGen:byName)(st.s);
bar.innerHTML=`<p>${bi(SIDE[st.s][0],SIDE[st.s][1])}</p><div>${j.map(x=>`<a href="#${x[0]}"><b>${bi(x[1],x[2])}</b></a>`).join('')}</div>`;box.innerHTML=`<div class="side"><h2 class="sr">${bi(SIDE[st.s][0],SIDE[st.s][1])}</h2>${h}</div>`;at()}
// where one is: the age or the letter under the bar
let tick=0;const at=()=>{tick=0;if(bar.hidden)return;const y=bar.getBoundingClientRect().bottom+60,x=[...box.querySelectorAll('[id]')].filter(e=>e.getBoundingClientRect().top<=y).pop()||box.querySelector('[id]');bar.querySelectorAll('a').forEach(a=>decodeURIComponent(a.hash.slice(1))===x?.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
// where an address leads: park, yi, park/early, park/ㄱ; also the older p, y and p-early
async function go(){let h='';try{h=decodeURIComponent(location.hash.slice(1))}catch(e){}const s={...history.state},m=/^(p|y|park|yi)(?:[/-](.+))?$/.exec(h);st.s=m&&m[1][0]==='y'?'y':'p';const to=m?.[2];
if(s.folk){st.o=s.folk.o;st.q=s.folk.q}else{st.q='';if(to)st.o=/^[ㄱ-ㅎ]$/.test(to)?'abc':'gen'}field.value=st.q;await draw();
if(s.y!=null)scrollTo({top:s.y,behavior:'instant'});else{const e=to&&document.getElementById(HASH[st.s]+'/'+to);scrollTo({top:e?e.getBoundingClientRect().top+scrollY-bar.offsetHeight-(parseFloat(getComputedStyle(bar).top)||0)+1:0,behavior:'instant'})}keep();at()}
history.scrollRestoration='manual';await go();if(tabs.includes(document.activeElement))document.activeElement.blur(); // the address names the tab: no frame round it on opening

field.addEventListener('input',()=>{st.q=field.value;keep();draw()});
sort.addEventListener('click',e=>{const b=e.target.closest('[data-o]');if(!b)return;st.o=b.dataset.o;st.q=field.value='';keep();draw().then(()=>sort.querySelector(`[data-o=${st.o}]`).focus())});
main.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;
// the tab or the jump that the address already names: go there again
if(a.matches('.tabs a,.bar a')){if(a.hash===location.hash||a.id==='park'&&!location.hash){e.preventDefault();history.replaceState(null,'',a.hash);go()}return}
// somebody chosen among what was found: the list stands on that person's side from then on
if(st.q&&a.closest('#folk .side')){const n=T.I.get(decodeURIComponent(a.hash.slice(3)));if(n!==undefined&&P[n].s!==st.s){st.s=P[n].s;history.replaceState(history.state,'','#'+HASH[st.s]);mark(st.s)}}});
const over=()=>history.state?.find||document.querySelector('dialog[open]');addEventListener('hashchange',()=>{if(!over())go()});
let rest=0;addEventListener('scroll',()=>{tick||=requestAnimationFrame(at);clearTimeout(rest);rest=setTimeout(()=>over()||keep(),150)},{passive:true});addEventListener('pagehide',()=>over()||keep())});

// People: the shared readers of data/ (window.family, used by the search, the People door and the article) and the article itself, person.html#p=<id>.
// Data: people.json (P, one row each), kin.json (K, numbers are places in P), p/<nn>.json (the cards), life.json (pages/person.py), facts.json (pictures), stories.json, places.json; fetched when first needed.
(()=>{const R=document.documentElement,$=(s,n=document)=>n.querySelector(s),$$=(s,n=document)=>[...n.querySelectorAll(s)];
const small=matchMedia('(max-width:760px),(max-height:480px)'),cache={},get=f=>cache[f]||=fetch('data/'+f).then(r=>{if(!r.ok)throw Error(f);return r.json()}).catch(e=>{delete cache[f];throw e});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),han=s=>s.replace(/[\u3400-\u9fff\uf900-\ufaff]+/g,'<span lang="ko-Hant">$&</span>'),
bi=(ko,en)=>ko===en||en==null?ko??'':`<span class="ko" lang="ko">${ko}</span><span class="en" lang="en">${en}</span>`,two=(p,f=x=>x)=>bi(f(p[1]),f(p[0])),both=v=>Array.isArray(v)?bi(esc(v[0]),esc(v[1])):esc(v||''),link=i=>'person.html#p='+encodeURIComponent(i),plain=s=>(s||'').replace(/<[^>]+>/g,'');
// the living: 1963년생 / born 1963, not 1963–현재
const alive=d=>{const [k,e]=Array.isArray(d)?d:[d,d],y=/^(\d{4})(?:–현재|년생)$/.exec(k);return y?[y[1]+'년생','born '+y[1]]:d.map?[k,e]:d};
let P,K,I,A,DAD;const base=()=>Promise.all([get('people.json'),get('kin.json')]).then(([p,k])=>{if(!P){A=p;P=p.p;K=k;I=new Map(P.map((x,n)=>[x.i,n]));for(const s of['u','dash','trad','odd','openm'])K[s]=new Set(K[s]);DAD=new Set(Object.values(K.rel).flatMap(r=>[...(r.f||[]),...(r.b||[])]));
for(const x of P){if(x.d)x.d=alive(x.d);const m=!x.n&&/^(\S+) \((\S+)의 딸\)$/.exec(x.h);if(m)x.n=`${m[1]} (daughter of ${m[2]})`}}});
// a card lies in p/<sum of the UTF-16 units of its id, modulo n>.json (data.py)
const shard=async i=>{const {n}=await get('p/index.json');let s=0;for(let k=0;k<i.length;k++)s+=i.charCodeAt(k);return(await get(`p/${String(s%n).padStart(2,'0')}.json`))[i]};
const name=(n,cls='n')=>{const p=P[n];return`<a class="${cls} ${p.s==='p'?'park':'yi'}" href="${link(p.i)}">${p.n?bi(esc(p.h),esc(p.n)):esc(p.h)}</a>`};
// 한글 이름 漢字 (years), the one way of naming; "probable" where the tree draws this person's box dashed
const maybe=()=>` <small class="prob">${bi('추정','probable')}</small>`,full=n=>{const p=P[n];return`${name(n)}${p.j?` <span class="hj" lang="ko-Hant">${esc(p.j)}</span>`:''}${p.d?` <span class="d">(${both(p.d)})</span>`:''}`},ENDS=()=>`<a class="n park" href="${link(K.end.h)}">${esc(K.end.h)}</a>`,ENDY=()=>` <span class="d">(${both(K.end.d)})</span>`;
// the paper a person lies on in the tree
const band=n=>A.ages[K.at[n]];
const main=n=>P[n].g===1&&K.nx[n]===-1&&!K.word[n];  // the two parents
// the next one down on the tree is the child, never the husband or wife the tree's line passes through (K.nx). -1: none, or a wife of several of whom the cards do not say that she is the mother (life.json stop)
const child=(n,stop)=>{if(stop?.includes(P[n].i))return-1;let x=n,y=K.nx[n];while(y>=0&&['h','w'].some(k=>K.rel[x]?.[k]?.includes(y))){x=y;y=K.nx[y]}return y};
// how somebody without a name of her own is told from the others: whose sister or brother, whose wife, whose child
function near(n){const r=K.rel[n]||{};if(K.word[n])return bi(...A.rel[P[n].r].map(esc));if(r.h)return bi(`${esc(P[r.h[0]].h)}의 부인`,`wife of ${esc(P[r.h[0]].h)}`);if(r.f){const man=r.w||DAD.has(n);return bi(`${esc(P[r.f[0]].h)}의 ${man?'아들':'자녀'}`,`${man?'son':'child'} of ${esc(P[r.f[0]].h)}`)}const c=child(n);return c>=0?bi(`${esc(P[c].h)}의 아버지`,`father of ${esc(P[c].h)}`):''}
window.family={base,get,bi,esc,han,name,full,near,child,link,both,band,small,main,plain,get P(){return P},get K(){return K},get I(){return I},get A(){return A}};

// ---- the article
const art=$('main.art');if(art){
const sec=(cls,ko,en,html)=>html?`<section class="a-${cls}"><h2>${bi(ko,en)}</h2>${html}</section>`:'',paras=(l,c='')=>(l||[]).map(p=>`<p${c&&` class="${c}"`}>${two(p)}</p>`).join('');
const src=s=>{if(!s||!(s[1]||s[2]))return'';const t=han(bi(esc(s[1]||s[2]),esc(s[0]||s[1]||s[2])));return s[2]?`<a href="${esc(s[2])}" target="_blank" rel="noopener">${t}</a>`:t};
const cite=l=>{const t=(l||[]).map(src).filter(Boolean).join(' · ');return t&&`<p class="src">${t}</p>`};
const row=(ko,en,v)=>v?`<dt>${bi(ko,en)}</dt><dd>${v}</dd>`:'';
const TALE={kwon:1,whip:1,magpie:1},tag=k=>TALE[k]?` <small class="trad">${bi('집안에 전하는 이야기','clan tradition')}</small>`:'';
// how a person is related to 박종우: the word of the card, and whose word it is
const GG={고조부:'Great-great-grandfather',고조모:'Great-great-grandmother'},sideOf=p=>p.s==='p'?', father’s side':', mother’s side';
function kin(n,c,stop=[]){const p=P[n],[en,ko]=c.r,e4=GG[ko.replace(/^외/,'')];if(e4)return bi(`${K.end.h}의 ${ko}`,`${e4} of ${K.end.h}${sideOf(p)}`);
// a brother or a sister's husband of long ago: whose, how far back and on which side; a wife who is no forebear, or not known to be one: whose wife
const o=I.get(p.i.replace(/~[^~+/]*$/,'')),far=x=>x!==undefined&&x!==n&&P[x].g>4&&/조상$|할아버지$/.test(A.rel[P[x].r][0]),said=(x,k,e)=>bi(`${K.end.h}의 ${A.rel[P[x].r][0]} ${k}`,`${e}, generation ${P[x].g} before ${K.end.h}${sideOf(p)}`),h=K.rel[n]?.h?.[0];
if(K.word[n]&&far(o))return said(o,ko,en);if(!K.word[n]&&far(h)&&(/세대$/.test(ko)||/조상$/.test(ko)&&stop.includes(p.i)))return said(h,`${P[h].h}의 부인`,`Wife of ${P[h].h}`);
if(K.word[n]||/의 /.test(ko))return two(c.r);const side=/^(Father|Mother),/.test(en)?'':sideOf(p),e=en.replace(/, generation \d+$/,'');
return bi(`${K.end.h}의 ${ko}`,/^Generation/.test(e)?`${e} before ${K.end.h}${side}`:`${e} of ${K.end.h}${side}`)}
const ENW={형:'older brother',오빠:'older brother',남동생:'younger brother',누나:'older sister',언니:'older sister',여동생:'younger sister',누이:'sister',자매:'sister',형제:'brother',이복형제:'half-brother','이복 남동생':'younger half-brother','양가 형제':'adoptive brother','생가 자매':'birth sister'};
const label=r=>({F:r.b?['양아버지','Adoptive father']:['아버지','Father'],B:['친아버지','Birth father'],M:r.b?['양어머니','Adoptive mother']:['어머니','Mother'],H:['남편','Husband'],W:['부인','Wife'],S:['형제자매','Brothers and sisters'],C:['자녀','Children']});
// a step drawn dashed on the tree (K.dash: the step from x down to K.nx[x]) or a dashed box (K.u) carries the one word "probable"
const doubt=(x,n)=>K.openm.has(n)&&K.rel[n].m?.includes(x)||K.openm.has(x)&&K.rel[x].m?.includes(n)||K.dash.has(x)&&K.nx[x]===n||K.dash.has(n)&&K.nx[n]===x||K.u.has(x);
// a person's nearest: as kin.json has them, and the mother and her child where a man had several wives and the cards tell which one she is
function rels(n,all){const r={...K.rel[n]},h=r.h?.[0],m=all['*'].mom,i=P[n].i;if(!r.m&&m[i])r.m=[I.get(m[i])];if(h>=0&&!r.c){const c=child(n,all['*'].stop);if(K.rel[h]?.w?.length===1)r.c=K.rel[h].c?.filter(x=>!K.odd.has(x));else if(c>=0&&!K.odd.has(c))r.c=[c]}return r}
const kids=(n,r)=>(r.c||[]).map(x=>[x]).concat(main(n)?[[null]]:[]);
// a pair of the family list: short ones stand two to a line
const pair_=(ko,en,v)=>`<div${/(<li>.*){3}|class="k"/.test(v)?' class="long"':''}>${row(ko,en,v)}</div>`;
function family(n,d,r){const T=label(r),k=d.k||{},own=P[n].i.replace(/.*\//,'').includes('~');
const one=(x,w)=>x===null?`<li>${ENDS()}${ENDY()}</li>`:`<li>${full(x)}${doubt(x,n)?maybe():''}${w&&K.word[x]?` <small>${bi(K.word[x],ENW[K.word[x]]||K.word[x])}</small>`:''}${P[x].i.endsWith('♀')&&K.rel[x]?.h&&K.rel[x].h[0]!==n?` <small>${bi('남편','husband')}</small> ${name(K.rel[x].h[0])}`:''}</li>`;
const bareName=l=>(l||[]).map(x=>`<li>${bi(...x.map(y=>esc(y).replace(/ (\(.*\))$/,' <span class="d">$1</span>')))}</li>`).join(''),m={W:[d.kin?.w1,d.kin?.w],C:[,d.kin?.c]};
const g=(t,l,w,x)=>l?.length||x||m[t]?.some(Boolean)?pair_(...T[t],(l?.length||m[t]?.some(Boolean)?`<ul>${bareName(m[t]?.[0])}${(l||[]).map(y=>one(y,w)).join('')}${bareName(m[t]?.[1])}</ul>`:'')+(x?`<div class="k">${said(x)}</div>`:'')):'';
const pair=main(n)?[P.findIndex((p,x)=>x!==n&&main(x))]:0,his=P[n].s==='p'; // the two parents are husband and wife
const h=(!r.f&&d.fa?pair_('아버지','Father',d.fa[1]?full(I.get(d.fa[1])):esc(d.fa[0])):'')+g('F',r.f)+g('B',r.b)+g('M',r.m)+g('H',pair&&!his?pair:r.h)+g('W',pair&&his?pair:r.w,0,k.w)+g('S',r.s,!own)+g('C',kids(n,r).map(x=>x[0]),0,k.c);return h&&`<dl class="kin">${h}</dl>`}
// the way down to 박종우, right under the opening: from parent to child, one name after the other
function way(n,stop){const l=[];let x=n;while((x=child(x,stop))>=0)l.push(x);if(!l.length&&!main(n))return'';for(const y of[n,...l.slice(0,-1)])if(stop.includes(P[y].i))return'';const z=l.length?l.at(-1):n;if(!main(z))return'';
return`<p class="way"><b>${esc(P[n].h)}</b> ${l.map(x=>`<i>→</i> ${name(x)} `).join('')}<i>→</i> ${ENDS()}</p>`}
// the notes of a card as whole sentences: the ending of a note becomes the ending of a sentence, an office or a kinship word gets its verb; what has another ending stays
const END=[['라고 함','라고 한다'],['다고 함','다고 한다'],['혼인함','혼인했다'],['나옴','나온다'],['있음','있다'],['없음','없다'],['아님','아니다'],['적힘','적혀 있다'],['실림','실려 있다'],['적음','적었다'],['됨','되었다'],['지음','지었다'],['떠남','떠났다'],['보임','보인다'],['지냄','지냈다'],['죽음','죽었다'],['어짐','어졌다'],['해짐','해졌다'],['받음','받았다'],['었음','었다'],['였음','였다'],['했음','했다'],['전함','전한다'],['않음','않다'],['당함','당했다'],['태어남','태어났다'],['들임','들였다'],['오름','올랐다'],['묻힘','묻혔다'],['따름','따랐다'],['세움','세웠다'],['모심','모셨다'],['다름','다르다'],['뽑힘','뽑혔다'],['내림','내렸다'],['같음','같다'],['함','했다'],['씀','썼다'],['둠','두었다'],[' 혼인',' 혼인했다'],['과 급제','과에 급제했다'],[' 즉위',' 즉위했다'],[' 별세',' 별세했다'],[' 사망',' 사망했다'],['합장','합장했다'],['추정','추정된다']];
const bat=w=>{const c=w.replace(/\([^)]*\)$/,'').charCodeAt(w.replace(/\([^)]*\)$/,'').length-1)-0xac00;return c>=0&&c<11172&&c%28>0},KINW=/(?:딸|아들|사위|손자|손녀|증손|후손|부인|어머니|생모|아버지|누이|사람|학자|형제|남매|장인|조상|처남|조카|아우|남동생|무덤|묘)(?:\([^)]*\))?$/,OFF=/(?:현감|현령|부사|판서|재상|호군|호장|전서|목사|참판|참의|의정|정승|시중|제학|군수|찬성사|총랑|부윤|정랑|좌랑|판관|장령|참봉|대언|판사|감찰|찰방|상서|평리|시정|직장|주부|승지|복야|낭장|장군|사직|판윤|유수|도사|원사|서령|관찰사|절도사|시랑|감무|첨사|현승|군사|사간|지평|정언|집의|별장|만호|첨정|봉사)(?:\([^)]*\))?$/;
const sent=s=>{s=s.trim().replace(/\.$/,'');if(!s||/[다까요]$/.test(s))return s&&s+'.';const e=END.find(([a])=>s.endsWith(a));if(e)return s.slice(0,-e[0].length)+e[1]+'.';const m=s.match(/^벼슬: (.+)$/)?.[1];if(m&&!/[.:]/.test(m))return`벼슬은 ${m}${bat(m)?'이었다':'였다'}.`;if(/^[^:]*$/.test(s)){if(OFF.test(s))return`${s}${bat(s)?'을':'를'} 지냈다.`;if(KINW.test(s))return`${s}${bat(s)?'이다':'다'}.`}return s+'.'};
const whole=ko=>plain(ko).replace(/&amp;/g,'&').split(/(?<!\d)\. (?=\S)/).map(sent).join(' '),said=l=>(l||[]).map(p=>`<p>${bi(han(esc(whole(p[1]))),p[0].replace(/\.?((?:<\/[^>]+>)*)$/,'$1.'))}</p>`).join('');
// a row of the box: no full stop behind a bare name or title
const brief=l=>(l||[]).map(p=>`<p>${bi(han(esc(whole(p[1]).replace(/([^다])\.$/,'$1'))),p[0])}</p>`).join('');
window.family.whole=whole;
// a portrait that is the same photograph as a document of this person: shown once, in the box, and a click opens the document with its words
const TWIN={'fig-x-saek':'x-saek','fig-yigok-tomb':'x-gokgrave'},twin=d=>d.face&&TWIN[d.face[0].replace(/^.*\/|\.\w+$/g,'')];
function box(n,c,d,r){const p=P[n],T=label(r),f=d.face;
// what the box says stands nowhere else: the family is in its own section, and bare years stand behind the name
const dt=d.dt||c.dt,bare=dt.every(x=>/^\d{3,4}년$/.test(plain(x[3]))&&!x[4]),dates=bare&&p.d&&!f&&!d.b?'':dt.map(x=>row(x[1],x[0]==='Died'&&x[1]==='별세'?'Passed away':x[0],two([x[2],x[3]])+(x[4]?` <small>${bi(han(esc(whole(x[5]))),x[4])}</small>`:''))).join('');
const w=f?.[4],land=f&&f[1]/f[2]>1.05,fig=f?`<figure class="face">${twin(d)?`<a href="documents.html#d=${twin(d)}">`:''}<img src="${f[0]}" width="${f[1]}" height="${f[2]}" style="max-width:${Math.floor(Math.min(f[1]*1.3,560*f[1]/f[2]))}px" alt="${esc(p.h)}${w?', '+esc(w[1]):''}">${twin(d)?'</a>':''}${w||f[3]?`<figcaption>${w?`<b class="what">${bi(esc(w[1]),esc(w[0]))}</b>`:''}${f[3]||''}</figcaption>`:''}</figure>`:'';
const rows=(d.b||[]).map(b=>row(b[1],b[0],brief(b[2]))).join('');if(!f&&!dates&&!rows)return'';
return`<aside class="box" aria-label="${esc(p.h)}">${fig&&dates&&!land&&!d.bio?`<div class="top">${fig}<dl>${dates}</dl></div><dl>${rows}</dl>`:`${fig}<dl>${dates}${rows}</dl>`}</aside>`}
// documents and pictures: a picture and its words. How large it is and where it stands: lay()
const read=(id,all)=>all['*'].read.includes(all['*'].same[id]||id)?`<p class="read"><a href="documents.html#d=${id}">${bi('원문과 풀이 보기','Read the old text line by line')}</a></p>`:'';
let CUT={};const GAP=10;
function fig(id,file,w,h,cls,alt,cap,words,type,more=''){return{id,file,w,h,r:w/h,cls,alt,type,html:n=>`<figure data-n="${n}"><div class="pc"></div><figcaption>${cap}${words?`<div class="rd">${words}</div>`:''}${more}</figcaption></figure>`}}
// the picture, pw wide; a tall narrow strip stands in k pieces side by side (data/strips.json), old columns read from the right, printed lines from the left
function shot(f,k,pw){const to=`href="documents.html#d=${f.id}"`,img=(alt,x='')=>`<img src="${f.file}" width="${f.w}" height="${f.h}" alt="${esc(alt)}" loading="lazy" decoding="async"${x}>`,c=CUT[f.id],a=c?.n[k];if(f.type)return`<a class="typeset" ${to}><span lang="ko-Hant">${f.type}</span></a>`;
return a?`<a class="cuts ${c.o} ${f.cls}" ${to}>${a.slice(1).map((z,j)=>`<span style="width:${pw}px;aspect-ratio:${(f.r/(z-a[j])).toFixed(4)}">${img(j?'':f.alt,` style="transform:translateY(-${(a[j]*100).toFixed(2)}%)"`)}</span>`).join('')}</a>`:`<a class="doc ${f.cls}" ${to} style="--r:${f.r.toFixed(4)}">${img(f.alt)}</a>`}
// page 976 of the 1994 book (the living are printed on it): title and link only, its reading stays behind the link as on the live page
const P976=/^y0[0-3]$/;
const doc=(s,all)=>fig(s.s,`img/${s.s}.webp`,s.w,s.h,'sheet',plain(s.c[1]),`<p class="cap">${two(s.c)}</p>`,s.en&&!P976.test(s.s)?bi(s.ko||s.en,s.en):'',s.t&&K.typed[s.s]&&plain(s.t).split('\n').map(l=>l.trim()).filter(Boolean).map(l=>`<i>${esc(l)}</i>`).join(''),read(s.s,all));
// of two pictures with the same sentence in their words only the first says it
function unsaid(l){const S=new Set,once=t=>(t||'').split(/(?<!\d)\. (?=\S)/).filter((x,n)=>{const o=x.replace(/\.$/,''),old=S.has(o);S.add(o);return!n||!old}).join('. ');return l.map(p=>{const q=[...p];q[3]=once(p[3]);q[4]=once(p[4]);return q})}
const plate=p=>fig(p[0],`pics/${p[0]}.webp`,p[1],p[2],p[8]?'sheet':'',p[3],`<p class="cap">${han(bi(esc(p[3]),esc(p[4])))}</p><p class="src">${han(bi(esc(p[5]),esc(p[6]||p[5])))}</p>`,'');
// an English sentence names its places in Latin letters, as the map does: Mayor of Kaesong. Only after of, from, at, in, to, the, and; within a clan's name (경주 정씨), before hanja (a son named 원주 元柱) and for 平陽, which is not 平壤, the Hangul stays
function latinPlaces(b,L){for(const x of b.content.querySelectorAll('.en button.pl')){const n=L.places[x.dataset.p]?.n;if(!n||x.textContent!==n[1].split(',')[0].split(' ').pop())continue;const e=x.closest('.en'),r=document.createRange(),s=document.createRange();r.setStartAfter(x);r.setEndAfter(e.lastChild);s.setStart(e,0);s.setEndBefore(x);if(/\b(of|from|at|in|to|the|and)\s$/i.test(s.toString())&&!/^\s?([가-힣㐀-鿿]|\(平陽)/.test(r.toString()))x.textContent=n[0].split(',')[0]}}
// names in running text open their person: only near relatives and the people of the same story, so that a namesake is never linked
function names(n,more,root){const near=new Set(more),add=x=>{for(const l of Object.values(K.rel[x]||{}))if(Array.isArray(l))l.forEach(y=>near.add(y))};add(n);[...near].forEach(add);near.delete(n);
const M=new Map;for(const x of near){const h=P[x].h;if(/^[가-힣]{2,}$/.test(h)&&!h.endsWith('씨'))M.set(h,M.has(h)&&M.get(h)!==x?-1:x)}M.delete(P[n].h);const N=[...M].filter(e=>e[1]>=0).sort((a,b)=>b[0].length-a[0].length),re=N.length&&new RegExp('(?<![가-힣])('+N.map(e=>e[0].length>2?e[0]:e[0]+'(?=[은는이가을를의과와도에,.’\\s(]|$)').join('|')+')','g');
const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),T=[];while(w.nextNode())T.push(w.currentNode);
for(const t of T){const v=t.data.replace(/(\d)[~∼](?=\d)/g,'$1–');if(v!==t.data)t.data=v;if(!re||t.parentElement.closest('a,h1,h2,h3,.box')||!re.test(v))continue;re.lastIndex=0;const f=document.createElement('template');f.innerHTML=esc(v).replace(re,m=>{const p=P[M.get(m)];return`<a class="n ${p.s==='p'?'park':'yi'}" href="${link(p.i)}">${m}</a>`});t.replaceWith(f.content)}}
const head=(h,j,d,who)=>`<header><h1><b>${h}</b>${j?` <span class="hj" lang="ko-Hant">${esc(j)}</span>`:''}${d?` <span class="yrs">${d}</span>`:''}</h1><p class="who">${who}</p></header>`;
const foot=(a,b,t)=>`<nav class="gen" aria-label="세대">${a?`<a class="prev" href="${a[1]}"><small>← ${bi('이전 세대','Previous generation')}</small><b>${a[0]}</b></a>`:'<span></span>'}<a class="tree" href="index.html${t?'#view=all&t='+encodeURIComponent(t):''}">${bi('가계도에서 보기','See in the tree')}</a>${b?`<a class="next" href="${b[1]}"><small>${bi('다음 세대','Next generation')} →</small><b>${b[0]}</b></a>`:'<span></span>'}</nav>`;
const step=n=>[esc(P[n].h),link(P[n].i)];
// the end of the tree has no card: his name, his parents and their parents
function last(){const [f,m]=['p','y'].map(s=>P.findIndex((p,n)=>p.s===s&&main(n))),of=n=>['f','m'].flatMap(k=>K.rel[n]?.[k]||[]).map(x=>`<li>${full(x)}</li>`).join('');
return{t:K.end.h,age:'modern',n:-1,html:head(esc(K.end.h),'',both(K.end.d),bi(...(([a,b])=>[`${a}${/[가-힣]$/.test(a)&&(a.charCodeAt(a.length-1)-0xac00)%28?'과':'와'} ${b}의 자녀`,`Child of ${a} and ${b}`])([f,m].map(n=>esc(P[n].h)))))+sec('kin','가족','Family',`<dl class="kin">${pair_('아버지','Father',full(f))}${pair_('어머니','Mother',full(m))}${pair_('조부모','Father’s parents',`<ul>${of(f)}</ul>`)}${pair_('외조부모','Mother’s parents',`<ul>${of(m)}</ul>`)}</dl>`)+foot(step(f),null,'')}}
async function card(i){await base();if(i===K.end.h)return last();let n=I.get(i);
// a plain name that belongs to one person only opens that person; the address then shows the full id
if(n===undefined){const l=P.flatMap((p,k)=>p.h===i?[k]:[]);if(l.length!==1)return null;n=l[0];i=P[n].i;history.replaceState(history.state,'','#p='+encodeURIComponent(i))}
const p=P[n],[c,F,S,L,all]=await Promise.all([shard(i),get('facts.json'),get('stories.json'),get('places.json'),get('life.json'),get('strips.json').then(x=>CUT=x)]),d=all[i]||{},cut=all['*'],bad=new RegExp(cut.src);
const y1=k=>+(plain(S[k].y[0]).match(/\d{3,4}/)||[9999])[0],st=[...(c.st||[])].sort((a,b)=>y1(a)-y1(b)).map(k=>[k,S[k]]),now=t=>t?.length?`<div class="now2">${paras(t)}</div>`:'',dated=(d.e||[]).map(e=>`<article class="entry" data-y="${(e[0].match(/\d{3,4}/)||[''])[0]}"><b class="yr">${two([esc(e[1]),esc(e[0])])}</b><div>${e[2].map(x=>`<p>${x[4]?`<b class="day">${two([esc(x[4][1]),esc(x[4][0])])}</b> `:''}${two(x)}</p>${x[3]||''}${cite(x[2])}`).join('')}</div></article>`).join('');
const rest=(d.u||[]).map(u=>`<div class="lab"><h3>${two(u)}</h3>${said(u[2])}</div>`).join('')+(d.z?.some(x=>x[1])?`<div class="bits">${d.z.filter(x=>x[1]).map(x=>`<p>${two(x)}</p>${cite(x[2])}`).join('')}</div>`:'')+((d.f||c.f).length&&!d.only?`<div class="bits">${said(d.f||c.f)}</div>`:'');
const memory=d.bio&&d.z?.length?d.z.map(x=>`<div class="bits"><p>${two(x)}</p>${cite(x[2])}</div>`).join(''):'';
const tale=st.map(([k,t])=>{const im=t.img&&!c.sc.some(s=>s.s===t.img)?(z=>`<figure class="ill" style="--w:380px"><a class="doc sheet" href="documents.html#d=${t.img}"><img src="img/${t.img}.webp" alt="${esc(plain(t.cap[1]))}" loading="lazy" decoding="async"></a><figcaption>${two(t.cap)}</figcaption></figure>`)():'';
const go=`<h3><a href="stories.html#s=${k}">${two(t.t)}</a>${tag(k)}</h3>`;if(d.tell?.includes(k))return`<div class="tale"><p class="when">${two(t.y)}</p><div>${im}${go}</div></div>`;
return`<div class="tale"><p class="when">${two(t.y)}</p><div>${go}${im}${paras(t.x)}${cut.now.includes(k)?'':now(t.now)}${t.who.length>1?`<p class="with">${bi('함께 나오는 사람','Also in this story')}: ${t.who.filter(w=>w!==i&&I.has(w)).map(w=>name(I.get(w))).join(', ')}</p>`:''}</div></div>`}).join('')
+(c.al?`<p class="with">${st.length?bi('다른 이야기에도 나온다','Also appears in'):bi('이야기에 나온다','Appears in')}: ${c.al.map(k=>`<a href="stories.html#s=${k}">${two(S[k].t)}</a>${tag(k)}`).join(', ')}</p>`:'');
const figs=[...c.sc.filter(s=>s.s!==twin(d)&&!c.sc.some(o=>o.s===cut.same[s.s])).map(s=>doc(s,all)),...unsaid((F.pics[i]||[]).filter(k=>!d.face||!d.face[0].includes(F.P[k][0]+'.')).map(k=>F.P[k])).map(plate)],first=figs.findIndex(f=>f.id===d.main),main_=first>=0?first:figs.findIndex(f=>F.P.some(q=>q[0]===f.id));
const keys=(d.pl||[]).filter(k=>L.places[k]||k==='gadang');
const srcs=[...(d.bio?[d.bio.src]:[]),...(c.src||[]),...(d.e||[]).flatMap(e=>e[2].flatMap(x=>x[2]||[])),...(d.z||[]).flatMap(x=>x[2]),...st.flatMap(o=>(o[1].src||[]))].filter((s,k,l)=>(s[1]||s[2])&&!bad.test(s[1])&&l.findIndex(o=>o[1]===s[1])===k).map(s=>`<li>${/</.test(s[0]+s[1])?two(s):src(s)}</li>`).join('');
const bio=d.bio,who=[bio?two(bio.line,esc):c.ti,kin(n,c,cut.stop)].filter(Boolean).join(' · ')+(K.u.has(n)||K.trad.has(n)?maybe():''),r=rels(n,all),nx=child(n,cut.stop),lead=bio?'':d.o?`<p>${two(d.o)}</p>`:paras(c.x);
// his own words, whole; a paragraph that is one sentence in quotation marks stands out
const self=bio&&`<div class="own">${bio.p.map(p=>/^“[^”]+”$/.test(plain(p[1]))?`<blockquote><p>${two(p)}</p></blockquote>`:`<p>${two(p)}</p>`).join('')}</div>`,books=bio?.books.length?`<ul class="books">${bio.books.map(b=>`<li>${b[0]===b[1]?`<span lang="en">${esc(b[0])}</span>`:two(b,esc)}</li>`).join('')}</ul>`:'';
// of whom little is known: no box, a short narrow page
const inbox=box(n,c,d,r),little=!inbox&&!d.e&&!d.u&&!lead&&!bio&&!st.length&&!figs.length;
const html=head(p.n?bi(esc(p.h),esc(p.n)):esc(p.h),p.j,p.d&&both(p.d),who)+(little?'':`<div class="aside">${inbox}${bio?sec('kin','가족','Family',family(n,d,r)):''}</div>`)+(lead?`<div class="lead">${lead}${now(d.now)}</div>`:'')+way(n,cut.stop)
+sec('life',...(bio||dated||lead||d.u?['생애','Life']:['기록','Record']),bio?self:dated+rest)+sec('books',...(bio?[esc(bio.head[1]),esc(bio.head[0])]:['','']),books)+(bio?'':sec('kin','가족','Family',family(n,d,r)))+sec('tales','이야기','Stories',memory+tale)+sec('docs','문서와 사진','Documents and pictures',figs.length?`<div class="figs">${figs.map((f,n)=>f.html(n)).join('')}</div>`:'')
+`<div class="a-end">${window.Place?.map&&keys.length?sec('map','관련된 곳','Places','<div class="themap"></div>'):''}${sec('src','출처','Sources',srcs&&`<ol>${srcs}</ol>`)}</div>`+foot(r.f?step(r.f[0]):d.fa?.[1]?step(I.get(d.fa[1])):null,nx>=0?step(nx):main(n)?[esc(K.end.h),link(K.end.h)]:null,i);
return{t:p.h,i,html,age:band(n),n,keys,L,little,figs,first:main_,with:st.flatMap(o=>o[1].who).filter(w=>I.has(w)).map(w=>I.get(w))}}
// No empty paper (Andrew, 24 Dec 2026). The text stands at the left, the box at the right. Every picture, the map and the sources may stand at the right (R), under the text at the left (L), in rows across the whole width (F), or in the last row beside the map and the sources (E); a few hundred ways are reckoned, and the one that leaves the least paper empty is taken. A picture is never larger than 1.3 times its pixels.
const G=42,PAD=30,BAD=6e4,low=f=>(small.matches?.75:1)*(f.r<.05?.55:f.w<150?.84:f.w<340?.58:Math.min(.58,250/f.w)),ks=f=>f.type?[1]:[...(f.r>=.42||!CUT[f.id]?[1]:[]),...Object.keys(CUT[f.id]?.n||{}).map(Number)];
// the plain way, if nothing else can be reckoned: one under the other, the picture over its words
function simple(c){$('.probe',art)?.replaceWith();$$('.a-docs,.a-end',art).forEach(x=>x.hidden=false);(c.figs||[]).forEach((f,n)=>{const e=$(`figure[data-n="${n}"]`,art);if(!e||e.querySelector('.pc>*'))return;e.className='f-on';e.style.setProperty('--tw',Math.round(Math.min(art.clientWidth*.9,1.3*f.w,600*f.r))+'px');e.firstElementChild.innerHTML=shot(f,1)})}
function lay(c,slim){art.classList.toggle('slim',!!slim);const a=$('.aside',art),F=c.figs||[],docs=$('.a-docs',art),end=$('.a-end',art);if(!end)return;const el=F.map((f,n)=>$(`figure[data-n="${n}"]`,art)),cs=getComputedStyle(art),W=art.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),map=$('.a-map',art),src=$('.a-src',art);
const put=(n,o)=>{const e=el[n];e.className=o.form;e.style.setProperty('--tw',Math.round(o.tw)+'px');e.firstElementChild.innerHTML=shot(F[n],o.k,Math.floor(o.pw))};
// the paper a text covers, in px²: measured once at a middling width
const probe=document.createElement('div');probe.className='figs probe';art.append(probe);const tall=(e,w)=>{probe.style.width=w+'px';probe.replaceChildren(e.cloneNode(true));return probe.firstChild.offsetHeight},mw=Math.min(W,620);
const T=el.map(e=>tall(e.lastElementChild,mw)*mw),Y=F.map((f,n)=>{if(!f.type)return 0;el[n].firstElementChild.innerHTML=shot(f);return tall(el[n].firstElementChild,mw)*mw}),under=(n,w)=>Math.ceil(T[n]/w/30)*30+12;
// the picture above, the words under it, w wide at most and hm high at most
const on=(n,w,hm=600)=>{const f=F[n];if(f.type)return{form:'f-on',k:1,pw:w,tw:w,h:Y[n]/w,H:Y[n]/w+under(n,w),v:0};let b;for(const k of ks(f)){const pw=Math.min((w-(k-1)*GAP)/k,1.3*f.w,hm*k*f.r),tw=k*pw+(k-1)*GAP,h=pw/f.r/k;if(k>1&&pw/f.w<low(f)*.98)continue;const v=(w-tw>90?w-tw:0)*h+(k>1?h<150?9e3:0:0);if(!b||v<b.v)b={form:'f-on',k,pw,tw,h,H:h+under(n,w),v}}return b||hm<900&&CUT[f.id]&&on(n,w,hm*1.5)||{form:'f-on',k:1,pw:Math.min(w,1.3*f.w),tw:Math.min(w,1.3*f.w),h:w/f.r,H:w/f.r+under(n,w),v:0}};
if(small.matches){F.forEach((f,n)=>put(n,on(n,W,520)));probe.remove();return}
// the picture at the left, the words at its right and, if they are longer, on under it
const plain=(n,w)=>{const o=on(n,w);return{...o,e:o.v}},by=(n,w)=>{const f=F[n],A=T[n];let b;const take=(k,pw,tw,h)=>{const x=w-G-tw,th=A/x,e=th<h?(h-th)*x:0,H=th<h?h:(A+(tw+G)*h)/w,v=e+(h-th>380&&x>120?BAD:0)+(h>2*th&&h-th>=120?2e4:0)+Math.max(0,h-600)*tw*.6-.12*tw*h;if(!b||v<b.v)b={form:'f-by',k,pw,tw,h,H,v,e}};
if(f.type){for(let tw=280;tw<w*.62;tw+=20){const h=Y[n]/tw,x=w-G-tw,th=A/x,e=Math.abs(h-th)*(th<h?x:0);if(!b||e+Math.max(0,h-900)*200<b.v)b={form:'f-by',k:1,pw:tw,tw,h,H:Math.max(h,th),v:e+Math.max(0,h-900)*200,e}}return b||plain(n,w)}
for(const k of ks(f))for(let s=low(f);s<=1.3;s+=.02){const pw=s*f.w,tw=k*pw+(k-1)*GAP;if(tw>w-G-240)break;take(k,pw,tw,pw/f.r/k)}return b||plain(n,w)};
// several side by side, all of one height, across the whole width
const row=(N,w)=>{if(N.some(n=>F[n].type))return null;let b;const go=(i,K)=>{if(i<N.length){for(const k of ks(F[N[i]]))go(i+1,[...K,k]);return}
let h=(w-G*(N.length-1)-K.reduce((s,k)=>s+(k-1)*GAP,0))/N.reduce((s,n,j)=>s+K[j]**2*F[n].r,0);h=Math.min(h,560,...N.map((n,j)=>1.3*F[n].h/K[j]));if(N.some((n,j)=>h*K[j]/F[n].h<low(F[n])*.95))return;const tw=N.map((n,j)=>K[j]**2*F[n].r*h+(K[j]-1)*GAP);if(tw.some(x=>x<170))return;const u=N.map((n,j)=>under(n,tw[j])),U=Math.max(...u),used=tw.reduce((s,x)=>s+x,G*(N.length-1)),e=(w-used)*(h+U)+u.reduce((s,x,j)=>s+Math.max(0,U-x-60)*tw[j],0),v=e+(w-used>120&&h+U>390?BAD:0)+Math.max(0,U-260)*w;if(!b||v<b.v)b={row:N.map((n,j)=>({n,form:'f-on',k:K[j],pw:h*K[j]*F[n].r,tw:tw[j]})),H:h+U,v,e}};go(0,[]);return b};
const memo={},flow=(N,w)=>{if(!N.length)return{H:0,e:0,v:0,rows:[]};const key=N+'|'+w;if(memo[key])return memo[key];let b;for(let l=1;l<=Math.min(4,N.length);l++){const x=l===1?by(N[0],w):row(N.slice(0,l),w);if(!x)continue;const z=flow(N.slice(l),w),v=x.v+z.v+7e3;if(!b||v<b.v)b={v,e:x.e+z.e,H:x.H+PAD+z.H,rows:[x.row||[{n:N[0],...x}],...z.rows]}}return memo[key]=b};
// the last row: pictures, the map, the sources
const hm=map?tall(map,437)+PAD:0,As=src?tall(src,mw)*mw:0,MW=437,last=(N,m,s,w)=>{if(!N.length&&!m&&!s)return{H:0,e:0,v:0,figs:[]};let b;for(const hh of N.length?[260,320,380,440,500,560]:[0]){const X=N.map(n=>({n,...on(n,F[n].type?400:Math.min(620,w*.5),hh)})),used=X.reduce((q,x)=>q+x.tw+G,0)+(m?MW+G:0),rest=w-used+(s?0:G);if(s?rest<300:rest<0)continue;const hs=s?As/rest:0,P=[...X.map(x=>[x.h+under(x.n,x.tw),x.tw]),...(m?[[hm,MW]]:[]),...(s?[[hs,rest]]:[[0,rest]])],H=Math.max(...P.map(p=>p[0])),e=P.reduce((q,[h,x])=>q+(x>90?(H-h)*x+(x>=120&&H-h>390?BAD:0):0),0);if(!b||e<b.e)b={H:H+PAD,e,v:e,figs:X}}return b};
// what stands fast: the text at the left, the box and the family at the right
const WR=a?parseFloat(getComputedStyle(a).width)||437:1,WL=a?W-WR-parseFloat(getComputedStyle(a).marginLeft):W,hold=(x,on)=>x&&(x.hidden=on);[docs,end].forEach(x=>hold(x,true));if(a)a.style.minHeight='200rem';const top=(a||end).getBoundingClientRect().top,text=[...art.children].filter(x=>x!==a&&x!==docs&&x!==end&&x!==probe&&!x.matches('header,nav.gen')),L0=Math.max(0,...text.map(x=>x.getBoundingClientRect().bottom-top));if(a)a.style.minHeight='';const R0=a&&a.childNodes.length?a.offsetHeight:0;[docs,end].forEach(x=>hold(x,false));
const n=F.length,where=k=>slim?'RSTLE':n>6?k===n-1?'RFE':'RF':n>4?'RFE':n>3?'RLFE':'RSTLFE',SIZE={R:600,S:430,T:310};let best;
const judge=(at,m,s,low_)=>{if(!a&&/[RST]/.test(at+m+s))return;const pick=q=>[...at].flatMap((x,k)=>x===q?[k]:[]),R=[...at].flatMap((x,k)=>SIZE[x]?[k]:[]),L=pick('L'),Z=pick('E');if(Z.length>2||low_&&!(Z.length||m==='E'||s==='E'))return;if(s==='F'&&!(Z.length||m==='E'))return;const r=R.map(k=>on(k,WR,SIZE[at[k]])),bare=slim&&!R.length&&m!=='R'&&s!=='R'?W:WL,l=flow(L,bare),f=flow(pick('F'),W),z=last(Z,m==='E',s==='E',low_?bare:W);if(!z||!l||!f)return;
const Rh=R0+r.reduce((q,x)=>q+x.H+PAD,0)+(m==='R'?hm:0)+(s==='R'?As/WR+PAD:0),Lh=L0+(L.length?l.H+50:0)+(low_?z.H:0),D=Rh-Lh,side=Rh?D>0?D*WL:-D*WR*(L.length||low_?1:.3):slim?Lh*8:Lh*WR*(L.length||low_?1:.6);
const v=side+(D>390||Rh&&-D>390&&(L.length||low_)?BAD:0)+Math.max(0,D-90)*WL*.5+l.v+f.v+z.v+r.reduce((q,x)=>q+x.v,0)+(c.first>=0&&!SIZE[at[c.first]]&&!slim?15e3:0)+(m==='E'?4e3:0)+(s==='R'?2e4:s==='F'?5e3:0)+(low_?4e3:0)+Z.length*6e3;if(!best||v<best.v)best={v,R,r,l,f,z,m,s,low:low_}};
const every=(at)=>{if(at.length<n){for(const q of where(at.length))every(at+q);return}for(const m of map?'RE':'-')for(const s of src?'REF':'-')for(const q of [0,1])judge(at,m,s,q)};every('');probe.remove();if(!best){if(slim===-1)return;return simple(c)}
// a short article without a box stands on a narrower page if that leaves less empty
if(!slim&&n<4&&L0<(R0?620:900)){const v=lay(c,-1);if(v!==undefined&&v<best.v)return lay(c,1);art.classList.remove('slim')}if(slim===-1)return best.v;
const line=X=>{if(X.length===1&&X[0].form==='f-by'){put(X[0].n,X[0]);return el[X[0].n]}const d=document.createElement('div');d.className='f-row';X.forEach(x=>{put(x.n,x);d.append(el[x.n])});return d},bed=$('.figs',art);
if(a){best.R.forEach((k,j)=>{put(k,best.r[j]);a.append(el[k])});if(best.m==='R')a.append(map);if(best.s==='R')a.append(src);a.hidden=!a.childNodes.length}
if(docs){bed.replaceChildren(...best.l.rows.map(line));docs.hidden=!best.l.rows.length;docs.classList.add('beside');if(best.f.rows.length){const w=docs.cloneNode(false);w.hidden=false;w.className='a-docs';const g=document.createElement('div');g.className='figs';g.append(...best.f.rows.map(line));if(docs.hidden)w.append($('h2',docs).cloneNode(true));w.append(g);docs.after(w)}}
end.classList.toggle('beside',!!best.low);if(best.low&&docs)docs.after(end);end.prepend(...best.z.figs.map(x=>{put(x.n,x);return el[x.n]}));if(best.s==='F'){const e=document.createElement('div');e.className='a-end';e.append(src);(best.low&&best.f.rows.length?art.querySelector('.a-docs:not(.beside)')||end:end).after(e)}end.hidden=![...end.children].length;
if(best.low&&best.f.rows.length)docs.after(end)}
// on the phone everything stands in one column: opening, box, life, books, family, stories, documents, map, sources
function phone(b){const a=$('.aside',b);if(!a)return;const k=$('.a-kin',a),x=$('.a-books',b)||$('.a-life',b);if(k&&x)x.after(k);($('.way',b)||$('.lead',b))?.after(a)}
let turn=0,cur=null;async function show(i,y){const t=++turn;let c;try{c=await card(i)}catch(e){console.error(e);c={t:'',html:`<p class="wait">${bi('자료를 불러오지 못했다. 인터넷 연결을 확인하고 이 쪽을 다시 열어 주십시오.','The data could not be loaded. Check the connection and open this page again.')}</p>`}}
if(t!==turn)return;c||={t:'인물',html:`<header><h1><b>${bi('찾는 사람이 없다','Nobody here by this address')}</b></h1><p class="who"><a href="people.html">${bi('인물 목록에서 찾기','Look in the list of people')}</a></p></header>`};
document.title=c.t?c.t+' · 순천 박씨와 한산 이씨':document.title;R.dataset.age=c.age||'modern';const b=document.createElement('template');b.innerHTML=c.html;if(c.L)latinPlaces(b,c.L);if(!window.Place)b.content.querySelectorAll('button.pl').forEach(x=>x.replaceWith(...x.childNodes));
if(small.matches)phone(b.content);art.replaceChildren(b.content);art.normalize();art.classList.toggle('little',!!c.little);cur=c.i||i;if(c.n>=0)names(c.n,c.with,art);const m=$('.themap',art);if(m)await Promise.race([window.Place.map(m,c.keys),new Promise(r=>setTimeout(r,1500))]);if(t!==turn)return;if(document.fonts)await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,600))]);if(t!==turn)return;try{lay(c)}catch(e){console.error(e);simple(c)}window.Place?.mark?.(art);
scrollTo(0,y||0);document.dispatchEvent(new CustomEvent('person',{detail:{id:i,n:c.n}}))}
small.addEventListener('change',()=>cur&&show(cur,scrollY));let wide=innerWidth,later=0;addEventListener('resize',()=>{clearTimeout(later);later=setTimeout(()=>{if(cur&&!small.matches&&Math.abs(innerWidth-wide)>30)show(cur,scrollY);wide=innerWidth},300)});
// the address holds the person; going back returns to where the reader stood on that article. #d= is the viewer, which lies over the article
const over=()=>/^#d=/.test(location.hash);history.scrollRestoration='manual';addEventListener('scrollend',()=>{if(!over())history.replaceState({...history.state,y:Math.round(scrollY)},'')});
let fresh=0;art.addEventListener('click',e=>{if(e.target.closest('a[href*="#p="]'))fresh=1});
const route=()=>{if(over())return;const m=location.hash.match(/^#p=(.+)/);let i='';try{i=decodeURIComponent(m?.[1]||'')}catch(e){i=m[1]}if(i&&i===cur&&!fresh)return;show(i,fresh?0:history.state?.y);fresh=0};addEventListener('hashchange',route);route()}

// ages.html#at=<id>: the place in the ages where this person is named, in the age of the tree if there is one
async function arrive(){const m=location.hash.match(/^#at=(.+)/);if(!m||!$('main .age'))return;await base();const i=decodeURIComponent(m[1]),a=band(I.get(i)),l=$$('main a[href*="#p="]').filter(x=>decodeURIComponent(x.hash.slice(3))===i),x=l.find(x=>x.getClientRects().length&&x.closest('.age')?.id===a)||l.find(x=>x.getClientRects().length)||l[0];if(!x)return;x.focus({preventScroll:true});x.scrollIntoView({block:'center',behavior:'instant'})}
addEventListener('hashchange',arrive);arrive();
document.addEventListener('pointerover',e=>{const a=e.target.closest?.('a[href*="person.html#p="]');if(a&&e.pointerType==='mouse'){base();shard(decodeURIComponent(a.hash.slice(3))).catch(()=>{})}},{passive:true})})();

/* Every place name shows where it is. Place.mark(element) marks the names in a text, Place.map(element, keys) draws a person's places.
   Data: data/placetip.json (mapblock.tipdata). A mark is <span class="place" data-place="KEY">; today's <button class="pl" data-p="KEY"> becomes the same thing. */
(()=>{const R=document.documentElement,NS='http://www.w3.org/2000/svg',esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),
bi=(ko,en)=>ko===en?esc(ko):`<span class="ko" lang="ko">${esc(ko)}</span><span class="en" lang="en">${esc(en)}</span>`,batchim=w=>(w.charCodeAt(w.length-1)-0xAC00)%28;
let D,RX,BY;
const ready=fetch('data/placetip.json').then(r=>{if(!r.ok)throw Error('places');return r.json()}).then(d=>{BY=new Map();
for(const w of d.words){for(const x of['only','not','only_en','not_en'])if(w[x])w[x]=new RegExp(w[x]);w.e=w.en.split('|');for(const n of[w.ko,...w.e])BY.set(n,[...(BY.get(n)||[]),w])}
RX=new RegExp([...BY.keys()].sort((a,b)=>b.length-a.length).map(n=>n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
const s=document.createElementNS(NS,'svg');s.setAttribute('width',0);s.setAttribute('height',0);s.style.position='absolute';s.setAttribute('aria-hidden','true');
s.innerHTML=`<defs>${Object.entries(d.maps).map(([k,m])=>`<path id="place-${k}" d="${m[1]}"/><path id="place-${k}-o" d="${m[2]}"/>`).join('')}</defs>`;document.body.append(s);return D=d});
ready.catch(()=>{});
// ---- which words are places
const ADM='(?:대?도호부사|도호부|부사|부윤|목사|군수|현감|현령|판관|감무|존무사|유수|좌윤|우윤|판윤|윤|통판|찰방|도지사|면장|시장|역장|서기|지방법원|향교|촌|시|역|읍|현|부(?!원군|인)|목|공원(?:묘지)?|보(?=에|는|와)|군(?=\\s*[가-힣]{1,4}[읍면리]|수|에|에서|의\\s|\\s?[\u3400-\u9fff]{1,3}郡))';
const part=w=>{const b=batchim(w);return'(?:에서는|에서도|에서|에게|에는|에도|에|의|도|만|까지|부터|처럼|보다|사람|인(?![가-힣])|이라|이다|이며|이고|이었|였|라는|'+(b?'은|을|과|이':'는|를|와|가')+(b&&b!==8?'|으로':'|로')+')'};
const tails={},tail=w=>tails[w]||=new RegExp(`^(?:${ADM}(?:${part('가')}|${part('각')}|(?![가-힣]))|${part(w)}|(?![가-힣]))`);
const TITLE=/(?:Duke|Lord|Prince|Princess|Marquis|Marquess|Count|Countess|Earl|Baron|Lady|Consort|Internal Prince|Great Lord)(?:,)? of (?:the )?$|(?:Prince|Princess) $/,CLAN=/^\s?([가-힣])씨(?!성화보|세보|족보|인재공|문열공|청강공|판관공|대동)/;
const GRAVE=/(?:묘는|묘소는|묘|지금의|[충전경][남북]|강원|경기|[가-힣]도)\s?$/;
// a name that is not a place here: part of a longer word, a title (한산부원군, Lord of Namyang), a book title
function refused(n,before,after){const b=before.slice(-28),a=after.slice(0,28);
if(/[가-힣]\)?$/.test(n)){const c=a.replace(/^\(?[\u3400-\u9fff]{2,3}(?![\u3400-\u9fff]*[君公伯])\)?/,'');
return /[가-힣]$/.test(b)||before.lastIndexOf('『')>before.lastIndexOf('』')||before.lastIndexOf('《')>before.lastIndexOf('》')||!CLAN.test(c)&&(/^[가-힣]씨/.test(c)||!tail(n.replace(/[^가-힣]+$/,'')).test(c)&&!(/^군(?![가-힣]|\s묘)/.test(c)&&GRAVE.test(b)))}
return /[A-Za-z’'-]$/.test(b)||/^[A-Za-z]/.test(a)||/^-(?!si\b|gun\b|eup\b|mok\b|bu\b|hyeon\b)/.test(a)||TITLE.test(b)||/^ (?:National|Girls)/.test(a)}
function which(n,before,after){const b=before.slice(-28),a=after.slice(0,28),ctx=b+'|'+a,ko=/[가-힣]/.test(n);if(refused(n,before,after))return;const l=BY.get(n);
const own=w=>w.hj&&a.replace(/^\s?\(?/,'').startsWith(w.hj);  // its own hanja stands behind it: then it is this place and no other
return l.find(own)||l.find(w=>ko?w.ko===n&&!(w.only&&!w.only.test(ctx))&&!(w.not&&w.not.test(ctx)):w.e.includes(n)&&!(w.only_en&&!w.only_en.test(ctx))&&!(w.not_en&&w.not_en.test(ctx)))}
const SKIP='a,button,h1,h2,h3,h4,cite,svg,script,style,template,textarea,input,select,nav,.src,.a-src,.place,.place-map,.placetip,.n,[lang=ko-Hant],[data-noplace]';
const make=(key,word)=>{const s=document.createElement('span');s.className='place';s.tabIndex=0;s.setAttribute('role','button');s.dataset.place=key;if(word)s.dataset.w=D.words.indexOf(word);return s};
// the text beside a node, inside the same block: a rule may need the word that stands in the next span
const beside=(t,dir)=>{let s='',n=t;while(s.length<24){let m=n[dir<0?'previousSibling':'nextSibling'];if(!m){n=n.parentNode;if(!n||/^(P|LI|DIV|DD|DT|TD|FIGCAPTION|SECTION|ARTICLE|BLOCKQUOTE|MAIN|BODY)$/.test(n.nodeName))break;if(/^(ko|en)$/.test(n.className))break;continue}
n=m;if(m.nodeType===1&&/^(P|LI|DIV|BR|SECTION|UL|OL|FIGURE)$/.test(m.nodeName))break;const x=m.nodeType===3?m.data:m.nodeType===1?m.textContent:'';s=dir<0?x+s:s+x}return s};
function mark(el){if(!el)return Promise.resolve(0);if(!D)return ready.then(()=>mark(el)).catch(()=>0);let count=0;
for(const o of el.querySelectorAll('button.pl[data-p],a[href*="places.html#"]')){const k=o.dataset.p||decodeURIComponent(o.hash.split('/')[1]||'');if(!D.places[k]||refused(o.textContent.trim(),beside(o,-1),beside(o,1))){o.replaceWith(...o.childNodes);continue}const s=make(k);s.append(...o.childNodes);o.replaceWith(s);count++}
if(el.closest(SKIP))return Promise.resolve(count);
const W=document.createTreeWalker(el,5,n=>n.nodeType===3?(n.data.length>1?1:2):n.matches(SKIP)?2:3),T=[];while(W.nextNode())T.push(W.currentNode);
for(const t of T){const s=t.data;RX.lastIndex=0;let m,at=0,f;while(m=RX.exec(s)){const n=m[0],z=m.index+n.length;let b=s.slice(0,m.index),a=s.slice(z);if(b.length<24)b=beside(t,-1)+b;if(a.length<24)a+=beside(t,1);
const w=which(n,b,a);if(!w){RX.lastIndex=m.index+1;continue}f||=document.createDocumentFragment();f.append(s.slice(at,m.index));const e=make(w.k,w);e.textContent=n;f.append(e);at=z;count++}
if(f){f.append(s.slice(at));t.replaceWith(f)}}
return Promise.resolve(count)}
// ---- drawing: the names never touch each other or the frame; what stands too close moves out on a thin line
const pen=document.createElement('canvas').getContext('2d');
function layout(P,fs,[X0,Y0,X1,Y1]){const dots=P.map(p=>[p.x-p.r,p.y-p.r,p.x+p.r,p.y+p.r]),names=[],over=(a,b,m=0)=>a[0]<b[2]+m&&b[0]-m<a[2]&&a[1]<b[3]+m&&b[1]-m<a[3];
pen.font=`100px ${getComputedStyle(R).getPropertyValue('--show')||'serif'}`;const out=P.map(p=>({p,b:null,w:Math.max(...p.l.map(t=>pen.measureText(t).width))*fs/100+fs*.12})),h=fs*1.15;
const free=(b,i,gap)=>b[0]>=X0&&b[2]<=X1&&b[1]>=Y0&&b[3]<=Y1&&!names.some(n=>over(b,n))&&!dots.some((d,j)=>over(b,d,j===i?0:gap)),set=(o,b,k,lead='')=>{names.push(b);Object.assign(o,{b,k,lead,tx:[b[0],(b[0]+b[2])/2,b[2]][k],ty:b[1]+h*.76})};
// first every name that fits right beside its own dot, then the others further out: clear of the other dots, on a thin line that crosses no name
out.forEach((o,i)=>{const{p,w}=o,{x,y}=p,g=p.r+fs*.14,d=g*.72;let c=[[x+g,y-h/2,0],[x-g-w,y-h/2,2],[x-w/2,y-g-h,1],[x-w/2,y+g,1],[x+d,y-d-h*.8,0],[x+d,y+d-h*.2,0],[x-d-w,y-d-h*.8,2],[x-d-w,y+d-h*.2,2]];if(p.isle)c=[c[2],c[3],c[1],c[0]];
for(const[bx,by,k]of c){const b=[bx,by,bx+w,by+h];if(free(b,i,0)){set(o,b,k);break}}});
out.forEach((o,i)=>{if(o.b)return;const{p,w}=o,{x,y}=p;for(let far=fs*.9;far<fs*11;far+=fs*.35)for(let n=0;n<24;n++){const t=(n%2?-1:1)*Math.ceil(n/2)*Math.PI/12,c=Math.cos(t),s=Math.sin(t),lx=x+c*(p.r+far),ly=y+s*(p.r+far),k=c>.35?0:c<-.35?2:1,bx=lx-[0,w/2,w][k],by=ly-h/2+s*h/2,b=[bx,by,bx+w,by+h];
if(!free(b,i,fs*.45))continue;let ok=true;for(let q=.12;q<1&&ok;q+=.08){const u=x+(lx-x)*q,v=y+(ly-y)*q,z=[u,v,u,v];ok=!names.some(m=>over(z,m))}if(!ok)continue;
return set(o,b,k,`M${(x+c*p.r).toFixed(1)} ${(y+s*p.r).toFixed(1)}L${lx.toFixed(1)} ${ly.toFixed(1)}`)}});return out}
function draw(keys,width,px,m='korea',tall=1e4){const [box]=D.maps[m],scale=Math.min(width/(box[2]-box[0]),tall/(box[3]-box[1])),fs=px/scale,r=Math.max(1.5,4.2/scale),P=(m==='korea'?[['ulleungdo',2.2],['dokdo',1.7]]:[]).map(([k,r])=>({...D.places[k],k,r,isle:1,on:keys.includes(k)}));
for(const k of keys)if((D.places[k].m||'korea')===m&&!P.some(p=>p.k===k))P.push({...D.places[k],k,r});
const L=layout(P,fs,box),[x0,y0,x1,y1]=box;
return`<svg class="land" data-m="${m}" viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}" role="img" aria-label="${esc(keys.map(k=>D.places[k]?.l[0]).filter(Boolean).join(', '))}"><use href="#place-${m}-o" class="o"/>${[1,2,3,4,5,6].map(i=>`<use href="#place-${m}" class="w${i}"/>`).join('')}<use href="#place-${m}" class="k"/>${
P.map(p=>p.isle?(p.on?`<circle class="ring" cx="${p.x}" cy="${p.y}" r="${(p.r+2.4/scale).toFixed(2)}"/>`:''):`<circle class="life${p.a?' about':''}" cx="${p.x}" cy="${p.y}" r="${r.toFixed(2)}"/>`).join('')}<g style="font-size:${fs.toFixed(2)}px">${
L.map(({p,tx,ty,k,lead,b})=>!b||p.isle&&!p.on?'':(lead?`<path class="lead" d="${lead}"/>`:'')+['ko','en'].map((l,i)=>`<text class="${l}${p.isle&&!p.on?' isle':''}" lang="${l}" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${['start','middle','end'][k]}">${esc(p.l[i])}</text>`).join('')).join('')}</g></svg>`}
// ---- the larger map in an article
const keysOf=k=>[...new Set((Array.isArray(k)?k:[k]).map(x=>x?.p||x).filter(x=>D.places[x]))];
function map(el,keys){if(!el)return Promise.resolve();return ready.then(()=>{const K=keysOf(keys);if(!K.length)return;const f=document.createElement('figure');f.className='place-map';el.append(f);let w0=0;
const go=()=>{const w=f.clientWidth||480;if(Math.abs(w-w0)<2)return;w0=w;f.innerHTML=['korea','us'].filter(m=>K.some(k=>(D.places[k].m||'korea')===m)).map(m=>draw(K,w,16,m)).join('')};go();new ResizeObserver(go).observe(f);return f}).catch(()=>{})}
// ---- the small map beside a word
let tip,cur,held,timer;
function fill(e){const k=e.dataset.place,p=D.places[k],t=e.textContent.trim(),w=D.words[e.dataset.w]||D.words.find(x=>x.k===k&&(x.ko===t||x.e.includes(t)))||D.words.find(x=>x.k===k),clan=/^\s?[가-힣]씨/.test(beside(e,1));
const en=w.e.includes(t)?t:w.e[0],same=p.now[0]===w.ko;
return`<div class="pt-map"></div><div class="pt-words"><p class="pt-name"><b lang="ko">${esc(w.ko)}</b>${w.hj?` <span lang="ko-Hant">${w.hj}</span>`:''}<br><span lang="en">${esc(en)}</span></p>${same?'':`<p class="pt-now">${p.m?bi(...p.now):bi('지금의 '+p.now[0],'Now '+p.now[1])}${p.a?` <small>${bi('(자리는 대략)','(position approximate)')}</small>`:''}</p>`}${clan?`<p class="pt-clan">${bi('본관','Clan seat')}</p>`:''}${
p.who.length?`<ul>${p.who.map(([i,h,s,ko,en])=>`<li><a class="n ${s==='p'?'park':'yi'}" href="person.html#p=${encodeURIComponent(i)}">${esc(h)}</a>${ko?` <small>${bi(ko,en)}</small>`:''}</li>`).join('')}</ul>`:''}</div>`}
function put(){if(!cur)return;const r=[...cur.getClientRects()][0];if(!r||r.bottom<0||r.top>innerHeight)return close();const w=tip.offsetWidth,h=tip.offsetHeight,W=R.clientWidth,g=8;
let x=Math.min(Math.max(g,r.left+r.width/2-w/2),W-w-g),y;if(r.bottom+g+h<=innerHeight-g)y=r.bottom+g;else if(r.top-g-h>=g)y=r.top-g-h;else{y=Math.max(g,Math.min(r.bottom+g,innerHeight-h-g));if(r.right+g+w<=W-g)x=r.right+g;else if(r.left-g-w>=g)x=r.left-g-w}
tip.style.left=x+'px';tip.style.top=y+'px'}
function open(e,hold){clearTimeout(timer);if(!D||!D.places[e.dataset.place])return;if(cur===e){held||=hold;return}close();cur=e;held=hold;
if(!tip){tip=document.createElement('div');tip.className='placetip';tip.id='placetip';tip.setAttribute('role','dialog');tip.popover='manual'}
const host=e.closest('dialog')||document.body;if(tip.parentNode!==host)host.append(tip);
tip.dataset.age=e.closest('[data-age]')?.dataset.age||R.dataset.age||'modern';tip.setAttribute('aria-label',e.textContent);tip.innerHTML=fill(e);tip.showPopover();
const m=tip.firstChild,k=e.dataset.place;m.innerHTML=draw([k],m.clientWidth,14,D.places[k].m,innerHeight-40);
e.setAttribute('aria-expanded','true');e.setAttribute('aria-controls','placetip');put()}
function close(){clearTimeout(timer);if(!cur)return;cur.removeAttribute('aria-expanded');cur.removeAttribute('aria-controls');cur=null;held=false;if(tip.matches(':popover-open'))tip.hidePopover()}
const later=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(!held)close()},280)},at=e=>e.target.closest?.('[data-place]');
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const p=at(e);if(p){if(p!==cur){clearTimeout(timer);timer=setTimeout(()=>open(p),cur?200:110)}else clearTimeout(timer)}else if(cur&&tip.contains(e.target))clearTimeout(timer);else if(cur)later();else clearTimeout(timer)});
document.addEventListener('focusin',e=>{const p=at(e);if(p){if(p.matches(':focus-visible'))open(p)}else if(cur&&!tip.contains(e.target))close()});
document.addEventListener('click',e=>{const p=at(e);if(p){if(p.closest('a'))e.preventDefault();cur===p&&held?close():open(p,true)}else if(cur&&!tip.contains(e.target))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cur){const p=cur;e.stopPropagation();e.preventDefault();if(tip.contains(document.activeElement))p.focus();close();return}
const p=at(e);if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();open(p,true);tip.querySelector('a')?.focus()}},true);
addEventListener('scroll',()=>put(),{passive:true,capture:true});addEventListener('resize',()=>put());
window.Place={mark,map,ready,close};
const run=()=>document.querySelectorAll('main').forEach(mark);document.readyState==='loading'?addEventListener('DOMContentLoaded',run):run();
})();

// ---- the search: [data-find], / or Cmd-K. Hangul (also half-typed syllables and first letters alone), hanja, Latin in any usual spelling, titles, clans, years, generations, places
(()=>{const R=document.documentElement,$=(s,n=document)=>n.querySelector(s),T=window.family,{bi,esc,han,both}=T;
const L='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',V='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',C=['','ㄱ','ㄲ','ㄱㅅ','ㄴ','ㄴㅈ','ㄴㅎ','ㄷ','ㄹ','ㄹㄱ','ㄹㅁ','ㄹㅂ','ㄹㅅ','ㄹㅌ','ㄹㅍ','ㄹㅎ','ㅁ','ㅂ','ㅂㅅ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'],W={ㅘ:'ㅗㅏ',ㅙ:'ㅗㅐ',ㅚ:'ㅗㅣ',ㅝ:'ㅜㅓ',ㅞ:'ㅜㅔ',ㅟ:'ㅜㅣ',ㅢ:'ㅡㅣ'};
const cut=c=>{const n=c.charCodeAt(0)-0xac00;return n<0||n>11171?null:[n/588|0,(n%588)/28|0,n%28]},jamo=s=>[...s].map(c=>{const k=cut(c);return k?L[k[0]]+(W[V[k[1]]]||V[k[1]])+C[k[2]]:W[c]||({ㄳ:'ㄱㅅ',ㄵ:'ㄴㅈ',ㄶ:'ㄴㅎ',ㄺ:'ㄹㄱ',ㄻ:'ㄹㅁ',ㄼ:'ㄹㅂ',ㅄ:'ㅂㅅ'}[c]||c)}).join(''),heads=s=>[...s].map(c=>{const k=cut(c);return k?L[k[0]]:''}).join('');
const RL='g kk n d tt r m b pp s ss  j jj ch k t p h'.split(' '),RV='a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i'.split(' '),RC=' k k k n n n t l l l l l l l l m p p t t ng t t k t p t'.split(' '),latin=s=>[...s].map(c=>{const k=cut(c);return k?RL[k[0]]+RV[k[1]]+RC[k[2]]:''}).join('');
// one spelling for all spellings: Park, Pak, Bak; Yi, Lee, Rhee; Jeong, Chung, Jung; Gwon, Kwon
const fold=s=>s.toLowerCase().replace(/[^a-z]/g,'').replace(/ark/g,'ak').replace(/ch/g,'j').replace(/sh/g,'s').replace(/(?<=[aeiou])h(?=[^aeiou]|$)|(?<=r)h/g,'').replace(/ee|yi/g,'i').replace(/oe|oi/g,'E').replace(/ae|ai/g,'e').replace(/eo|eu|ou|oo|u/g,'o').replace(/w/g,'').replace(/y/g,'i').replace(/[kq]/g,'g').replace(/t/g,'d').replace(/p/g,'b').replace(/r/g,'l').replace(/(.)\1+/g,'$1');
const AGE={modern:['해방 뒤','After 1945'],colonial:['일제강점기','Under Japan'],late:['조선 후기','Later Joseon'],early:['조선 전기','Early Joseon'],goryeo:['고려','Goryeo'],silla:['신라','Silla']},flat=v=>(Array.isArray(v)?v.join(' '):v||'').toLowerCase(),bare=s=>s.replace(/<[^>]+>/g,'');
let X,load;
const ready=()=>load||=T.base().then(()=>{const {P,K,A}=T;const clan=new Map;for(const[c,l]of Object.entries(K.clan))for(const n of l)clan.set(n,c);
X=P.map((p,n)=>{const h=p.h.replace(/ /g,''),r=latin(h),f=[fold(r)];if(/^[이류임노양유]/.test(h))f.push(fold('l'+(h[0]==='유'?r:h[0]==='류'||h[0]==='노'?r.slice(1):r)));if(/^류/.test(h))f.push(fold(r.slice(1)));
return{n,h,jm:jamo(h),hd:heads(h),j:p.j||'',f,fs:[...h].slice(1).map((_,k)=>fold(latin(h.slice(k+1)))),o:(K.aka[n]||[]).map(([h,j])=>({h,j,jm:jamo(h),f:fold(latin(h))})),t:p.t!=null?A.ti[p.t]:null,r:A.rel[p.r]||['',''],x:flat(A.rel[p.r])+' '+flat(p.t!=null?A.ti[p.t]:'')+' '+flat(p.n)+' '+(clan.get(n)||''),d:flat(p.d),c:clan.get(n)?.replace(' ','')||'',w:(K.word[n]?0:4)+(p.f?.includes('s')?9:0)+(p.f?.includes('b')?6:0)+(p.f?.includes('c')?3:0)+(clan.has(n)?8:0)}});
}).catch(e=>{load=null;throw e});
function person(x,q){// how well one person answers one word: by the name in the tree, or by another name (자, 호, first name, the spelling of another book)
const a=self(x,q);let b=0,hit=null;if(a<80&&!q.year&&!q.gen&&!q.head)for(const o of x.o){const two=q.s.length>1,v=q.han?(o.j===q.s?95:two&&o.j.includes(q.s)?60:0):q.kor?(o.h===q.s?95:two&&o.h.startsWith(q.s)?70:two&&o.jm.startsWith(q.jm)?60:0):q.f.length>2&&o.f.startsWith(q.f)?(o.f===q.f?80:55):0;if(v>b){b=v;hit=o}}if(b>a){x.hit=hit;return b}return a}
function self(x,q){
if(q.year)return x.d.includes(q.s)?60:0;if(q.gen)return T.P[x.n].g===q.gen?50+(x.c?20:0):0;
if(q.han)return x.j===q.s?100:x.j.startsWith(q.s)?80:x.j.includes(q.s)?60:0;
if(q.head){const k=x.hd.indexOf(q.s);return x.hd===q.s?70:k===0?55:k>0&&q.s.length>1?35:0}
if(q.kor){if(q.kin&&(x.r[0]===q.kin||x.r[0]==='외'+q.kin))return x.r[0]===q.kin?200:190;if(x.h===q.s)return 100;if(x.h.startsWith(q.s))return 85;if(x.c===q.s)return 75;if(x.jm.startsWith(q.jm))return 80;const k=x.h.indexOf(q.s);if(k>0)return q.s.length>1?65:45;if(x.x.replace(/ /g,'').includes(q.s))return 40;return q.jm.length>3&&x.jm.includes(q.jm)?30:0}
let b=0;for(const f of x.f){if(f===q.f)b=Math.max(b,90);else if(q.f.length>1&&f.startsWith(q.f))b=Math.max(b,72);}if(q.f.length>2&&x.fs.some(f=>f.startsWith(q.f)))b=Math.max(b,55);return Math.max(b,q.s.length>2&&inn(x.x,q)?50:0)}
const inn=(t,q)=>q.re?q.re.test(t):t.includes(q.s);
// 할아버지, 외증조할머니 … as people say it; the cards say 조부, 외증조모
const kinword=s=>{const m=s.match(/^(외|친)?(증조|고조)?할(아버지|머니)$/);return m?(m[1]==='외'?'외':'')+(m[2]||'조')+(m[3]==='머니'?'모':'부'):''};
const word=s=>({s,kin:kinword(s),re:/^[a-z]/.test(s)?new RegExp('(?<![a-z])'+s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')):null,jm:jamo(s),f:fold(s),year:/^\d{3,4}$/.test(s),gen:+(s.match(/^(\d{1,2})대조?$/)?.[1]||0),han:/^[\u3400-\u9fff\uf900-\ufaff]+$/.test(s),head:/^[ㄱ-ㅎ]+$/.test(s),kor:/[가-힣ㄱ-ㅣ]/.test(s)});
function find(raw){const s=raw.toLowerCase().normalize('NFC').replace(/년(?=\s|$)/g,'').replace(/(^|\s)류/g,'$1유').trim();if(!s)return null;const ws=s.split(/[\s·,]+/).filter(Boolean),one=word(ws.join('')),Q=ws.map(word),many=ws.length>1,rev=many&&!one.kor?word([...ws].reverse().join('')):null;
const P=[];for(const x of X){x.hit=null;let v=person(x,one);if(rev)v=Math.max(v,person(x,rev));if(many){let m=0,all=1;for(const q of Q){const k=person(x,q);if(!k){all=0;break}m+=k}if(all)v=Math.max(v,m/ws.length)}if(v)P.push([v+x.w,x])}P.sort((a,b)=>b[0]-a[0]||a[1].h.length-b[1].h.length);
return{P:P.map(p=>p[1])}}
// ---- the page of results
const F=document.createElement('dialog');F.className='find';F.setAttribute('aria-label','찾기');F.innerHTML=`<form method="dialog"><input type="text" role="combobox" aria-expanded="true" aria-controls="found" aria-autocomplete="list" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" data-shut>${bi('닫기','Close')}</button></form><div id="found" role="listbox"></div><p class="sr" role="status"></p>`;document.body.append(F);
const q=$('input',F),B=$('#found',F),say=$('.sr',F),en=()=>R.dataset.l==='en';let at=-1;
const opt=(href,html,x='')=>`<a role="option" tabindex="-1" aria-selected="false" href="${href}"${x}>${html}</a>`;
function near(n){const {P,K}=T,r=K.rel[n]||{},h=r.h?.[0]??-1;if(h>=0)return bi(`${esc(P[h].h)}의 부인`,`wife of ${esc(P[h].h)}`);if(K.word[n])return'';if(r.f)return bi(`아버지 ${esc(P[r.f[0]].h)}`,`father ${esc(P[r.f[0]].h)}`);return K.nx[n]>=0?bi(`자녀 ${esc(P[K.nx[n]].h)}`,`child ${esc(P[K.nx[n]].h)}`):''}
const man=x=>{const p=T.P[x.n],g=AGE[T.A.ages[p.a]];return opt(document.body.classList.contains('treepage')?'#view=all&t='+encodeURIComponent(p.i):T.link(p.i),`<b class="${p.s==='p'?'park':'yi'}">${p.n?bi(esc(p.h),esc(p.n)):esc(p.h)}</b>${x.j?`<span lang="ko-Hant">${esc(x.j)}</span>`:''}<span class="d">${p.d?both(p.d):bi(...g)}</span><small>${[x.hit&&bi(`다른 이름 ${x.hit.h}(${x.hit.j})`,`also ${x.hit.h} (${x.hit.j})`),x.t&&bi(esc(x.t[0]),esc(x.t[1])),bi(...x.r),near(x.n)].filter(Boolean).join(' · ')}</small>`)};
const TRY=['이색','李穡','한산 이씨','이조판서','1456','외할아버지','ㅂㅍㄴ'];
async function draw(){const v=q.value;try{await ready()}catch(e){B.innerHTML=`<p class="hint">${bi('자료를 불러오지 못했다. 인터넷 연결을 확인하고 다시 써 주십시오.','The data could not be loaded. Check the connection and type again.')}</p>`;return}if(v!==q.value)return;const r=find(v);at=-1;q.removeAttribute('aria-activedescendant');
if(!r){B.innerHTML=`<p class="hint">${bi('이름, 한자, 벼슬, 본관, 연도로 찾는다. 첫소리만 써도 된다.','Type a name in Hangul, hanja or Latin letters, an office, a clan or a year.')}</p><p class="try">${TRY.map(t=>`<button type="button" data-try="${t}">${t}</button>`).join('')}</p>`;say.textContent='';return}
const n=r.P.length;B.innerHTML=n?r.P.map(man).join(''):`<p class="hint">${bi(`‘${esc(v.trim())}’에 맞는 사람이 없다. 이름 두 글자, 한자, 연도로 다시 찾아볼 수 있다.`,`Nobody matches “${esc(v.trim())}”. Try two letters of the name, its hanja, or a year.`)}</p>`;
B.scrollTop=0;[...B.querySelectorAll('[role=option]')].forEach((o,i)=>o.id='o'+i);if(n)mark(0,1);say.textContent=en()?`${n} people`:`${n}명`}
function mark(i,still){const O=B.querySelectorAll('[role=option]');if(!O.length)return;O[at]?.setAttribute('aria-selected','false');at=(i+O.length)%O.length;O[at].setAttribute('aria-selected','true');q.setAttribute('aria-activedescendant',O[at].id);if(!still)O[at].scrollIntoView({block:at?'nearest':'end'})}
function open(){if(F.open)return;history.pushState({...history.state,find:1},'');F.dataset.age=T.small.matches?R.dataset.age:R.dataset.age;F.showModal();q.placeholder=en()?'Name, hanja, office, year':'이름, 한자, 벼슬, 연도';q.select();draw()}
function leave(){if(F.open)history.state?.find?history.back():F.close()}
// a chosen result takes the place of the search in the history, so that Back leads to the page and not to the search
function take(a){const u=new URL(a.href);F.close();if(u.pathname!==location.pathname)return location.replace(u);const s={...history.state};delete s.find;delete s.y;history.replaceState(s,'',u.hash);dispatchEvent(new HashChangeEvent('hashchange'))}
q.addEventListener('input',draw);
F.addEventListener('keydown',e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();mark(at+(e.key==='ArrowDown'?1:-1));if(document.activeElement!==q)q.focus()}else if(e.key==='Enter'&&(e.target===q)){e.preventDefault();const o=B.querySelectorAll('[role=option]')[at];if(o)take(o)}});
F.addEventListener('submit',e=>e.preventDefault());
F.addEventListener('click',e=>{if(e.target===F)return leave();const b=e.target.closest('button,a');if(!b)return;if('shut'in b.dataset)leave();else if(b.dataset.try){q.value=b.dataset.try;q.focus();draw()}else if(b.matches('a')&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.button){e.preventDefault();e.stopPropagation();take(b)}});
F.addEventListener('cancel',e=>{e.preventDefault();leave()});addEventListener('popstate',()=>{if(F.open&&!history.state?.find)F.close()});
document.addEventListener('click',e=>{if(e.target.closest?.('[data-find]'))open()});document.addEventListener('pointerover',e=>{if(e.target.closest?.('[data-find]'))ready().catch(()=>{})},{passive:true});
document.addEventListener('keydown',e=>{if(e.isComposing)return;const k=(e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.code==='KeyK',s=e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.target.closest?.('input,textarea,select,[contenteditable]');if(k||s){e.preventDefault();F.open?leave():open()}});
const vv=window.visualViewport;vv?.addEventListener('resize',()=>F.style.setProperty('--vh',vv.height+'px'));window.family.find=s=>ready().then(()=>find(s))})();

// One story at a time: stories.html#s=<key>; stories.html#goryeo goes to that age in the list.
(()=>{const M=document.querySelector('main.stories');if(!M)return;
const R=document.documentElement,first=R.dataset.age,title=document.title;M.classList.add('js');let shown=null,back=0;
// picture and text about equally high: the width of the picture, and whether people, sources and a second paper stand under it or under the text. A tall page of a book shows its beginning, one click opens it whole.
const fit=()=>{if(!shown)return;const c=shown.querySelector('.st-cols'),b=c.querySelector('.body'),d=c.querySelector('.side'),U=[...c.querySelectorAll('.unit')].sort((x,y)=>x.dataset.o-y.dataset.o),im=d.querySelector('.headpic img'),cut=d.querySelector('.headpic.cut'),fig=d.querySelector('.headpic'),cap=c.querySelector('.headpic figcaption,.beside');
const put=(m,q)=>{U.forEach((u,n)=>(m>>n&1?d:b).append(u));if(fig&&cap){(q?b:fig).append(cap);cap.classList.toggle('beside',!!q)}};c.style.removeProperty('--mh');
if(innerWidth<=1000){put(0);c.style.removeProperty('--w');return}
const nw=im?+im.getAttribute('width'):0,r=im?nw/im.getAttribute('height'):1,low=im&&!cut&&r<1?220:280,top=im?Math.max(low,Math.min(620,nw*1.3,cut?620:600*r)):460;let best=[1e9];
for(let q=0;q<(im?2:1);q++)for(let m=0;m<1<<U.length;m++){put(m,q);if(!d.children.length)continue;for(let w=low;w<=top;w+=20){c.style.setProperty('--w',w+'px');const x=d.offsetHeight-b.offsetHeight,y=cut&&x>0?Math.min(x,Math.max(0,im.offsetHeight-200)):0,v=Math.abs(x-y)+y*.1+m*4+Math.max(d.offsetHeight-y,b.offsetHeight)*.15-(cut?0:w*.35)+q*60;if(v<best[0])best=[v,m,w,x,q]}}
put(best[1],best[4]);c.style.setProperty('--w',best[2]+'px');if(cut&&best[3]>0)c.style.setProperty('--mh',Math.max(200,im.offsetHeight-best[3])+'px')};
const route=()=>{const h=decodeURIComponent(location.hash.slice(1));if(h.startsWith('p=')||h.startsWith('d='))return;
const s=h.startsWith('s=')&&M.querySelector(`.story[data-k="${CSS.escape(h.slice(2))}"]`);
if(s){if(s===shown)return;if(!shown)back=scrollY;shown?.classList.remove('on');s.classList.add('on');M.classList.add('reading');shown=s;R.dataset.age=s.dataset.age;document.title=s.querySelector('h2 .'+R.dataset.l)?.textContent+' · '+title;fit();
scrollTo({top:0,behavior:'instant'});s.querySelector('h2').focus({preventScroll:true});return}
const was=shown;shown?.classList.remove('on');shown=null;M.classList.remove('reading');R.dataset.age=first;document.title=title;
const band=h&&M.querySelector(`.st-age[data-age="${CSS.escape(h)}"]`);if(was&&(!band||was.dataset.age===h))scrollTo({top:back,behavior:'instant'});else if(band)band.scrollIntoView({behavior:'instant'})};
addEventListener('hashchange',route);route();document.fonts.ready.then(()=>{fit();if(!shown&&location.hash)route()});  // the type moves the list once more
let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(fit,120)});new MutationObserver(fit).observe(R,{attributeFilter:['data-l']});
})();

// The viewer: one document, whole, with its words beside it. A link to documents.html#d=<file> on any page opens it there; the back button closes it.
// The arrows stay among the documents it was opened from, else on the side of the document.
// On documents.html the address says #d=<file>; on the other pages the address stays (it already says which person or story is open).
(()=>{const $=(s,n=document)=>n.querySelector(s),$$=(s,n=document)=>[...n.querySelectorAll(s)],bi=(k,e)=>k===e?k:`<span class="ko" lang="ko">${k}</span><span class="en" lang="en">${e}</span>`,esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const HOME=!!document.getElementById('wall'),PL='.plate img,.band img',LINK='a[href*="#d="]',idOf=a=>decodeURIComponent((a.getAttribute('href')||'').split('#d=')[1]||''),picOf=m=>(m.getAttribute('src')||'').replace(/^.*\/|(-s)?\.\w+$/g,'');
let D,T,V,box,cur,set=[],last,top=null,roll='auto',z=1,x=0,y=0,fitZ=1,fitted=true,mark=-1;
const get=f=>fetch('data/'+f).then(r=>{if(!r.ok)throw r.status;return r.json()});
$$(PL).forEach(m=>{if(!m.closest('a')){m.tabIndex=0;m.setAttribute('role','button')}});
// ---- opening and closing follow the history
const wanted=()=>history.state?.d||(location.hash.startsWith('#d=')?decodeURIComponent(location.hash.slice(3)):'');
function open(id,from){const g=from.closest('[data-set],article,main');set=g?[...new Set([...g.querySelectorAll(LINK+','+PL)].filter(e=>e.getClientRects().length).map(e=>e.matches(LINK)?idOf(e):picOf(e)))]:[];last=from;top=scrollY;roll=history.scrollRestoration;history.scrollRestoration='manual';history.pushState({d:id,own:1},'',HOME?'#d='+encodeURIComponent(id):'');sync()}
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest(LINK+','+PL);if(!a)return;const id=a.matches(LINK)?idOf(a):picOf(a);if(!id)return;e.preventDefault();open(id,a)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.(PL)&&!e.target.closest('a')){e.preventDefault();open(picOf(e.target),e.target)}});
const close=()=>{if(history.state?.own)history.back();else{history.replaceState(null,'',location.pathname+location.search+(HOME&&wallSide()==='yi'?'#yi':''));sync()}};
async function sync(){let id=wanted();if(!id){if(V?.open)V.close();return}
if(!D)try{[D,T]=await Promise.all([get('viewer.json'),get('viewer-text.json')])}catch(e){return}
id=D.same[id]||id;if(!wanted())return;if(!D.d[id])return close();if(HOME)wallSide(D.p[D.d[id].who?.[0]]?.[2]);build();if(!V.open){V.showModal();cur=null}show(id)}
addEventListener('popstate',sync);addEventListener('hashchange',sync);
const list=()=>{const l=[...new Set(set.map(i=>D.same[i]||i).filter(i=>D.d[i]))];return l.length>1&&l.includes(cur)?l:Object.values(D.order).find(o=>o.includes(cur))||[cur]};
const step=n=>{const l=list(),id=l[l.indexOf(cur)+n];if(!id)return;history.replaceState({d:id,own:history.state?.own},'',HOME?'#d='+encodeURIComponent(id):'');show(id)};
// ---- the frame
function build(){if(V)return;V=document.createElement('dialog');V.className='viewer';V.dataset.age='silla';V.setAttribute('aria-labelledby','vcap');
V.innerHTML=`<div class="vbar"><span class="vn" aria-live="polite"></span><span class="vz"><button type="button" data-a="out" aria-label="작게 / Smaller"><b>−</b> ${bi('작게','Smaller')}</button><button type="button" data-a="in" aria-label="크게 / Larger"><b>+</b> ${bi('크게','Larger')}</button></span><button type="button" class="vx" data-a="close"><b>×</b> ${bi('닫기','Close')}</button></div>
<button type="button" class="vgo prev" data-a="prev"><b>←</b>${bi('이전','Previous')}</button><div class="vstage" tabindex="-1" autofocus><div class="vlayer"><img alt="" draggable="false"></div></div><button type="button" class="vgo next" data-a="next"><b>→</b>${bi('다음','Next')}</button><section class="vtext" tabindex="-1"></section>`;
document.body.append(V);box=$('.vstage',V);
V.addEventListener('cancel',e=>{e.preventDefault();close()});V.addEventListener('close',()=>{cur=null;if(wanted())close();last?.focus({preventScroll:true});if(top!==null){const y=top,at=()=>scrollTo({top:y,behavior:'instant'});top=null;at();requestAnimationFrame(()=>{at();history.scrollRestoration=roll})}});  // the page stands where it stood, whatever section the address names
V.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)({prev:()=>step(-1),next:()=>step(1),in:()=>zoom(1.5),out:()=>zoom(1/1.5),close})[b.dataset.a]();const m=e.target.closest('[data-m]');if(m)jump(+m.dataset.m)});
document.addEventListener('keydown',e=>{if(!V.open||e.metaKey||e.ctrlKey||e.altKey)return;const f={ArrowLeft:()=>step(-1),ArrowRight:()=>step(1),'+':()=>zoom(1.5),'=':()=>zoom(1.5),'-':()=>zoom(1/1.5)}[e.key];if(f){f();e.preventDefault()}});
hands();new ResizeObserver(()=>{if(!cur||D.d[cur].set)return;if(fitted)fit();else put()}).observe(box)}
// ---- one document
function show(id){if(cur===id)return;cur=id;const d=D.d[id],L=$('.vlayer',V),m=$('img',L),l=list(),k=l.indexOf(id);mark=-1;V.classList.toggle('typeset',!!d.set);V.style.setProperty('--r',d.w/d.h);
$('.vn',V).textContent=`${k+1} / ${l.length}`;$('[data-a=prev]',V).disabled=k<1;$('[data-a=next]',V).disabled=k>=l.length-1;$$('.vm',L).forEach(n=>n.remove());words();V.scrollTop=$('.vtext',V).scrollTop=0;
if(d.set){m.removeAttribute('src');return}
L.style.width=d.w+'px';L.style.height=d.h+'px';L.className='vlayer'+(d.sheet?' sheet':'');L.dataset.age=d.age;m.alt=d.alt;m.width=d.w;m.height=d.h;m.src=d.sm;const big=new Image(),full=()=>{if(cur===id)m.src=d.src};big.src=d.src;big.decode().then(full,full);
(d.m||[]).forEach(q=>{const f=document.createElement('i');f.className='vm';f.dataset.age='early';f.style.cssText=`left:${q[1]*100}%;top:${q[2]*100}%;width:${q[3]*100}%;height:${q[4]*100}%`;L.append(f)});
const nx=D.d[l[k+1]];if(nx?.src)new Image().src=nx.src;fit()}
// ---- its words: title, year, holder; its people; then every line of the original with the reading under it
const nm=i=>{const p=D.p[i];return`<a class="n ${p[2]}" href="person.html#p=${encodeURIComponent(i)}">${p[0]}</a>`};
function lines(t,d,l){const at=l==='ko'?1:2,N=(d.who||[]).flatMap(i=>{const j=D.p[i][1]||'';return[[j,i],[j.slice(1),i]]}).filter(n=>n[0].length>1).sort((a,b)=>b[0].length-a[0].length),M=new Map(N.toReversed()),re=N.length&&new RegExp(N.map(n=>n[0]).join('|'),'g'),B=[];let k=-1,pre='';
const old=[];t.o.forEach(q=>{if(q[at]>=0)k=q[at];if(k<0)pre+=q[0];else old[k]=(old[k]??pre)+q[0]});if(k<0)old[t[l].findIndex((_,i)=>!t.r?.[at-1].includes(i))]=pre;
t[l].forEach((s,i)=>{const o=old[i]?.trim();if(o||!B.length||t.r?.[at-1].includes(i)||B.at(-1)[2])B.push([o||'',[s.trim()],t.r?.[at-1].includes(i)]);else B.at(-1)[1].push(s.trim())});
return B.map(([o,r])=>`<div class="vl">${o?`<p class="o" lang="${t.v?'ko-Hant':'ko'}">${(o=esc(t.v?o.replace(/\s*\n\s*/g,''):o),re?o.replace(re,m=>`<a class="n" href="person.html#p=${encodeURIComponent(M.get(m))}">${m}</a>`):o)}</p>`:''}<p>${r.join(' ')}</p></div>`).join('')}
function words(){const d=D.d[cur],t=T[cur],H=[],[ck,ce]=d.c,out=h=>d.url?`<a href="${d.url}" target="_blank" rel="noopener">${h}</a>`:h;
H.push(`<h2 id="vcap">${bi(ck,ce)}</h2><p class="vmeta">${[d.title&&bi(...d.title),d.y[0]&&!(d.title&&/\d{4}/.test(d.title[0]))&&bi(...d.y),d.k,d.hold[0]&&bi(out(d.hold[0]),out(d.hold[1])),d.call&&bi(...d.call),d.lic&&bi(...d.lic)].filter(Boolean).join(' · ')}</p>`);
if(d.m)H.push(`<ul class="vnames">${d.m.map((m,k)=>`<li><button type="button" data-m="${k}" aria-pressed="false">${bi(`${D.p[m[0]][0]}의 줄을 크게`,`Enlarge the line of ${D.p[m[0]][0]}`)}</button></li>`).join('')}</ul>`);
const w=(d.who||[]).filter(i=>!ck.includes(`#p=${i}"`));if(w.length)H.push(`<p class="vwho">${bi('관련 인물:','Related people:')} ${w.map(nm).join(' ')}</p>`);
if(d.s)H.push(`<p class="vwho">${bi('이야기','Story')} ${d.s.map(s=>`<a href="stories.html#s=${s[0]}">${bi(s[1],s[2])}</a>`).join(' ')}</p>`);
if(t&&(t.o.length||t.ko.length))H.push(['ko','en'].map(l=>`<div class="vread ${l}" lang="${l}">${lines(t,d,l)}</div>`).join(''));
if(d.n)H.push(`<p class="vnote">${bi(...d.n)}</p>`);
const b=$('.vtext',V);b.innerHTML=H.join('');window.Place?.mark(b)}
// ---- the picture under the hand
const put=slow=>{const d=D.d[cur],W=box.clientWidth,H=box.clientHeight,w=d.w*z,h=d.h*z,L=$('.vlayer',V);x=w<=W?(W-w)/2:Math.min(24,Math.max(W-w-24,x));y=h<=H?(H-h)/2:Math.min(24,Math.max(H-h-24,y));L.classList.toggle('slow',!!slow);L.style.transform=`translate(${x}px,${y}px) scale(${z})`;L.style.setProperty('--z',z);box.classList.toggle('near',!fitted);$('[data-a=out]',V).disabled=fitted;$('[data-a=in]',V).disabled=z>=Math.max(fitZ*8,3)-.001};
function fit(){const d=D.d[cur],p=box.clientWidth<700?8:20;z=fitZ=Math.max(.02,Math.min((box.clientWidth-2*p)/d.w,(box.clientHeight-2*p)/d.h,1.3))/* never larger than 1.3 times its own pixels when it opens */;fitted=true;mark=-1;frames();put(true)}
function zoom(f,cx=box.clientWidth/2,cy=box.clientHeight/2,slow=true){const n=Math.min(Math.max(fitZ*8,3),Math.max(fitZ,z*f));x=cx-(cx-x)*n/z;y=cy-(cy-y)*n/z;z=n;fitted=z<=fitZ*1.001;put(slow)}
const frames=()=>{$$('.vm',V).forEach((f,k)=>f.classList.toggle('is',k===mark));$$('[data-m]',V).forEach((b,k)=>b.setAttribute('aria-pressed',k===mark))};
function jump(k){if(k===mark)return fit();const d=D.d[cur],[,a,b,c,e]=d.m[k];mark=k;const w=c*d.w,h=e*d.h;z=Math.min(Math.max(fitZ*8,3),Math.max(fitZ,Math.min(box.clientWidth*.5/w,box.clientHeight*.5/h,2.6)));x=box.clientWidth/2-(a*d.w+w/2)*z;y=box.clientHeight/2-(b*d.h+h/2)*z;fitted=false;frames();put(true);V.scrollTo({top:0,behavior:'smooth'})}
function hands(){const P=new Map;let d0=0,moved=0,sx=0,sy=0,tap=0,lx=0,ly=0,pinched=false;const pos=e=>{const r=box.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
box.addEventListener('wheel',e=>{e.preventDefault();const[a,b]=pos(e);zoom(Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*(e.ctrlKey?.012:.004)),a,b,false)},{passive:false});
box.addEventListener('pointerdown',e=>{if(e.button)return;try{box.setPointerCapture(e.pointerId)}catch(_){}P.set(e.pointerId,pos(e));if(P.size===1){[sx,sy]=pos(e);moved=0;pinched=false}else{pinched=true;const[a,b]=[...P.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1])}});
box.addEventListener('pointermove',e=>{const o=P.get(e.pointerId);if(!o)return;const n=pos(e);P.set(e.pointerId,n);if(P.size===2){const[a,b]=[...P.values()],q=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d0)zoom(q/d0,(a[0]+b[0])/2,(a[1]+b[1])/2,false);d0=q;x+=(n[0]-o[0])/2;y+=(n[1]-o[1])/2;put()}else{moved=Math.max(moved,Math.hypot(n[0]-sx,n[1]-sy));x+=n[0]-o[0];y+=n[1]-o[1];if(fitted&&e.pointerType==='touch'){const L=$('.vlayer',V),d=D.d[cur];L.classList.remove('slow');L.style.transform=`translate(${(box.clientWidth-d.w*z)/2+n[0]-sx}px,${(box.clientHeight-d.h*z)/2}px) scale(${z})`}else put()}});
const up=e=>{if(!P.delete(e.pointerId)||P.size)return;const[a,b]=pos(e);if(pinched||e.type==='pointercancel'){put(true);return}
if(fitted&&e.pointerType==='touch'&&Math.abs(a-sx)>50&&Math.abs(a-sx)>1.4*Math.abs(b-sy)){const q=cur;step(a<sx?1:-1);if(q===cur)put(true);return}
if(moved<8){if(e.timeStamp-tap<320&&Math.hypot(a-lx,b-ly)<30){tap=0;if(fitted)zoom(2.6,a,b);else fit();return}tap=e.timeStamp;lx=a;ly=b}
put(fitted)};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up)}
sync()})();
