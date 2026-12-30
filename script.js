{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;

// En-tête
const tete=$('.tete'), pose=()=>tete.classList.toggle('pose',scrollY>40);
addEventListener('scroll',pose,{passive:true}); pose();

// Fenêtres (menu mobile, diplômes)
const fenetre=(b,d)=>{ if(!b||!d)return; b.addEventListener('click',()=>{d.showModal();d.dispatchEvent(new Event('ouvre'))}); $('.fermer',d).addEventListener('click',()=>d.close()); d.addEventListener('click',e=>e.target===d&&d.close()) };
fenetre($('.burger'),$('.volet')); 
{ const d=$('.diplomes'); if(d){
  $$('[data-diplomes]').forEach(b=>b.addEventListener('click',()=>{ d.showModal(); $('[data-rail]',d).dispatchEvent(new CustomEvent('vers',{detail:+b.dataset.diplomes||0})) }));
  $('.fermer',d).addEventListener('click',()=>d.close()); d.addEventListener('click',e=>e.target===d&&d.close()) } }

// Offre datée : retirée après son dernier jour
$$('[data-fin]').forEach(o=>{ if(new Date()>new Date(o.dataset.fin+'T23:59:59'))o.remove() });

// Bulle WhatsApp : se présente une seule fois par visite, puis reste discrète
const bulle=$('.bulle'); let vu; try{vu=sessionStorage.getItem('pmz-bulle')}catch{}
if(bulle&&!vu){ const dire=()=>{ if(scrollY<innerHeight*.7)return; removeEventListener('scroll',dire); try{sessionStorage.setItem('pmz-bulle',1)}catch{} bulle.classList.add('dit'); setTimeout(()=>bulle.classList.remove('dit'),4200) }; addEventListener('scroll',dire,{passive:true}) }

// Carrousels : flèches, clavier, doigt, et glisser à la souris
$$('[data-rail]').forEach(z=>{
  const r=$('.rail',z), it=[...r.children], n=$('[data-n]',z); let i=0;
  const debut=k=>it[k].offsetLeft-it[0].offsetLeft, fin=()=>r.scrollWidth-r.clientWidth;
  const va=k=>{ i=Math.max(0,Math.min(it.length-1,k)); n.textContent=i+1; r.scrollTo({left:Math.min(debut(i),fin()),behavior:calme?'auto':'smooth'}) };
  z.addEventListener('vers',e=>{ i=e.detail; n.textContent=i+1; r.scrollTo({left:debut(i),behavior:'instant'}) });
  $$('[data-va]',z).forEach(b=>b.addEventListener('click',()=>{const d=+b.dataset.va; va(i+d<0?it.length-1:i+d>=it.length?0:i+d)}));
  r.addEventListener('keydown',e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key]; if(d){e.preventDefault();va(i+d)}});
  let t; const lire=()=>{ if(r.classList.contains('tire'))return; const x=r.scrollLeft; if(x>=fin()-4&&debut(i)>=fin()-4)return;
    i=x>=fin()-4?it.length-1:it.reduce((m,_,k)=>Math.abs(debut(k)-x)<Math.abs(debut(m)-x)?k:m,0); n.textContent=i+1 };
  r.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(lire,120)},{passive:true});
  let x0=null,s0=0;
  r.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse'&&!e.button){x0=e.clientX;s0=r.scrollLeft} });
  addEventListener('pointermove',e=>{ if(x0===null)return; if(Math.abs(e.clientX-x0)>4)r.classList.add('tire'); r.scrollLeft=s0-(e.clientX-x0) });
  addEventListener('pointerup',e=>{ if(x0===null)return; const d=e.clientX-x0; x0=null; if(!r.classList.contains('tire'))return; r.classList.remove('tire'); r.scrollLeft=s0-d; Math.abs(d)>50?va(i+(d<0?1:-1)):va(i) });
  r.addEventListener('dragstart',e=>e.preventDefault());
  z.closest('dialog')?.addEventListener('ouvre',e=>{i=e.detail||0;n.textContent=i+1;r.scrollTo({left:debut(i),behavior:'instant'})});
});

