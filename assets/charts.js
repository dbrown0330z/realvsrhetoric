/* Real vs. Rhetoric — shared chart + theme helpers.
   Load at the end of <body>: <script src="../../assets/charts.js"></script>
   Then call GA.* from a page script. All charts are plain HTML, so they reflow on phones
   and pick up light/dark colours from rvr.css automatically.

   Row format for bars:  {label, value, tone, text}
     tone: "a" (teal, the subject / positive), "c" (amber, the focus / concern), "" (grey baseline)
     text: optional display text; otherwise fmt(value) is used.
   Colours for waffle/stack: pass CSS tokens like "var(--teal)" — never raw hex.
   Other helpers: GA.columns (skyline of many items with reference lines), GA.dots (rank strip),
   GA.diverge (bars either side of zero), GA.grid (items × categories heat grid), GA.splits (100% split bars against a 50–50 line). Each topic's hero and part openers should use the
   strongest of these for the one picture that tells that part's story. */
(function(){
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const el=x=>typeof x==="string"?document.getElementById(x):x;

  /* ---- Theme: system default, toggle overrides, choice remembered ---- */
  const KEY="ga-theme";
  const sun='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  function current(){
    const set=document.documentElement.dataset.theme;
    if(set==="light"||set==="dark")return set;
    return matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
  }
  function paint(btn){
    const dark=current()==="dark";
    btn.innerHTML=(dark?sun:moon)+'<span class="lbl">'+(dark?"Light":"Dark")+"</span>";
    btn.setAttribute("aria-label","Switch to "+(dark?"light":"dark")+" mode");
  }
  function themeToggle(){
    document.querySelectorAll(".theme-toggle").forEach(btn=>{
      paint(btn);
      btn.addEventListener("click",()=>{
        const next=current()==="dark"?"light":"dark";
        document.documentElement.dataset.theme=next;
        try{localStorage.setItem(KEY,next)}catch(e){}
        document.querySelectorAll(".theme-toggle").forEach(paint);
      });
    });
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>document.querySelectorAll(".theme-toggle").forEach(paint));
  }

  /* ---- Topics dropdown in the site nav: one open at a time, closes on outside click or Escape ---- */
  function navDrop(){
    const ds=[...document.querySelectorAll(".navdrop")];
    if(!ds.length)return;
    document.addEventListener("click",e=>ds.forEach(d=>{if(d.open&&!d.contains(e.target))d.open=false}));
    document.addEventListener("keydown",e=>{if(e.key==="Escape")ds.forEach(d=>{if(d.open){d.open=false;d.querySelector("summary").focus()}})});
  }

  /* ---- Share menu: fills each .share-slot (topic page heroes). Copy link, email (opens the reader's own mail app), and the device share sheet where supported ---- */
  function share(){
    const icon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
    document.querySelectorAll(".share-slot").forEach(slot=>{
      if(slot.querySelector(".share"))return;
      const url=location.origin+location.pathname, title=document.title;
      const desc=(document.querySelector('meta[name="description"]')||{}).content||"";
      const body=(desc?desc+"\n\n":"")+url+"\n\nFrom Real vs. Rhetoric: data on divisive topics, every figure footnoted.";
      const mail="mailto:?subject="+encodeURIComponent(title)+"&body="+encodeURIComponent(body);
      const wrap=document.createElement("div");wrap.className="share";
      wrap.innerHTML='<button class="share-btn" type="button" aria-haspopup="true" aria-expanded="false">'+icon+'<span class="lbl">Share this topic</span></button>'+
        '<div class="share-menu" role="menu" hidden>'+
        '<button type="button" role="menuitem" data-act="copy">Copy link</button>'+
        '<a role="menuitem" href="'+esc(mail)+'">Send by email</a>'+
        (navigator.share?'<button type="button" role="menuitem" data-act="native">More options…</button>':"")+
        '</div>';
      slot.append(wrap);
      const btn=wrap.querySelector(".share-btn"), menu=wrap.querySelector(".share-menu");
      btn.setAttribute("aria-label","Share this page");
      const open=v=>{menu.hidden=!v;btn.setAttribute("aria-expanded",v)};
      btn.addEventListener("click",e=>{e.stopPropagation();open(menu.hidden)});
      document.addEventListener("click",e=>{if(!wrap.contains(e.target))open(false)});
      wrap.addEventListener("keydown",e=>{if(e.key==="Escape"){open(false);btn.focus()}});
      menu.addEventListener("click",async e=>{
        const t=e.target.closest("[data-act]");if(!t)return;
        if(t.dataset.act==="copy"){
          let ok=false;
          try{await navigator.clipboard.writeText(url);ok=true}catch(err){
            const ta=document.createElement("textarea");ta.value=url;document.body.append(ta);ta.select();
            try{ok=document.execCommand("copy")}catch(e2){}ta.remove();}
          t.textContent=ok?"Link copied ✓":url;
          setTimeout(()=>{t.textContent="Copy link";open(false)},1600);
        }else if(t.dataset.act==="native"){
          open(false);try{await navigator.share({title,text:desc,url})}catch(err){}
        }
      });
    });
  }

  /* ---- Choropleth map from assets/maps.js (load it before charts.js on pages that use maps).
     key: "world" | "us". values: {name: number} (names as in maps.js). opts: {buckets:[{max, color, label}], fmt, unit, legend: id, mark: {name: true} outlined, noData: label} ---- */
  function map(target,key,values,opts={}){ /* opts: {buckets:[{max,color,label}], legend, noData, base (fill for places without a value), mark, unit, fmt} */
    const M=(window.GA_MAPS||{})[key];if(!M)return;
    const b=opts.buckets||[], fmt=opts.fmt||(v=>v), pick=v=>b.find(x=>v<=x.max)||b[b.length-1];
    const paths=Object.entries(M.d).map(([n,d])=>{
      const v=values[n], has=v!=null, bk=has?pick(v):null;
      return `<path d="${d}" style="fill:${has?bk.color:opts.base||"var(--rule)"}" class="${opts.mark&&opts.mark[n]?"mk":""}"><title>${esc(n)}: ${has?esc(fmt(v))+(opts.unit||""):"no data"}</title></path>`;
    }).join("");
    el(target).innerHTML=`<svg viewBox="0 0 ${M.w} ${M.h}" role="presentation">${paths}</svg>`;
    if(opts.legend)el(opts.legend).innerHTML=b.map(x=>`<li><span class="sw" style="background:${x.color}"></span>${esc(x.label)}</li>`).join("")+(opts.noData?`<li><span class="sw" style="background:var(--rule)"></span>${esc(opts.noData)}</li>`:"");
  }

  /* ---- Treemap: area = value. items: {label, value, color, text, sub}. Squarified into a box; labels show when the block is big enough ---- */
  function treemap(target,items,opts={}){ /* opts: {aspect, slice: one row of columns in the given order instead of squarified} */
    const W=100,H=opts.aspect?100/opts.aspect:100, tot=items.reduce((a,i)=>a+i.value,0);
    const list=items.filter(i=>i.value>0).map(i=>({...i,a:i.value/tot*W*H})).sort((x,y)=>y.a-x.a);
    const out=[];let x=0,y=0,w=W,h=H,row=[];
    const worst=(r,side)=>{const s=r.reduce((a,i)=>a+i.a,0),mx=Math.max(...r.map(i=>i.a)),mn=Math.min(...r.map(i=>i.a));return Math.max(side*side*mx/(s*s),(s*s)/(side*side*mn))};
    const lay=r=>{const s=r.reduce((a,i)=>a+i.a,0);
      if(w>=h){const cw=s/h;let cy=y;r.forEach(i=>{const ch=i.a/cw;out.push({...i,x,y:cy,w:cw,h:ch});cy+=ch});x+=cw;w-=cw}
      else{const rh=s/w;let cx=x;r.forEach(i=>{const cw=i.a/rh;out.push({...i,x:cx,y,w:cw,h:rh});cx+=cw});y+=rh;h-=rh}};
    if(opts.slice){let cx=0;items.filter(i=>i.value>0).forEach(i=>{const cw=i.value/tot*W;out.push({...i,x:cx,y:0,w:cw,h:H});cx+=cw})}
    else{list.forEach(i=>{const side=Math.min(w,h);if(!row.length||worst([...row,i],side)<=worst(row,side))row.push(i);else{lay(row);row=[i]}});
    if(row.length)lay(row);}
    el(target).innerHTML=out.map(r=>{const hp=r.h/H*100,big=r.w>16&&hp>14,mid=!big&&r.w>4&&hp>6;
      return `<div class="tm-cell${mid?" sm":""}" style="left:${r.x}%;top:${hp?r.y/H*100:0}%;width:${r.w}%;height:${hp}%;background:${r.color}" title="${esc(r.label)}: ${esc(r.text??r.value)}">${big?`<b>${esc(r.text??r.value)}</b><span>${esc(r.label)}</span>`:mid?`<b>${esc(r.text??r.value)}</b>`:""}</div>`}).join("");
    el(target).style.aspectRatio=opts.aspect||1;
    return out.map(r=>({...r,y:r.y/H*100,h:r.h/H*100}));
  }

  /* ---- Donut (CSS .ring, in .ring-row beside a .klist): share of a whole. items: {label, value, color, text, on (text colour token, default ink)}.
     opts: {center: big middle number, sub: line under it}. Segment numbers sit on the ring ---- */
  function donut(target,items,opts={}){
    const tot=items.reduce((a,i)=>a+i.value,0),R=40,SW=18;let acc=0;
    const segs=items.map(i=>{const f=i.value/tot,a0=acc;acc+=f;const mid=(a0+f/2)*2*Math.PI-Math.PI/2;
      return `<circle r="${R}" cx="50" cy="50" pathLength="100" stroke="${i.color}" stroke-width="${SW}" stroke-dasharray="${(f*100-.6).toFixed(2)} ${(100-f*100+.6).toFixed(2)}" stroke-dashoffset="${(-a0*100).toFixed(2)}" transform="rotate(-90 50 50)"><title>${esc(i.label)}: ${esc(i.text??i.value)}</title></circle>`+
        (f>.06?`<text x="${(50+R*Math.cos(mid)).toFixed(2)}" y="${(50+R*Math.sin(mid)).toFixed(2)}" class="dn-n" style="fill:${i.on||"var(--ink)"}">${esc(i.text??i.value)}</text>`:"")}).join("");
    el(target).innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">${segs}${opts.center?`<text x="50" y="${opts.sub?49:53}" class="dn-c">${esc(opts.center)}</text>`:""}${opts.sub?`<text x="50" y="59" class="dn-s">${esc(opts.sub)}</text>`:""}</svg>`;
  }

  /* ---- Zoom funnel joining a treemap's highlighted cells (items with zoom:true) to the chart below,
     showing the second chart is a close-up of that slice. cells: GA.treemap()'s return value ---- */
  function zoom(target,cells,label){
    const z=cells.filter(c=>c.zoom);if(!z.length)return;
    const x0=Math.min(...z.map(c=>c.x)),x1=Math.max(...z.map(c=>c.x+c.w));
    el(target).innerHTML=`<svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><polygon points="${x0},0 ${x1},0 100,10 0,10"/></svg>${label?`<span>${esc(label)}</span>`:""}`;
  }

  /* ---- Nested squares: area = value, all anchored bottom-left, largest first, to show scale at a glance
     (e.g. 640,000 guns vs. 79 million). items: {label, value, color, text, outline:true for a dashed frame} ---- */
  function area(target,items){
    const max=Math.max(...items.map(i=>i.value));
    const sorted=[...items].sort((a,b)=>b.value-a.value);
    el(target).innerHTML=`<div class="area-fig"><div class="area-box">${sorted.map(i=>{const w=Math.sqrt(i.value/max)*100;
      return `<div class="ar-sq${i.outline?" ol":""}" style="width:${w}%;height:${w}%;${i.outline?"":`background:${i.color}`}" title="${esc(i.label)}: ${esc(i.text??i.value)}"></div>`}).join("")}</div>
      <ul class="ar-key">${items.map(i=>`<li><span class="sw${i.outline?" ol":""}" style="${i.outline?"":`background:${i.color}`}"></span><b>${esc(i.text??i.value)}</b> ${esc(i.label)}</li>`).join("")}</ul></div>`;
  }

  /* ---- Ripple: one event at the centre, its effects as widening half-rings, each tagged on its ring (innermost first).
     center: label; rings: [{big, text}] ---- */
  function ripple(target,center,rings){
    const n=rings.length, W=360, R=W/2, step=R/(n+1), cy=R+16, H=cy+18;
    const arcs=[];
    for(let k=n+1;k>=1;k--){const r=step*k;
      arcs.push(`<path class="rp-ring r${k-1}" d="M${R-r},${cy} A${r},${r} 0 0 1 ${R+r},${cy}"/>`);}
    const tags=rings.map((g,i)=>{const y=cy-step*(i+2);
      return `<g class="rp-tag"><text class="rp-big" x="${R}" y="${y-1}" text-anchor="middle">${esc(g.big)}</text><text class="rp-t" x="${R}" y="${y+9}" text-anchor="middle">${esc(g.text)}</text></g>`;}).join("");
    el(target).innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="presentation">${arcs.join("")}<line class="rp-base" x1="0" x2="${W}" y1="${cy}" y2="${cy}"/><circle class="rp-dot" cx="${R}" cy="${cy}" r="5"/><text class="rp-c" x="${R}" y="${cy+15}" text-anchor="middle">${esc(center)}</text>${tags}</svg>`;
    el(target).querySelectorAll(".rp-tag").forEach(g=>{const b=g.getBBox(),pad=4;
      const r=document.createElementNS("http://www.w3.org/2000/svg","rect");
      r.setAttribute("class","rp-pill");r.setAttribute("x",b.x-pad*1.6);r.setAttribute("y",b.y-pad*0.6);r.setAttribute("width",b.width+pad*3.2);r.setAttribute("height",b.height+pad*1.2);r.setAttribute("rx",(b.height+pad*1.2)/2);
      g.insertBefore(r,g.firstChild);});
  }

  /* ---- Sortable tables: click a header of table.sortable to sort by that column (cells' data-sort, else text) ---- */
  function sortable(){
    document.querySelectorAll("table.sortable").forEach(t=>{
      t.querySelectorAll("thead tr:first-child th").forEach((th,i)=>{
        const b=document.createElement("button");b.type="button";b.innerHTML=th.innerHTML;th.innerHTML="";th.appendChild(b);
        b.addEventListener("click",e=>{if(e.target.closest("a"))return;
          const asc=th.getAttribute("aria-sort")==="descending";
          t.querySelectorAll("thead th").forEach(x=>x.removeAttribute("aria-sort"));th.setAttribute("aria-sort",asc?"ascending":"descending");
          const val=td=>{const v=td.dataset.sort??td.textContent.trim();return isNaN(parseFloat(v))?v:parseFloat(v)};
          const body=t.tBodies[0],rows=[...body.rows];
          rows.sort((a,c)=>{const x=val(a.cells[i]),y=val(c.cells[i]);const d=typeof x==="number"&&typeof y==="number"?x-y:String(x).localeCompare(String(y));return asc?d:-d});
          rows.forEach(r=>body.appendChild(r));
        });
      });
    });
  }

  /* ---- Horizontal bars on one scale.
     rows: {label, value, tone ("a"|"c"|""), text, marks:[{value, tone ("o"|"v"|…), label}] dots on the same scale, e.g. subgroup values}  opts: {max, fmt, lines:[{value, label}]} — lines draw dashed reference markers ---- */
  function bars(target,rows,opts={}){
    const max=opts.max??Math.max(...rows.map(r=>r.value));
    const fmt=opts.fmt??(v=>v.toLocaleString());
    const lines=opts.lines||[], pos=v=>Math.min(v/max*100,100);
    const refs=lines.map(l=>`<span class="ref" style="left:${pos(l.value)}%"></span>`).join("");
    const head=lines.length?`<div class="bar bar-ref"><span></span><div class="t-ref">${lines.map(l=>`<em class="${pos(l.value)<15?"l":pos(l.value)>85?"r":""}" style="left:${pos(l.value)}%">${esc(l.label)}</em>`).join("")}</div><b></b></div>`:"";
    el(target).innerHTML=head+rows.map(r=>
      `<div class="bar${r.tag?" tagged":""}"><span>${r.tag?`<em class="bar-tag">${esc(r.tag)}</em>`:""}${esc(r.label)}</span><div class="t"><i class="${r.tone||""}${r.tag?" hatch":""}" style="width:${Math.max(pos(r.value),.4)}%"></i>${refs}${(r.marks||[]).map(m=>`<span class="mk ${m.tone||""}" style="left:${pos(m.value)}%" title="${esc(m.label||"")}: ${esc(m.value)}"></span>`).join("")}</div><b>${esc(r.text??fmt(r.value))}</b></div>`
    ).join("");
  }

  /* ---- 100-square waffle with legend. groups: {label, pct, squares, color} ---- */
  function waffle(target,legendTarget,groups){
    el(target).innerHTML=groups.map(g=>`<i style="background:${g.color}" title="${esc(g.label)}"></i>`.repeat(g.squares)).join("");
    if(legendTarget)el(legendTarget).innerHTML=groups.map(g=>
      `<div><span class="sw" style="background:${g.color}"></span><span>${esc(g.label)}</span><b>~${esc(g.pct)}%</b></div>`).join("");
  }

  /* ---- Single stacked bar with key. segs: {label, value, color, unit, tip (i tooltip on the key label)} ---- */
  /* opts: {inline: show each segment's value inside it when wide enough (min %, default 7), lines:[{value, label}] dashed markers at a % of the bar} */
  function stack(target,keyTarget,segs,opts={}){
    const tot=segs.reduce((a,s)=>a+s.value,0), min=opts.inline===true?7:opts.inline;
    const refs=(opts.lines||[]).map(l=>`<span class="sb-ref" style="left:${l.value/tot*100}%"></span>`).join("");
    el(target).innerHTML=segs.map(s=>`<i style="background:${s.color};flex:${s.value}" title="${esc(s.label)}: ${esc(s.value)}${esc(s.unit||"")}">${min&&s.value/tot*100>=min?`<em>${esc(s.text??s.value+(s.unit||""))}</em>`:""}</i>`).join("")+refs;
    if(keyTarget)el(keyTarget).innerHTML=segs.map(s=>
      `<li><span class="sw" style="background:${s.color}"></span>${tipLabel(s.label,s.tip)}<b>${esc(s.text??s.value+(s.unit||""))}</b></li>`).join("");
  }


  /* ---- Column "skyline": one column per item, optional reference lines and y ticks.
     rows: {label, value, tone ("a"|"c"|""), tag}  — tag: short text shown under that column (use for 2–5 columns only)
     opts: {max, fmt, ticks:[values], lines:[{value, label}]} ---- */
  function columns(target,rows,opts={}){
    const max=opts.max??Math.max(...rows.map(r=>r.value));
    const fmt=opts.fmt??(v=>v.toLocaleString());
    const pct=v=>Math.min(v/max*100,100);
    const n=rows.length;
    const ticks=(opts.ticks||[]).map(t=>`<span class="tick" style="bottom:${pct(t)}%"><em>${esc(fmt(t))}</em></span>`).join("");
    const lines=(opts.lines||[]).map(l=>`<span class="ref" style="bottom:${pct(l.value)}%"><em>${esc(l.label)}</em></span>`).join("");
    const cols=rows.map(r=>`<i class="${r.tone||""}" style="height:${Math.max(pct(r.value),.5)}%" title="${esc(r.label)}: ${esc(fmt(r.value))}"></i>`).join("");
    const tags=rows.map((r,i)=>r.tag?`<span style="grid-column:${i+1};justify-self:${i<2?"start":i>n-3?"end":"center"}" class="${r.tone||""}">${esc(r.tag)}</span>`:"").join("");
    el(target).innerHTML=`<div class="cols-plot">${ticks}<div class="cols-bars" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${cols}</div>${lines}</div><div class="cols-x" style="grid-template-columns:repeat(${n},minmax(0,1fr))">${tags}</div>`;
  }

  /* ---- Rank strip: one row per item, a dot placed on a 1..N scale, optional shaded band.
     rows: {label, value (rank), tone, text, alt, altText}  opts: {min:1, max:30, band:[from,to], bandLabel, axis:[left, right], marker:"star"}
     alt adds a second, open-circle marker on the same row (e.g. the runner-up); marker:"star" draws the main marker as a star ---- */
  function dots(target,rows,opts={}){
    const lo=opts.min??1, hi=opts.max??30, pos=v=>(v-lo)/(hi-lo)*100;
    const band=opts.band?`<b class="band-sh" style="left:0;width:${pos(opts.band[1]+.5)}%"></b>`:"";
    const mk=opts.marker==="star"?" star":"";
    const body=rows.map(r=>{
      const alt=r.alt!=null?`<i class="ring" style="left:${pos(r.alt)}%" title="${esc(r.altText||"")}"></i>`:"";
      const txt=r.alt!=null?`<b class="${r.tone||""}"><span>★ ${esc(r.text??r.value)}</span><span class="o">○ ${esc(r.altText??r.alt)}</span></b>`:`<b class="${r.tone||""}">${esc(r.text??r.value)}</b>`;
      return `<div class="dot"><span>${esc(r.label)}</span><div class="t">${band}${alt}<i class="${(r.tone||"")+mk}" style="left:${pos(r.value)}%" title="${esc(r.text||"")}: ${esc(r.value)}"></i></div>${txt}</div>`;
    }).join("");
    const ax=opts.axis?`<div class="dot dot-ax"><span></span><div class="t-ax"><em>${esc(opts.axis[0])}</em>${opts.bandLabel?`<em class="mid" style="left:${pos(opts.band[1]+.5)/2}%">${esc(opts.bandLabel)}</em>`:""}<em>${esc(opts.axis[1])}</em></div><b></b></div>`:"";
    el(target).innerHTML=body+ax;
  }

  /* ---- Two-way bars around zero. Positive values grow right (tone c), negative grow left (tone a).
     rows: {label, value, text, tip (short explainer shown on hover/tap of the label), segs:[{value,color,label}] (split the bar into coloured parts, e.g. to tie it to a GA.stack breakdown below)}
     or {group:"Heading", sub:"short total"} for a group  opts: {max, fmt, left, right, pos, neg, side (true: group headings in a column left of their rows)} (left/right: captions for each direction;
     pos/neg: tone for each side, default pos "c" amber, neg "a" teal; set pos:"a", neg:"c" when the right side is the favourable one) ---- */
  function diverge(target,rows,opts={}){
    const vals=rows.filter(r=>!r.group).map(r=>Math.abs(r.value));
    const max=opts.max??Math.max(...vals);
    const fmt=opts.fmt??(v=>(v>0?"+":v<0?"−":"")+Math.abs(v));
    const head=(opts.left||opts.right)?`<div class="dv dv-head"><span></span><div class="t"><em>← ${esc(opts.left||"")}</em><em>${esc(opts.right||"")} →</em></div><b></b></div>`:"";
    const row=r=>{
      const w=Math.abs(r.value)/max*50, side=r.value>=0?`left:50%`:`right:50%`;
      const fill=r.segs?r.segs.map(g=>`<span style="flex:${g.value};background:${g.color}"${g.label?` title="${esc(g.label)}"`:""}></span>`).join(""):"";
      return `<div class="dv">${tipLabel(r.label,r.tip)}<div class="t"><i class="${r.value>=0?(opts.pos||"c")+" pos":(opts.neg||"a")+" neg"}${r.segs?" segs":""}" style="${side};width:${Math.max(w,.4)}%">${fill}</i></div><b>${esc(r.text??fmt(r.value))}</b></div>`;
    };
    if(!opts.side){
      el(target).innerHTML=head+rows.map(r=>r.group?`<div class="dv-group">${esc(r.group)}${r.sub?` · ${esc(r.sub)}`:""}</div>`:row(r)).join("");
      return;
    }
    /* side:true — group headings sit in a column to the left of their rows */
    const secs=[];
    rows.forEach(r=>{ if(r.group||!secs.length)secs.push({g:r.group?r:null,rows:[]}); if(!r.group)secs.at(-1).rows.push(r); });
    el(target).classList.add("side");
    el(target).innerHTML=(head?`<div class="dv-sec dv-sec-head"><span></span><div>${head}</div></div>`:"")+secs.map(s=>
      `<div class="dv-sec"><div class="dv-side">${s.g?`<b>${esc(s.g.group)}</b>${s.g.sub?`<small>${esc(s.g.sub)}</small>`:""}`:""}</div><div class="dv-rows">${s.rows.map(row).join("")}</div></div>`).join("");
  }

  /* Label with an optional "i" tooltip (hover, or tap/focus on phones). Last word + icon never wrap apart. */
  function tipLabel(label,tip){
    if(!tip)return `<span>${esc(label)}</span>`;
    const lw=String(label).split(" "), last=lw.pop();
    return `<span class="has-tip" tabindex="0">${lw.length?esc(lw.join(" "))+" ":""}<span class="nw">${esc(last)} <i class="tip-i" aria-hidden="true">i</i></span><em class="tip" role="tooltip">${esc(tip)}</em></span>`;
  }

  /* ---- Heat grid: rows of items × columns of categories, each cell shaded by tier.
     rows: {label, sub, cells:[numbers], total} or {group:"Heading"} for a divider row
     opts: {cols:[names], tone:v=>"a"|"c"|"", totalLabel, show (print each value in its cell, e.g. a rank)} ---- */
  function grid(target,rows,opts={}){
    const cols=opts.cols||[], n=cols.length, tone=opts.tone||(()=>"");
    const tpl=`style="grid-template-columns:var(--hgl) repeat(${n},minmax(0,1fr))${opts.totalLabel?" 3.2em":""}"`;
    const head=`<div class="hg-row hg-head" ${tpl}><span></span>${cols.map(c=>`<em>${esc(c)}</em>`).join("")}${opts.totalLabel?`<em>${esc(opts.totalLabel)}</em>`:""}</div>`;
    el(target).innerHTML=head+rows.map(r=>r.group?`<div class="hg-group">${esc(r.group)}</div>`:
      `<div class="hg-row" ${tpl}><span>${esc(r.label)}${r.sub?` <small>${esc(r.sub)}</small>`:""}</span>${r.cells.map((v,i)=>`<i class="${tone(v)}${opts.show?" n":""}" title="${esc(cols[i])}: ${esc(v)}">${opts.show&&v!=null?esc(v):""}</i>`).join("")}${r.total!=null?`<b>${esc(r.total)}</b>`:""}</div>`).join("");
  }

  /* ---- Split bars: each row is a 100% bar divided between two groups, with a dashed 50% line.
     rows: {label, value} (value = group A's %, shown in tone c on the left; the rest is group B in grey)
     opts: {a, b} names for the two groups, shown as a key ---- */
  function splits(target,rows,opts={}){
    const key=(opts.a||opts.b)?`<ul class="mixkey sp-key"><li><span class="sw c"></span> ${esc(opts.a||"")}</li><li><span class="sw g"></span> ${esc(opts.b||"")}</li><li>Dashed line: an even 50–50 split</li></ul>`:"";
    el(target).innerHTML=key+rows.map(r=>`<div class="sp"><span>${esc(r.label)}</span><div class="sp-t"><i class="c" style="width:${r.value}%"><em>${esc(r.value)}%</em></i><i style="width:${100-r.value}%"><em>${esc(+(100-r.value).toFixed(1))}%</em></i></div></div>`).join("");
  }

  /* ---- Trend lines over time: one or more series on a shared year axis, a zero line, labelled points.
     series: {label, tone ("a"|"c"|"g"), pts:[[year, value], …], show:[indexes of points to label], labels:[text for each shown point]}
     opts: {xmin, xmax, ymin, ymax, fmt, xticks:[years]} — values below zero plot downward from the zero line ---- */
  function line(target,series,opts={}){ /* opts.bands:[{from,to,label}] shades a stretch of years, e.g. while a law was in force;
     opts.lines:[{value,label}] dashed reference levels (e.g. a 1.5°C goal); opts.stripes:true shades one stripe per point of the first series,
     teal below zero and amber above, deeper with size ("warming stripes"); tone "k" draws a series in ink, for use over stripes */
    const W=300,H=opts.h||110,L=4,R=40,T=opts.bands?24:10,B=18;
    const xs=series.flatMap(s=>s.pts.map(p=>p[0])), ys=series.flatMap(s=>s.pts.map(p=>p[1]));
    const x0=opts.xmin??Math.min(...xs), x1=opts.xmax??Math.max(...xs);
    const y0=opts.ymin??Math.min(0,...ys), y1=opts.ymax??Math.max(0,...ys);
    const fmt=opts.fmt??(v=>v);
    const X=v=>L+(v-x0)/(x1-x0)*(W-L-R), Y=v=>T+(y1-v)/(y1-y0)*(H-T-B);
    const ticks=(opts.xticks||[x0,x1]).map(t=>`<text class="ln-x" x="${X(t)}" y="${H-3}" text-anchor="${t===x0?"start":t===x1?"end":"middle"}">${esc(t)}</text>`).join("");
    const zero=`<line class="ln-zero" x1="${L}" x2="${W-R}" y1="${Y(0)}" y2="${Y(0)}"/>`
      +(opts.bands||[]).map(b=>`<rect class="ln-band" x="${X(b.from)}" y="${T}" width="${X(b.to)-X(b.from)}" height="${H-T-B}"/><text class="ln-bl" x="${(X(b.from)+X(b.to))/2}" y="${T-2}" text-anchor="middle">${esc(b.label)}</text>`).join("");
    let stripes="";
    if(opts.stripes&&series[0]){const p=series[0].pts, dx=(X(x1)-X(x0))/Math.max(p.length-1,1), m=Math.max(...p.map(q=>Math.abs(q[1])))||1;
      stripes=p.map(([x,y])=>`<rect class="ln-st ${y<0?"a":"c"}" x="${(X(x)-dx/2).toFixed(2)}" y="${T}" width="${(dx+.3).toFixed(2)}" height="${H-T-B}" style="opacity:${(.08+.85*Math.abs(y)/m).toFixed(2)}"><title>${esc(x)}: ${esc(fmt(y))}</title></rect>`).join("");}
    const refs=(opts.lines||[]).map(l=>`<line class="ln-ref" x1="${L}" x2="${W-R}" y1="${Y(l.value)}" y2="${Y(l.value)}"/><text class="ln-rl" x="${L+2}" y="${Y(l.value)-3}">${esc(l.label)}</text>`).join("");
    const body=series.map(s=>{
      const pts=s.pts.map(([x,y])=>`${X(x)},${Y(y)}`).join(" ");
      const show=s.show??[s.pts.length-1];
      const labels=show.map((i,k)=>{const [x,y]=s.pts[i];return `<circle class="ln-dot ${s.tone||""}" cx="${X(x)}" cy="${Y(y)}" r="3.5"/><text class="ln-v ${s.tone||""}" x="${X(x)+6}" y="${Y(y)+4}">${esc(s.labels?.[k]??fmt(y))}</text>`}).join("");
      return `<polyline class="ln ${s.tone||""}" points="${pts}"/>${labels}`;
    }).join("");
    el(target).innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="presentation">${stripes}${zero}${refs}${body}${ticks}</svg>`;
  }

  /* ---- Scatter: each item a dot placed by two measures (e.g. spending vs. life expectancy), with labels and dashed reference lines.
     pts: {label, x, y, tone ("a"|"c"|""), pos ("r"|"l"|"t"|"b": where the label sits, default "r")}
     opts: {xmin, xmax, ymin, ymax, xticks, yticks, xfmt, yfmt, xtitle, ytitle, lines:[{x or y: value, label}]} ---- */
  function scatter(target,pts,opts={}){
    const xs=pts.map(p=>p.x), ys=pts.map(p=>p.y);
    const x0=opts.xmin??Math.min(...xs), x1=opts.xmax??Math.max(...xs), y0=opts.ymin??Math.min(...ys), y1=opts.ymax??Math.max(...ys);
    const X=v=>(v-x0)/(x1-x0)*100, Y=v=>(v-y0)/(y1-y0)*100;
    const xf=opts.xfmt??(v=>v), yf=opts.yfmt??(v=>v);
    const yt=(opts.yticks||[]).map(t=>`<span class="sc-yt" style="bottom:${Y(t)}%"><em>${esc(yf(t))}</em></span>`).join("");
    const xt=(opts.xticks||[]).map(t=>`<span class="sc-xt" style="left:${X(t)}%"><em>${esc(xf(t))}</em></span>`).join("");
    const refs=(opts.lines||[]).map(l=>l.x!=null?`<span class="sc-ref x" style="left:${X(l.x)}%"><em>${esc(l.label)}</em></span>`:`<span class="sc-ref y" style="bottom:${Y(l.y)}%"><em>${esc(l.label)}</em></span>`).join("");
    const dots=pts.map(p=>`<i class="${p.tone||""} ${p.pos||"r"}" style="left:${X(p.x)}%;bottom:${Y(p.y)}%" title="${esc(p.label)}: ${esc(xf(p.x))}, ${esc(yf(p.y))}"><em>${esc(p.label)}</em></i>`).join("");
    el(target).innerHTML=`${opts.ytitle?`<p class="sc-ytitle">${esc(opts.ytitle)}</p>`:""}<div class="sc-plot">${yt}${xt}${refs}${dots}</div>${opts.xtitle?`<p class="sc-xtitle">${esc(opts.xtitle)}</p>`:""}`;
  }

  /* ---- Timeline: one track across years, split into coloured stretches, with labelled milestones below.
     segs: {from, to, tone ("a"|"c"|"g")}  marks: {at, label}  opts: {from, to} ---- */
  function timeline(target,segs,marks,opts={}){
    const a=opts.from, b=opts.to, pos=v=>(v-a)/(b-a)*100;
    const track=segs.map(s=>`<i class="${s.tone||""}" style="left:${pos(s.from)}%;width:${pos(s.to)-pos(s.from)}%"></i>`).join("");
    const ticks=marks.map(m=>`<b style="left:${pos(m.at)}%"></b>`).join("");
    const labels=marks.map(m=>{const p=pos(m.at);return `<em class="${p<50?"l":"r"}" style="${p<50?`left:${p}%`:`right:${100-p}%`}"><strong>${esc(m.at)}</strong> ${esc(m.label)}</em>`}).join("");
    el(target).innerHTML=`<div class="tl-track">${track}${ticks}</div><div class="tl-ends"><span>${esc(a)}</span><span>${esc(b)}</span></div><div class="tl-marks">${labels}</div>`;
  }

  /* ---- Width-weighted bars ("who is affected, and by how much"): each block's width is its group's share,
     its height the size of the change, up from a zero line for gains and down for losses.
     rows: {label, share (% of total), value, tone, text}  opts: {fmt, lines:[{value, label}]} ---- */
  function shares(target,rows,opts={}){
    const fmt=opts.fmt??(v=>(v>0?"+":v<0?"−":"")+Math.abs(v)+"%");
    const vals=rows.map(r=>r.value).concat((opts.lines||[]).map(l=>l.value));
    const hi=Math.max(0,...vals), lo=Math.min(0,...vals), span=hi-lo||1;
    const zero=hi/span*100;
    const blocks=rows.map(r=>{
      const h=Math.abs(r.value)/span*100, up=r.value>=0;
      return `<div class="sh-col" style="flex:${r.share}"><i class="${r.tone||(up?"a":"c")} ${up?"up":"down"}" style="${up?`bottom:${100-zero}%`:`top:${zero}%`};height:${h}%"><em>${esc(r.text??fmt(r.value))}</em></i></div>`;
    }).join("");
    const lines=(opts.lines||[]).map(l=>`<span class="ref" style="top:${(hi-l.value)/span*100}%"><em>${esc(l.label)}</em></span>`).join("");
    const labels=rows.map(r=>`<div style="flex:${r.share}"><b>${esc(r.label)}</b> <span>${esc(r.share)}% of workers</span></div>`).join("");
    el(target).innerHTML=`<div class="sh-plot"><b class="sh-zero" style="top:${zero}%"></b>${blocks}${lines}</div><div class="sh-x">${labels}</div>`;
  }

  /* ---- Paired bars ("butterfly"): one row per item, a left measure growing left and a right measure growing right,
     each on its own scale, with the label in the middle. Use to set two measures side by side (e.g. guns vs. deaths).
     rows: {label, l, r, hi (bold row), lt, rt (text overrides), tone ("g" to grey out the right bar)}
     opts: {left, right (captions), lmax, rmax, lfmt, rfmt} ---- */
  function pair(target,rows,opts={}){
    const lmax=opts.lmax??Math.max(...rows.map(r=>r.l)), rmax=opts.rmax??Math.max(...rows.map(r=>r.r));
    const lf=opts.lfmt??(v=>v.toLocaleString()), rf=opts.rfmt??(v=>v.toLocaleString());
    const w=(v,m)=>Math.max(Math.min(v/m*100,100),.6);
    const head=(opts.left||opts.right)?`<div class="pr pr-head"><em>${esc(opts.left||"")} ←</em><span></span><em>→ ${esc(opts.right||"")}</em></div>`:"";
    el(target).innerHTML=head+rows.map(r=>
      `<div class="pr${r.hi?" hi":""}"><div class="pt l"><b>${esc(r.lt??lf(r.l))}</b><div class="pk"><i class="${opts.ltone||"a"}" style="width:${w(r.l,lmax)}%"></i></div></div><span>${esc(r.label)}</span><div class="pt r"><div class="pk"><i class="${r.tone||opts.rtone||"c"}" style="width:${w(r.r,rmax)}%"></i></div><b>${esc(r.rt??rf(r.r))}</b></div></div>`
    ).join("");
  }

  /* ---- Carousel: a horizontal scroll-snap track of slides that advances on its own.
     Pauses on hover, focus, touch or a hidden tab; no auto-advance with prefers-reduced-motion. Dots jump to a slide.
     markup: .carousel#id > .car-track > .slide…, plus an empty .car-dots ---- */
  function carousel(target,opts={}){
    const root=el(target); if(!root)return;
    const track=root.querySelector(".car-track"), slides=[...track.children], dots=root.querySelector(".car-dots");
    if(slides.length<2){if(dots)dots.hidden=true;return;}
    let i=0, paused=false;
    const go=n=>{i=(n+slides.length)%slides.length;track.scrollTo({left:slides[i].offsetLeft-track.offsetLeft,behavior:"smooth"});};
    if(dots){dots.innerHTML=slides.map((s,n)=>`<button type="button" role="tab" aria-label="${esc(s.getAttribute("aria-label")||"Slide "+(n+1))}"></button>`).join("");
      [...dots.children].forEach((b,n)=>b.addEventListener("click",()=>go(n)));}
    const mark=()=>{const x=track.scrollLeft;let best=0;slides.forEach((s,n)=>{if(Math.abs(s.offsetLeft-track.offsetLeft-x)<Math.abs(slides[best].offsetLeft-track.offsetLeft-x))best=n});i=best;
      if(dots)[...dots.children].forEach((b,n)=>b.setAttribute("aria-selected",n===i));};
    track.addEventListener("scroll",()=>requestAnimationFrame(mark),{passive:true}); mark();
    ["mouseenter","focusin","pointerdown"].forEach(e=>root.addEventListener(e,()=>paused=true));
    ["mouseleave","focusout"].forEach(e=>root.addEventListener(e,()=>paused=false));
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
      setInterval(()=>{if(!paused&&!document.hidden)go(i+1)},opts.interval||7000);
  }

  /* ---- Filter table rows with pill buttons.
     <div class="pills" data-filter="tableId"><button data-v="all" aria-pressed="true">All</button><button data-v="sup">…</button></div>
     Rows carry data-v; group-header rows (class "grp") hide when their group is empty. ---- */
  function filters(){
    document.querySelectorAll(".pills[data-filter]").forEach(bar=>{
      const table=el(bar.dataset.filter);if(!table)return;
      bar.addEventListener("click",e=>{
        const b=e.target.closest("button");if(!b)return;
        bar.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===b?"true":"false"));
        const v=b.dataset.v;let shown=0,grp=null,grpCount=0;
        if(table.tagName!=="TABLE"||table.querySelector("tbody[data-tags]")){ /* any list (or a table of tbody groups): filter by space-separated data-tags */
          table.querySelectorAll("[data-tags]").forEach(it=>{const on=v==="all"||it.dataset.tags.split(" ").includes(v);it.hidden=!on;if(on)shown++});
          const out=document.querySelector(`[data-count="${bar.dataset.filter}"]`);if(out)out.textContent=shown;return;
        }
        const close=()=>{if(grp)grp.hidden=grpCount===0};
        table.querySelectorAll("tbody tr").forEach(tr=>{
          if(tr.classList.contains("grp")){close();grp=tr;grpCount=0;return}
          const on=v==="all"||tr.dataset.v===v;tr.hidden=!on;if(on){shown++;grpCount++}
        });
        close();
        const out=document.querySelector(`[data-count="${bar.dataset.filter}"]`);
        if(out)out.textContent=shown;
      });
      const on=bar.querySelector('button[aria-pressed="true"]');if(on&&on.dataset.v!=="all")on.click();
    });
  }

  /* ---- Section menu: mark the section being read, keep its link in view ---- */
  function subnav(){
    const nav=document.querySelector(".subnav");if(!nav)return;
    const links=[...nav.querySelectorAll('a[href^="#"]:not(.totop)')];
    const targets=links.map(a=>document.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);
    const mark=id=>links.forEach(a=>{
      const on=a.getAttribute("href")==="#"+id;
      if(on){a.setAttribute("aria-current","true");const l=a.offsetLeft-nav.clientWidth/3;if(nav.scrollLeft!==l)nav.scrollTo({left:l,behavior:"smooth"})}
      else a.removeAttribute("aria-current");
    });
    let current=null,queued=false;
    const update=()=>{queued=false;const y=nav.getBoundingClientRect().bottom+40;let id=null;
      for(const t of targets){if(t.getBoundingClientRect().top<=y)id=t.id}
      if(id!==current){current=id;mark(id)}};
    addEventListener("scroll",()=>{if(!queued){queued=true;requestAnimationFrame(update)}},{passive:true});
    update();
  }

  window.GA={scatter,pair,bars,waffle,stack,columns,dots,diverge,grid,splits,line,timeline,shares,carousel,themeToggle,share,filters,subnav,map,treemap,zoom,donut,area,ripple,sortable,esc};

  /* ---- Send feedback: any link with data-feedback opens a dialog (topic ideas, corrections, other).
     With FB_KEY set (a Web3Forms access key, safe to publish), the message is posted from the page and
     arrives at tips@ by email: no mail app. Without a key it falls back to the reader's own mail app. ---- */
  const FB_KEY="b327fcd5-b33f-4354-ad00-934a7d8310ed", FB_URL="https://api.web3forms.com/submit";
  function feedback(){
    const links=document.querySelectorAll("[data-feedback]"); if(!links.length)return;
    const to="tips@realvsrhetoric.org";
    let d=null;
    const build=()=>{
      d=document.createElement("dialog"); d.className="fb"; d.setAttribute("aria-labelledby","fbTitle");
      d.innerHTML=`<button type="button" class="fb-x" aria-label="Close">×</button>
<form method="dialog">
<h2 id="fbTitle">Send a message to the team</h2>
<p>Topic ideas, corrections, questions: we read everything.</p>
<label>What's it about?<select name="kind"><option>Topic idea</option><option>Correction</option><option>Question</option><option>Other</option></select></label>
<label>Message<textarea name="msg" required></textarea></label>
<label><span>Your email <em class="fb-opt">(optional)</em></span><input type="email" name="from" autocomplete="email"></label>
<label class="fb-hp" aria-hidden="true">Leave this box empty<input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></label>
<div class="fb-row"><span class="fb-msg" role="status"></span><button type="button" class="fb-cancel">Cancel</button><button type="submit" class="go">Send</button></div></form>
<div class="fb-done" hidden><span class="fb-tick" aria-hidden="true">✓</span><h2 tabindex="-1">Thanks, it's sent</h2><p>Your message is on its way to the team.</p><div class="fb-row"><button type="button" class="go fb-close">Close</button></div></div>`;
      document.body.appendChild(d);
      const f=d.querySelector("form"), st=d.querySelector(".fb-msg"), go=f.querySelector(".go"), done=d.querySelector(".fb-done");
      const close=()=>d.close();
      d.querySelector(".fb-x").onclick=close; d.querySelector(".fb-cancel").onclick=close; d.querySelector(".fb-close").onclick=close;
      d.addEventListener("click",e=>{if(e.target===d)close()});
      const sent=()=>{f.reset(); f.hidden=true; done.hidden=false; done.querySelector("h2").focus()};
      f.addEventListener("submit",async e=>{
        e.preventDefault();
        const kind=f.kind.value, msg=f.msg.value.trim(), from=f.from.value.trim();
        if(!msg){f.msg.focus();return}
        if(from&&!f.from.checkValidity()){f.from.reportValidity();return}
        const page=location.href, subject="Real vs. Rhetoric: "+kind;
        if(f.botcheck.checked){sent();return}
        if(FB_KEY){
          st.className="fb-msg"; st.textContent="Sending…"; go.disabled=true;
          try{
            const body={access_key:FB_KEY,subject,from_name:"Real vs. Rhetoric site",topic:kind,message:msg,page,botcheck:false};
            if(from){body.email=from; body.replyto=from}
            const r=await fetch(FB_URL,{method:"POST",headers:{Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify(body)});
            const j=await r.json().catch(()=>({}));
            if(!r.ok||j.success===false)throw 0;
            st.textContent=""; sent();
          }catch(err){
            st.className="fb-msg err";
            st.innerHTML=`Couldn't send. Try again, or email <a href="mailto:${to}">${to}</a>.`;
          }finally{go.disabled=false}
          return;
        }
        const text=msg+"\n\n—\nPage: "+page+(from?"\nReply to: "+from:"");
        location.href="mailto:"+to+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(text);
        st.textContent="Opening your mail app…"; setTimeout(close,1600);
      });
    };
    links.forEach(a=>a.addEventListener("click",e=>{
      e.preventDefault();
      if(!d)build();
      const f=d.querySelector("form"), st=d.querySelector(".fb-msg");
      f.hidden=false; d.querySelector(".fb-done").hidden=true; st.textContent=""; st.className="fb-msg";
      d.showModal(); d.querySelector("select").focus();
    }));
  }
  const init=()=>{share();themeToggle();navDrop();filters();sortable();subnav();feedback()};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
