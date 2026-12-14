/* Paylaş — başarı kartı ve sosyal medya paylaşımı
   Bağımlılık yok. Her site kendi ayarlarıyla Paylas.init({...}) çağırır.
   Paylas.open({...})  → başarı kartı oluşturur, önizler, paylaştırır
   Paylas.invite()     → yalnızca site bağlantısını paylaştırır */
(function(){
  "use strict";
  let C = {};
  const FORMATS = { story:[1080,1920,"Hikâye"], post:[1080,1350,"Gönderi"] };
  let fmt = "story", data = null, file = null, busy = 0, root = null;

  function $(s){ return root.querySelector(s); }
  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function shortUrl(){ return C.url.replace(/^https?:\/\//,"").replace(/\/$/,""); }
  try{ const f=localStorage.getItem("paylas-format"); if(FORMATS[f]) fmt=f; }catch(e){}

  // Türkçe iyelik eki: Ahmet → Ahmet'in, Ayşe → Ayşe'nin, Umut → Umut'un
  function owner(name){
    name=String(name||"").trim(); if(!name) return "";
    const low=name.toLocaleLowerCase("tr"), V="aeıioöuü";
    let lv="e"; for(let i=low.length-1;i>=0;i--){ if(V.includes(low[i])){ lv=low[i]; break; } }
    const v={a:"ı",ı:"ı",e:"i",i:"i",o:"u",u:"u",ö:"ü",ü:"ü"}[lv];
    return name+"'"+(V.includes(low[low.length-1])?"n":"")+v+"n";
  }

  /* ---------- Kart çizimi ---------- */
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  function wrap(c,text,maxW){
    const words=String(text).split(/\s+/), lines=[]; let cur="";
    for(const w of words){ const t=cur?cur+" "+w:w; if(c.measureText(t).width>maxW&&cur){ lines.push(cur); cur=w; } else cur=t; }
    if(cur) lines.push(cur); return lines;
  }
  function fitFont(c,text,weight,family,size,maxW,min){
    while(size>min){ c.font=`${weight} ${size}px ${family}`; if(c.measureText(text).width<=maxW) break; size-=4; }
    return size;
  }
  async function fontsReady(){
    if(!document.fonts||!document.fonts.load) return;
    const want=[`800 120px "${C.display}"`,`700 60px "${C.display}"`,`600 40px "${C.sans}"`,`700 40px "${C.sans}"`];
    await Promise.race([Promise.all(want.map(f=>document.fonts.load(f).catch(()=>{}))), new Promise(r=>setTimeout(r,1500))]);
  }
  function draw(d,f){
    const [W,H]=FORMATS[f]||f, cv=document.createElement("canvas"); cv.width=W; cv.height=H;
    const c=cv.getContext("2d"), story=H/W>1.5, P=84;
    const DF=`"${C.display}", system-ui, sans-serif`, SF=`"${C.sans}", system-ui, sans-serif`;
    const EF=`"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    // Arka plan
    const g=c.createLinearGradient(0,0,W,H); g.addColorStop(0,C.c2); g.addColorStop(.55,C.c1); g.addColorStop(1,C.deep);
    c.fillStyle=g; c.fillRect(0,0,W,H);
    // Süs: köşede güneş dairesi + halkalar
    c.save(); c.globalAlpha=.95; c.fillStyle=C.sun; c.beginPath(); c.arc(W+30,H+30,story?330:250,0,Math.PI*2); c.fill(); c.restore();
    c.save(); c.strokeStyle="rgba(255,255,255,.10)"; c.lineWidth=3;
    for(let r=180;r<900;r+=110){ c.beginPath(); c.arc(W+40,-40,r,0,Math.PI*2); c.stroke(); } c.restore();

    // Üst: logo + site adı
    const top=story?150:80;
    c.fillStyle="rgba(255,255,255,.16)"; rr(c,P,top,96,96,28); c.fill();
    c.fillStyle=C.sun; c.textBaseline="middle"; c.textAlign="center";
    c.font=/\p{Extended_Pictographic}/u.test(C.logo)?`54px ${EF}`:`800 44px ${DF}`; c.fillText(C.logo,P+48,top+51);
    c.textAlign="left"; c.fillStyle="#fff"; c.font=`800 46px ${DF}`; c.fillText(C.name,P+122,top+50);

    // Alt: davet
    const fy=H-(story?220:130);
    c.textBaseline="alphabetic";
    c.fillStyle="rgba(255,255,255,.88)"; c.font=`600 38px ${SF}`; c.fillText(C.pitch,P,fy-34,W-P*2-120);
    c.font=`800 40px ${SF}`; const u="Sen de başla → "+shortUrl(); const uw=Math.min(W-P*2,c.measureText(u).width+72);
    c.fillStyle="#fff"; rr(c,P,fy,uw,92,46); c.fill();
    c.fillStyle=C.deep; c.fillText(u,P+36,fy+60,uw-72);

    // Orta blok: önce ölç, sonra alana sığdırıp yerleştir
    const y0=top+96+(story?110:60), y1=fy-34-38-(story?90:50);
    const h=body(document.createElement("canvas").getContext("2d"),0,1);
    const k=Math.min(1,(y1-y0)/h);
    body(c,y0+Math.max(0,(y1-y0-h*k)*(story?.42:.5)),k);
    return cv;

    function body(c,y,k){
      const y00=y, S=n=>Math.round(n*k), wmax=W-P*2;
      c.textBaseline="alphabetic"; c.textAlign="left";
      if(d.who){ c.fillStyle="rgba(255,255,255,.82)"; c.font=`600 ${S(40)}px ${SF}`; y+=S(40); c.fillText(d.who,P,y); y+=S(22); }
      if(d.kicker){ y+=S(48); c.fillStyle=C.sun; c.font=`800 ${S(38)}px ${SF}`;
        let kx=P; for(const ch of String(d.kicker).toLocaleUpperCase("tr")){ c.fillText(ch,kx,y); kx+=c.measureText(ch).width+S(5); } }
      y+=S(story?34:24)+(d.emoji?S(26):0);
      if(d.emoji){
        const s=S(story?280:220); c.font=`${s}px ${EF}`; c.textBaseline="top"; c.fillText(d.emoji,P-6,y); c.textBaseline="alphabetic"; y+=s*1.12;
      } else {
        const big=String(d.big), bs=fitFont(c,big,800,DF,S(story?380:300),wmax-(d.unit?S(260):0),S(110));
        c.fillStyle="#fff"; c.font=`800 ${bs}px ${DF}`; const bw=c.measureText(big).width; y+=bs*.78; c.fillText(big,P-8,y);
        if(d.unit){ c.font=`700 ${Math.round(bs*.26)}px ${DF}`; c.fillStyle="rgba(255,255,255,.9)"; c.fillText(d.unit,P+bw+14,y); }
        y+=S(story?30:20);
      }
      if(d.title){ c.fillStyle="#fff"; c.font=`800 ${S(story?74:64)}px ${DF}`;
        for(const l of wrap(c,d.title,wmax).slice(0,3)){ y+=S(story?86:74); c.fillText(l,P,y); } }
      if(d.sub){ c.fillStyle="rgba(255,255,255,.85)"; c.font=`500 ${S(story?40:36)}px ${SF}`; y+=S(12);
        for(const l of wrap(c,d.sub,wmax-40).slice(0,3)){ y+=S(story?54:46); c.fillText(l,P,y); } }
      const st=(d.stats||[]).slice(0,3);
      if(st.length){
        y+=S(story?70:44); const gap=20, bw=(wmax-gap*(st.length-1))/st.length, bh=S(story?186:160);
        st.forEach(([v,l],i)=>{ const x=P+i*(bw+gap);
          c.fillStyle="rgba(255,255,255,.16)"; rr(c,x,y,bw,bh,S(32)); c.fill(); c.strokeStyle="rgba(255,255,255,.24)"; c.lineWidth=2; c.stroke();
          c.fillStyle="#fff"; const vs=fitFont(c,String(v),800,DF,S(story?72:62),bw-40,24); c.fillText(String(v),x+S(26),y+S(story?92:82));
          c.fillStyle="rgba(255,255,255,.85)"; c.font=`600 ${S(story?32:29)}px ${SF}`; c.fillText(wrap(c,l,bw-S(40))[0]||"",x+S(26),y+bh-S(story?40:32),bw-S(40)); });
        y+=bh;
      }
      return y-y00;
    }
  }

  /* ---------- Arayüz ---------- */
  const CSS=`
.pyl{position:fixed;inset:0;z-index:90;display:none;align-items:flex-end;justify-content:center;background:rgba(10,12,24,.55)}
.pyl.on{display:flex;animation:pylf .2s}
@keyframes pylf{from{opacity:0}to{opacity:1}}
@keyframes pylu{from{transform:translateY(40px);opacity:.6}to{transform:none;opacity:1}}
.pyl-s{background:var(--bg,#fff);color:var(--ink,#111);width:100%;max-width:520px;max-height:94vh;overflow:auto;border-radius:26px 26px 0 0;
  padding:18px 18px calc(20px + env(safe-area-inset-bottom));animation:pylu .28s cubic-bezier(.2,.9,.3,1);font-family:var(--sans,system-ui,sans-serif)}
@media (min-width:600px){.pyl{align-items:center}.pyl-s{border-radius:26px}}
.pyl-h{display:flex;align-items:center;gap:12px;margin-bottom:12px}
.pyl-h b{flex:1;font-size:19px;font-weight:800}
.pyl-x{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--surface-2,#eee);color:var(--muted,#666);border:0;cursor:pointer;font-size:20px;line-height:1}
.pyl-seg{display:flex;gap:4px;padding:4px;border-radius:14px;background:var(--surface-2,#eee);border:1px solid var(--line,#ddd);margin-bottom:12px}
.pyl-seg button{flex:1;padding:8px;border-radius:10px;border:0;background:none;font:inherit;font-weight:700;font-size:14px;color:var(--muted,#666);cursor:pointer}
.pyl-seg button.on{background:var(--surface,#fff);color:var(--ink,#111);box-shadow:0 1px 4px rgba(0,0,0,.1)}
.pyl-pv{display:grid;place-items:center;background:var(--surface-2,#eee);border-radius:20px;padding:14px;margin-bottom:14px;min-height:200px}
.pyl-pv img{display:block;max-width:100%;max-height:46vh;border-radius:14px;box-shadow:0 12px 30px -12px rgba(0,0,0,.45)}
.pyl-pv span{color:var(--muted,#666);font-size:14px}
.pyl-main{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:15px;border-radius:16px;border:0;cursor:pointer;
  font:inherit;font-weight:800;font-size:16px;background:var(--accent,#333);color:var(--accent-ink,#fff)}
.pyl-main:active,.pyl-net a:active,.pyl-net button:active{transform:scale(.97)}
.pyl-net{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px}
.pyl-say{margin-top:10px;font-size:13px;line-height:1.45;text-align:left;padding:10px 12px;border-radius:12px;background:var(--accent-soft,rgba(0,0,0,.05));color:var(--ink,#222)}
.pyl-say[hidden]{display:none}
.pyl-net a,.pyl-net button{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 2px;border-radius:14px;background:var(--surface,#fff);
  border:1px solid var(--line,#ddd);color:var(--ink,#111);text-decoration:none;font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}
.pyl-net i{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;color:#fff;font-style:normal}
.pyl-net svg{width:19px;height:19px;fill:currentColor}
.pyl-tip{margin-top:12px;font-size:12.5px;color:var(--muted,#666);text-align:center;line-height:1.45}
.pyl-ok{position:fixed;left:50%;bottom:calc(28px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:95;background:var(--ink,#111);color:var(--bg,#fff);
  padding:11px 16px;border-radius:14px;font-weight:700;font-size:14.5px;font-family:var(--sans,system-ui,sans-serif);box-shadow:0 10px 30px -10px rgba(0,0,0,.4)}
@media (prefers-reduced-motion:reduce){.pyl,.pyl-s{animation:none}}`;
  const SVG={
    ig:'<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" style="fill:currentColor;stroke:none"/></svg>',
    tt:'<svg viewBox="0 0 24 24"><path d="M16.6 2h-3.3v13.4a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.2a6.3 6.3 0 1 0 5.3 6.2V8.6a7.6 7.6 0 0 0 4.4 1.4V6.7a4.4 4.4 0 0 1-4.4-4.4z"/></svg>',
    share:'<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;width:20px;height:20px"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/></svg>',
    dl:'<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;width:20px;height:20px"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/></svg>',
    wa:'<svg viewBox="0 0 24 24"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41"/></svg>',
    x:'<svg viewBox="0 0 24 24"><path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.63 7.58H.48l8.6-9.83L0 1.15h7.59l5.24 6.93zm-1.29 19.5h2.04L6.48 3.24H4.3z"/></svg>',
    fb:'<svg viewBox="0 0 24 24"><path d="M9.1 23.7v-8h-2.7v-4h2.7V9.9c0-4.4 2-6.5 6.3-6.5.8 0 2.2.2 2.8.3v3.6h-1.5c-1.5 0-2.1.6-2.1 2.1v2.3h3.5l-.6 4H14.6v8.1A12 12 0 1 0 9.1 23.7"/></svg>',
    tg:'<svg viewBox="0 0 24 24"><path d="M11.94 0A12 12 0 1 0 24 12 12 12 0 0 0 11.94 0m4.96 7.22c.1 0 .32.02.46.14.12.1.15.23.17.33.01.06.03.2.01.31-.18 1.9-.96 6.5-1.36 8.63-.17.9-.5 1.2-.82 1.23-.7.07-1.22-.46-1.9-.9-1.05-.7-1.64-1.13-2.66-1.8-1.18-.78-.42-1.2.26-1.9.18-.18 3.25-2.98 3.31-3.23.01-.03.01-.15-.06-.21s-.17-.04-.25-.02c-.1.02-1.79 1.14-5.06 3.35-.48.33-.91.49-1.3.48-.43-.01-1.25-.24-1.86-.44-.75-.24-1.35-.37-1.3-.79.03-.21.32-.43.89-.66 3.5-1.52 5.83-2.53 6.99-3.02 3.33-1.38 4.02-1.62 4.48-1.63"/></svg>',
    link:'<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
  };
  function mount(){
    if(root) return;
    const st=document.createElement("style"); st.textContent=CSS; document.head.appendChild(st);
    root=document.createElement("div"); root.className="pyl"; root.setAttribute("role","dialog"); root.setAttribute("aria-modal","true");
    root.innerHTML='<div class="pyl-s"></div>'; document.body.appendChild(root);
    root.addEventListener("click",onClick);
    document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&root.classList.contains("on")) close(); });
  }
  function canFiles(f){ try{ return !!(navigator.canShare&&navigator.canShare({files:[f]})); }catch(e){ return false; } }
  function shareText(){ return (data&&data.text)||C.invite; }
  function links(text){
    const u=encodeURIComponent(C.url), t=encodeURIComponent(text), tu=encodeURIComponent(text+" "+C.url);
    return [
      ["wa","WhatsApp","#25D366","https://wa.me/?text="+tu],
      ["ig","Instagram","linear-gradient(45deg,#F9CE34,#EE2A7B 50%,#6228D7)",""],
      ["tt","TikTok","#111111",""],
      ["fb","Facebook","#1877F2","https://www.facebook.com/sharer/sharer.php?u="+u],
      ["x","X","#111111","https://twitter.com/intent/tweet?text="+t+"&url="+u],
      ["tg","Telegram","#26A5E4","https://t.me/share/url?url="+u+"&text="+t]
    ].map(([k,l,col,href])=>href?`<a href="${href}" target="_blank" rel="noopener"><i style="background:${col}">${SVG[k]}</i>${l}</a>`:`<button data-p="${k}"><i style="background:${col}">${SVG[k]}</i>${l}</button>`).join("")
      +`<button data-p="copy"><i style="background:var(--accent,#333);color:var(--accent-ink,#fff)">${SVG.link}</i>Kopyala</button>`;
  }
  function sheet(inner){ mount(); root.firstChild.innerHTML=inner; root.classList.add("on"); root.firstChild.scrollTop=0; }
  function render(){
    const story=fmt==="story";
    sheet(`<div class="pyl-h"><b>${esc(data.heading||"Başarını paylaş")}</b><button class="pyl-x" data-p="close" aria-label="Kapat">×</button></div>
      <div class="pyl-seg">${Object.entries(FORMATS).map(([k,v])=>`<button class="${k===fmt?"on":""}" data-p="fmt" data-f="${k}">${v[2]} ${k==="story"?"9:16":"4:5"}</button>`).join("")}</div>
      <div class="pyl-pv" id="pylPv"><span>Kart hazırlanıyor…</span></div>
      <button class="pyl-main" data-p="share" id="pylMain" disabled>${SVG.share} Paylaş</button>
      <div class="pyl-net">${links(shareText())}</div>
      <p class="pyl-say" hidden></p>
      <p class="pyl-tip">${story?"Instagram için: <b>Paylaş</b>'a dokunup Instagram → Hikâye'yi seç. Açılmazsa görseli indirip hikâyene ekle.":"Instagram gönderisi, Facebook veya LinkedIn için bu 4:5 kartı kullan."}</p>`);
    build();
  }
  async function build(){
    const my=++busy; file=null;
    await fontsReady(); if(my!==busy) return;
    const cv=draw(data,fmt);
    cv.toBlob(b=>{
      if(my!==busy||!b) return;
      file=new File([b],(C.slug||"basari")+"-"+fmt+".png",{type:"image/png"});
      const pv=$("#pylPv"); if(!pv) return;
      const img=new Image(); img.alt="Paylaşılacak başarı kartı"; img.src=URL.createObjectURL(b); img.onload=()=>setTimeout(()=>URL.revokeObjectURL(img.src),30000);
      pv.innerHTML=""; pv.appendChild(img);
      const m=$("#pylMain"); m.disabled=false; m.innerHTML=canFiles(file)? SVG.share+" Paylaş" : SVG.dl+" Görseli indir";
    },"image/png");
  }
  function download(){
    if(!file) return;
    const a=document.createElement("a"); a.href=URL.createObjectURL(file); a.download=file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),4000); note("Görsel indirildi ✓");
  }
  async function shareNow(){
    if(!file) return;
    if(canFiles(file)){
      try{ await navigator.share({files:[file],title:C.name,text:shareText()+" "+C.url}); count("image"); }
      catch(e){ if(e&&e.name!=="AbortError") download(); }
    } else { download(); count("download"); }
  }
  async function copy(){
    const t=shareText()+" "+C.url;
    try{ await navigator.clipboard.writeText(t); note("Bağlantı kopyalandı ✓"); }
    catch(e){ const ta=document.createElement("textarea"); ta.value=t; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); note("Bağlantı kopyalandı ✓"); }catch(_){} ta.remove(); }
    count("copy");
  }
  function note(m){ const n=document.createElement("div"); n.className="pyl-ok"; n.textContent=m; document.body.appendChild(n); setTimeout(()=>n.remove(),2200); }
  function count(kind){ try{ const k="paylas-sayac", o=JSON.parse(localStorage.getItem(k)||"{}"); o[kind]=(o[kind]||0)+1; localStorage.setItem(k,JSON.stringify(o)); }catch(e){} if(C.onShare) try{ C.onShare(kind); }catch(e){} }
  function close(){ busy++; root&&root.classList.remove("on"); }
  function onClick(e){
    if(e.target===root){ close(); return; }
    const a=e.target.closest("a[href]"); if(a){ count("link"); return; }
    const b=e.target.closest("[data-p]"); if(!b) return;
    const p=b.dataset.p;
    if(p==="close") close();
    else if(p==="fmt"){ fmt=b.dataset.f; try{ localStorage.setItem("paylas-format",fmt); }catch(_){} render(); }
    else if(p==="share") shareNow();
    else if(p==="copy") copy();
    else if(p==="ig"||p==="tt") social(p);
    else if(p==="invite-native") nativeLink();
  }
  function social(p){
    const app=p==="ig"?"Instagram":"TikTok", t=shareText()+" "+C.url, say=root.querySelector(".pyl-say");
    const tell=h=>{ if(say){ say.innerHTML=h; say.hidden=false; } };
    if(file&&canFiles(file)){ navigator.share({files:[file]}).catch(()=>{}); count("image"); tell(`Açılan listeden <b>${app}</b>'u seç. Açıklamaya yapıştırman için metin panoya kopyalanıyor.`); }
    else if(file){ download(); tell(`Görsel indirildi. <b>${app}</b>'u aç, ${p==="ig"?"hikâye ya da gönderi":"yeni gönderi"} oluştur ve galeriden seç. Metin panoya kopyalandı.`); }
    else tell(`Bağlantı panoya kopyalandı. <b>${app}</b>'da ${p==="ig"?"hikâyene <b>Bağlantı</b> çıkartması ekleyip":"video açıklamasına ya da biyografine"} yapıştırabilirsin.`);
    try{ navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{}); }catch(e){}
  }
  async function nativeLink(){
    if(navigator.share){ try{ await navigator.share({title:C.name,text:C.invite,url:C.url}); count("invite"); }catch(e){} }
    else copy();
  }

  window.Paylas={
    init(cfg){ C=Object.assign({invite:"",pitch:"",logo:"★",slug:"basari"},cfg); },
    owner,
    open(d){ data=Object.assign({},d); data.who=d.name?owner(d.name)+" başarısı":""; render(); },
    invite(){
      data={text:C.invite}; busy++; file=null;
      sheet(`<div class="pyl-h"><b>Arkadaşına öner</b><button class="pyl-x" data-p="close" aria-label="Kapat">×</button></div>
        <p style="color:var(--muted,#666);margin:-4px 0 14px;font-size:15px">${esc(C.name)} sana iyi geliyorsa, bir arkadaşın da faydalanabilir. Ücretsiz, reklamsız, üyeliksiz.</p>
        <button class="pyl-main" data-p="invite-native">${SVG.share} Bağlantıyı paylaş</button>
        <div class="pyl-net">${links(C.invite)}</div>
        <p class="pyl-say" hidden></p>`);
    },
    draw, close
  };
})();