// Galerie : la photo grandit depuis le mur, puis y retourne
const vis=$('.visionneuse');
if(vis){
  const rail=$('.rail',vis), grands=$$('figure img',rail), mur=k=>$(`[data-voir="${k}"] img`), ici=()=>$('[data-n]',vis).textContent-1;
  const passe=(de,vers,agir)=>{ if(calme||!document.startViewTransition)return agir();
    de.style.viewTransitionName='tableau';
    document.startViewTransition(()=>{de.style.viewTransitionName='';agir();vers().style.viewTransitionName='tableau'}).finished.finally(()=>{vers().style.viewTransitionName=''}) };
  const ouvre=k=>{ grands[k].loading='eager'; const pret=grands[k].decode().catch(()=>{});
    Promise.race([pret,new Promise(f=>setTimeout(f,400))]).then(()=>passe(mur(k),()=>grands[k],()=>{vis.showModal();vis.dispatchEvent(new CustomEvent('ouvre',{detail:k}));rail.focus({preventScroll:true})})) };
  const ferme=()=>{ if(!vis.open)return; const k=ici(); passe(grands[k],()=>mur(k),()=>{vis.close();const m=mur(k),c=m.getBoundingClientRect(); if(c.bottom<80||c.top>innerHeight-80)m.scrollIntoView({block:'center',behavior:'instant'}); m.closest('button').focus({preventScroll:true})}) };
  $$('[data-voir]').forEach(b=>b.addEventListener('click',()=>ouvre(+b.dataset.voir)));
  $('.fermer',vis).addEventListener('click',ferme);
  vis.addEventListener('cancel',e=>{e.preventDefault();ferme()});
}

// Sélection de soins, gardée d'une page à l'autre
let choix=[]; try{choix=JSON.parse(localStorage.getItem('pmz-soins'))||[]}catch{}
const garde=()=>{try{localStorage.setItem('pmz-soins',JSON.stringify(choix))}catch{}};
const fcfa=n=>n?n.toLocaleString('fr-FR')+'\u00a0FCFA':'Prix personnalisé';
const total=()=>choix.reduce((a,c)=>a+c.p,0), sur=()=>choix.some(c=>!c.p);

// Messages WhatsApp : chaque soin avec sa durée et son prix
const prix=n=>n?fcfa(n).replace(/\s/g,' '):'prix personnalisé';
const duree=n=>{ const b=$$('.soin').find(x=>x.dataset.nom===n), o=$$('#soin option[data-prix]').find(x=>x.value===n);
  return (o?o.dataset.duree:b&&$('small',b)?.textContent.match(/\d+\s*min/)?.[0]||'').replace(/\s/g,' ') };
const puce=c=>`- ${c.n} (${duree(c.n)?duree(c.n)+', ':''}${prix(c.p)})`;
const lienWa=(a,m)=>a.href=`https://wa.me/${a.dataset.wa}?text=${encodeURIComponent(m)}`;

const panier=$('.panier');
if(panier){
  // Message WhatsApp prérempli avec les soins choisis (le client l'envoie lui-même)
  const wa=$('[data-wa]',panier);
  const message=()=>{
    const L=choix.map(puce);
    const p=choix.length>1, t=p&&total()?`\n\nTotal : ${prix(total())}${sur()?' + prix personnalisé':''}`:'';
    return `Bonjour,\n\nJ’aimerais réserver ${p?'ces soins, choisis':'ce soin, choisi'} sur votre site :\n${L.join('\n')}${t}\n\nQuels jours et horaires avez-vous de disponibles ?\n\nMerci` };
  const maj=()=>{ const k=choix.length; panier.toggleAttribute('data-vide',!k); if(k)$('[data-resume]').textContent=`${k} soin${k>1?'s':''}, ${total()?fcfa(total()):'prix personnalisé'}${sur()&&total()?' + prix personnalisé':''}`;
    if(k)lienWa(wa,message());
    $$('.soin').forEach(b=>b.setAttribute('aria-pressed',choix.some(c=>c.n===b.dataset.nom))) };
  $$('.soin').forEach(b=>b.addEventListener('click',()=>{ const n=b.dataset.nom; choix=choix.some(c=>c.n===n)?choix.filter(c=>c.n!==n):[...choix,{n,p:+b.dataset.prix}]; garde(); maj() }));
  maj(); addEventListener('pageshow',e=>{ if(e.persisted){try{choix=JSON.parse(localStorage.getItem('pmz-soins'))||[]}catch{} maj()} });
  const ong=$$('.rayons a'), obs=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&ong.forEach(a=>a.hash==='#'+e.target.id?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))),{rootMargin:'-30% 0px -60%'});
  $$('.rayon').forEach(r=>obs.observe(r));
}

// Demande de rendez-vous
const f=$('#demande');
if(f){
  const v=i=>$('#'+i).value.trim(), dom=()=>f.lieu.value==='à domicile', boite=$('.retenus',f), liste=$('ul',boite);
  const auj=new Date(); $('#jour').min=[auj.getFullYear(),auj.getMonth()+1,auj.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
  const texte=()=>{
    const o=$('#soin').selectedOptions[0], soins=choix.length?choix:o.dataset.prix?[{n:o.value,p:+o.dataset.prix}]:[], p=soins.length>1, L=['Bonjour,'];
    const lieu=dom()?'à domicile':'à l’institut (Hôtel La Tchadienne)';
    L.push(soins.length?`J’aimerais réserver ${p?'ces soins, choisis':'ce soin, choisi'} sur votre site :\n${soins.map(puce).join('\n')}`:'J’aimerais réserver une séance.');
    const infos=['Lieu : '+lieu+(dom()?`, déplacement ${prix(5000)}`:'')];
    if(v('jour')){const [a,m,j]=v('jour').split('-').map(Number); infos.push('Jour : '+new Date(a,m-1,j).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))}
    if(v('heure')) infos.push('Heure : '+v('heure').replace(':',' h '));
    const t=soins.reduce((a,c)=>a+c.p,0), frais=dom()?5000:0;
    if(t&&(p||frais)) infos.push('Total : '+prix(t+frais)+(soins.some(c=>!c.p)?' + prix personnalisé':''));
    if(infos.length)L.push(infos.join('\n'));
    L.push(v('jour')&&v('heure')?'Est-ce que ce créneau vous convient ?':'Quels jours et horaires avez-vous de disponibles ?', 'Merci'+(v('nom')?',\n'+v('nom'):''));
    return L.join('\n\n') };
  const maj=()=>{
    boite.hidden=!choix.length; $('[data-libre]').hidden=!!choix.length; liste.textContent='';
    const ligne=(a,b,suppr)=>{const li=document.createElement('li'),s=document.createElement('span'),p=document.createElement('span'); s.textContent=a; p.className='prix'; p.textContent=b; li.append(s,p);
      if(suppr){const x=document.createElement('button'); x.type='button'; x.textContent='Retirer'; x.setAttribute('aria-label','Retirer '+a); x.onclick=()=>{suppr();garde();maj()}; p.append(x)} liste.append(li); return li};
    choix.forEach(c=>ligne(c.n,fcfa(c.p),()=>choix=choix.filter(o=>o!==c)));
    if(choix.length){ if(dom())ligne('Déplacement',fcfa(5000)); ligne('Total',fcfa(total()+(dom()?5000:0))+(sur()?' + prix personnalisé':'')).className='total' }
    lienWa($('[data-wa]',f),texte()) };
  if(bulle)new IntersectionObserver(([e])=>bulle.classList.toggle('range',e.isIntersecting),{rootMargin:'0px 0px -90px'}).observe(f);
  f.addEventListener('input',maj); f.addEventListener('submit',e=>e.preventDefault());
  maj();
}
}
