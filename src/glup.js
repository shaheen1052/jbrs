/* ================= At a glance (এক নজরে): Area Office uploads branch data from Excel =================
   Reads Excel/CSV files in any font: Unicode Bangla (Kalpurush, Nikosh, SolaimanLipi...) or Bijoy (SutonnyMJ etc.),
   Bangla or English digits. Finds each row by its Bangla label, so column/row positions may vary a little. */
const GU={period:null,items:[],exist:{},hist:[],rev:null};

/* ---------- text helpers ---------- */
const guNz=t=>bjFix(String(t||'')).toLowerCase().replace(/য়/g,'য').replace(/়/g,'').replace(/ী/g,'ি').replace(/ূ/g,'ু').replace(/ণ/g,'ন').replace(/[শষ]/g,'স').replace(/ৎ/g,'ত').replace(/[ঃ:;,.()\[\]\/\\'"`‘’“”\-–—_*#%।\s​-‍]/g,'');
const guNum=v=>{if(typeof v==='number')return isFinite(v)?v:NaN;let t=String(v==null?'':v).trim().replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[,\s]/g,'').replace(/%$/,'');
  if(/^\((\d+(\.\d+)?)\)$/.test(t))t='-'+t.slice(1,-1);return /^-?\d+(\.\d+)?$/.test(t)?parseFloat(t):NaN};
const guIsNum=v=>!isNaN(guNum(v));
const guYears=v=>v.length>0&&v.every(x=>Number.isInteger(x)&&x>=1990&&x<=2100);
const guStr=n=>String(+n.toFixed(6));
function guDate(v){
  if(v instanceof Date&&!isNaN(v))return v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0')+'-'+String(v.getDate()).padStart(2,'0');
  if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')}
  const t=String(v==null?'':v).replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d));
  let m=t.match(/(\d{4})\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})/);if(m)return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  m=t.match(/(\d{1,2})\s*[\/.\-]\s*(\d{1,2})\s*[\/.\-]\s*(\d{2,4})/);
  if(m){let y=+m[3];if(y<100)y+=2000;if(+m[2]>=1&&+m[2]<=12&&+m[1]>=1&&+m[1]<=31)return y+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0')}
  return '';
}

/* ---------- sheet to a grid of cleaned values ---------- */
function guGrid(ws){
  if(!ws||!ws['!ref'])return[];
  const R=XLSX.utils.decode_range(ws['!ref']),out=[],texts=[];
  // cells hidden under a merged cell keep old values in some files: ignore them
  const hid=new Set();(ws['!merges']||[]).forEach(m=>{for(let r=m.s.r;r<=m.e.r;r++)for(let c=m.s.c;c<=m.e.c;c++)if(r!==m.s.r||c!==m.s.c)hid.add(r+','+c)});
  for(let r=R.s.r;r<=Math.min(R.e.r,R.s.r+400);r++){
    const row=[];
    for(let c=R.s.c;c<=Math.min(R.e.c,R.s.c+60);c++){
      const cell=hid.has(r+','+c)?null:ws[XLSX.utils.encode_cell({r,c})];
      if(!cell||cell.v===undefined||cell.v===null){row.push('');continue}
      if(cell.t==='n'){let n=cell.v;if(cell.z&&String(cell.z).includes('%'))n=n*100;row.push(n);continue}
      if(cell.t==='d'||cell.v instanceof Date){row.push(cell.v);continue}
      if(cell.t==='b'){row.push('');continue}
      const t=String(cell.v).replace(/[\u200b-\u200d\ufeff]/g,'').trim();row.push(t);if(t)texts.push(t);
    }
    out.push(row);
  }
  // Font: a sheet with no Unicode Bangla but Bijoy-looking text is a Bijoy (SutonnyMJ etc.) sheet: convert all its text.
  const uni=texts.some(t=>/[\u0980-\u09ff]/.test(t)),bjn=texts.filter(t=>bjLooks(t)).length;
  const bij=!uni&&bjn>=Math.max(2,texts.length*0.15);
  const cv=t=>{if(!t)return t;if(/[\u0980-\u09ff]/.test(t))return bjFix(t);if(bij?/[A-Za-z\u00a1-\u00ff\u0152-\u2122`~^&|@\]\[{}<>]/.test(t):bjLooks(t))return bjFix(bj2u(t)).trim();return t};
  return out.map(row=>row.map(v=>typeof v==='string'?cv(v):v));
}

/* ---------- label tables ---------- */
// each: [key, [all terms that must appear in the normalised label]], most specific first
const GU_S1=[['acc',['হিসাবখোলা']],['clr',['শ্রেনিকৃত','হার']],['clc',['শ্রেনিকৃত','নগদ']],['woc',['অবলোপন','আদায']],['wo',['অবলোপন']],
 ['cl',['শ্রেনিকৃত']],['clo',['অন্যান্যমাধ্যম']],['clt',['মোটআদায']],['dep',['আমানত']],['adv',['অগ্রিম']],['op',['পরিচালন']],
 ['imp',['আমদানি']],['exp',['রপ্তানি']],['rem',['রেমিট']],['nii',['বহির্ভ']],['nii',['সুদব','আয']],['nii',['বহি','আয']],['auto',['অটোচালান']],['dc',['ডেবিট']],['cc',['ক্রেডিট']],
 ['ej',['জনতা']],['qr',['কিউআর']],['qr',['QR']]];
const GU_S5=[['cm1',['বানিজ্যিক']],['cm2',['কার্যকরী']],['cm2',['সিসি']],['cm3',['ট্রেডিং']],['cm4',['সেবা']],['cmT',['মোট']],['wom',['মহিলা']],
 ['job',['চাকুর']],['job',['চাকরি']],['cgs',['CGS']],['cgs',['গ্যারান্টি']],['sup',['Start Up']],['sup',['StartUp']],['sup',['Start-Up']],['sup',['স্টার্ট']],['sag',['কৃষি']],['oth',['অন্যান্য']]];
const GU_S6=[['cur',['চলতি']],['sav',['সঞ্চযিহিসাব']],['snd',['এসএনডি']],['snd',['SND']],['fdr',['স্থাযি']],['smart',['স্মার্ট']],['npd',['দ্বিগুন']],
 ['jbs',['আমারসঞ্চয']],['dps',['পেনসন']],['koti',['কোটিপতি']],['stu',['স্টুডেন্ট']],['hajj',['হজ্ব']],['hajj',['হজ']],['umr',['ওমরা']],['oth',['অন্যান্য']],['tot',['মোট']]];
const GU_S7=[['wo',['অবলোপন']],['cl',['শ্রেনিকৃত']],['tot',['মোট']]];
const GU_SEC=[[1,['ব্যবসাযিকসুচক']],[2,['আমানতেরমিস্রন']],[3,['কস্টঅবফান্ড']],[4,['ADR']],[5,['অগ্রিমসংক্রান্ত']],[6,['নতুনহিসাবখোলা']],
 [7,['অবলোপনকৃতঋনআদায']],[8,['বিআরপিডি']],[8,['BRPD']],[9,['নতুনঋনহিসাবেরতথ্য']],[4,['স্টাফঋনব্যতিত']]];
const GU_HEAD=[['h.bdesig',['যোগদানকালিনপদবি']],['h.join',['প্রধানহিসাবেযোগদান']],['h.bjoin',['ব্যাংকেযোগদানেরতারিখ']],['h.bdesig',['যোগদানকালিনপদবি']],['h.name',['প্রধানেরনাম']],['h.name',['সাখাপ্রধানের']],
 ['h.org',['অর্গানোগ্রাম']],['h.now',['বিদ্যমানজনবল']],['h.grade',['গ্রেড']]];
const GU_TC={};
const guTerm=t=>GU_TC[t]||(GU_TC[t]=/^[\x20-\x7e]+$/.test(t)?[guNz(t),guNz(bj2u(t))]:[guNz(t)]);
const guHas=(n,t)=>guTerm(t).some(x=>x&&n.includes(x));
const guHit=(n,list)=>{for(const [k,terms] of list)if(terms.every(t=>guHas(n,t)))return k;return null};

/* ---------- parse one grid into {g,g9} ---------- */
function guParse(A){
  const g={},g9=[],miss=[];
  const N=A.map(r=>r.map(c=>typeof c==='string'?guNz(c):''));
  const W=Math.max(0,...A.map(r=>r.length));
  const txt=(r,c)=>typeof A[r][c]==='string'?A[r][c]:'';
  const set=(k,v)=>{if(v===''||v===null||v===undefined)return;if(typeof v==='number'){if(!isNaN(v))g[k]=guStr(v)}else g[k]=v};
  // section of each row: a row whose text names a section starts it
  const sec=[];let cur=0;
  for(let r=0;r<A.length;r++){
    for(let c=0;c<A[r].length;c++){const n=N[r][c];if(n&&n.length<160){const s=guHit(n,GU_SEC);if(s&&s>cur){cur=s;break}}}
    sec.push(cur);
  }
  const isHead=r=>N[r].some(n=>n&&n.length<160&&guHit(n,GU_SEC));
  const rowsOf=s=>A.map((_,r)=>r).filter(r=>sec[r]===s);
  const bodyOf=s=>rowsOf(s).filter(r=>!isHead(r));
  const labelAt=(r,list)=>{for(let c=0;c<A[r].length;c++){const n=N[r][c];if(n&&n.length>1){const k=guHit(n,list);if(k)return{k,c}}}return null};
  // value columns for a table: columns right of the label used in its data rows or the 2 header rows above
  const cols=(rows,lc)=>{const top=Math.min(...rows),set=new Set();
    for(const r of rows.concat([top-1,top-2]).filter(r=>r>=0))for(let c=lc+1;c<W;c++){const v=A[r]&&A[r][c];if(v!==''&&v!==undefined&&v!==null)set.add(c)}
    return [...set].sort((a,b)=>a-b)};
  const numAt=(r,c)=>{const v=A[r]&&A[r][c];return v===undefined||v===''?NaN:guNum(v)};
  // header (branch head etc.)
  const used=new Set();
  for(let r=0;r<A.length&&(sec[r]===0||sec[r]===1)&&r<60;r++)for(let c=0;c<A[r].length;c++){
    const n=N[r][c];if(!n||n.length>80||used.has(r+','+c))continue;const k=guHit(n,GU_HEAD);if(!k||g[k])continue;
    const raw=txt(r,c),i=raw.search(/[:ঃ]/);let v=i>=0?raw.slice(i+1).trim():'';
    if(k==='h.name'&&!guHas(n,'প্রধানেরনাম'))v=raw.replace(/^.*?প্রধানের\s*(নাম|না|ন)?\s*/,'').trim();
    if(!v){for(let cc=c+1;cc<A[r].length;cc++)if(A[r][cc]!==''){v=A[r][cc];used.add(r+','+cc);break}}
    if(v===''&&A[r+1]&&A[r+1][c]!==''&&!guHit(N[r+1][c]||'',GU_HEAD)){v=A[r+1][c];used.add((r+1)+','+c)}
    if(v==='')continue;
    if(k==='h.join'||k==='h.bjoin'){const d=guDate(v);if(d)g[k]=d;
      if(k==='h.bjoin'&&!g['h.bdesig']){const rest=String(v).replace(/[০-৯\d]{1,2}\s*[\/.\-]\s*[০-৯\d]{1,2}\s*[\/.\-]\s*[০-৯\d]{2,4}/,'').replace(/^[\s,;:ঃ\-–]+|[\s,;]+$/g,'').replace(/^(ইং|খ্রি)\.?[\s,;:\-–]*/,'').trim();if(rest&&/[^\d\s]/.test(rest))g['h.bdesig']=rest}}
    else if(k==='h.org'||k==='h.now'){const m=String(v).replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)).match(/\d+/);if(m)g[k]=String(+m[0])}
    else g[k]=v instanceof Date?guDate(v):String(v).trim();
  }
  // generic labelled table
  const table=(s,list,need)=>{
    const hits=[];for(const r of bodyOf(s)){const h=labelAt(r,list);if(h&&!hits.some(x=>x.k===h.k))hits.push({...h,r})}
    if(!hits.length){miss.push(s);return[]}
    const lc=Math.max(...hits.map(h=>h.c));const cs=cols(hits.map(h=>h.r),lc);
    return hits.map(h=>({k:h.k,v:cs.slice(0,need).map(c=>numAt(h.r,c)),n:cs.length}));
  };
  // 1. business indicators: y2 y1 target (proportional) achievement (rate)
  for(const t of table(1,GU_S1,6)){
    const v=t.v,ty=(S1.find(x=>x[1]===t.k)||[])[3];
    if(ty==='grow'||ty==='flow'){set(t.k+'.y2',v[0]);set(t.k+'.y1',v[1]);set(t.k+'.t',v[2]);set(t.k+'.a',t.n>=5?v[4]:v[3])}
    else if(ty==='cl'){set('cl.y2',v[0]);set('cl.y1',v[1]);set('cl.a',t.n>=5?v[4]:v[3])}
  }
  // 2-4. deposit mix, cost of fund, ADR: three years each
  const three=(s,key,want)=>{
    const rs=rowsOf(s);if(!rs.length){miss.push(s);return}
    let hr=null,hc=0;for(const r of rs){for(let c=0;c<A[r].length;c++){const n=N[r][c];if(n&&(guHit(n,GU_SEC)===s)){hr=r;hc=c;break}}if(hr!==null)break}
    const rows=want?rs.filter(r=>N[r].some(n=>guHas(n,want))):rs.filter(r=>r>hr);
    for(const r of rows){
      let start=want?(N[r].findIndex(n=>guHas(n,want))+1):hc;
      const vals=[];for(let c=start;c<A[r].length&&vals.length<3;c++){const x=numAt(r,c);if(!isNaN(x))vals.push(x);else if(vals.length&&A[r][c]!=='')break}
      if(vals.length&&!guYears(vals)){YC.slice(3-vals.length).forEach((y,i)=>set(key+'.'+y,vals[i]));return}
    }
  };
  three(2,'mix.low','স্বল্পসুদ');three(3,'cof');three(4,'adr');
  // when 2, 3 and 4 sit side by side on the same rows, fall back to the heading's column
  const sideBySide=(s,key)=>{if(YC.some(y=>g[key+'.'+y]!==undefined))return;
    for(let r=0;r<A.length;r++)for(let c=0;c<A[r].length;c++)if(N[r][c]&&guHit(N[r][c],GU_SEC)===s){
      for(let rr=r+1;rr<Math.min(A.length,r+5);rr++){const vals=[];for(let cc=c;cc<c+4&&vals.length<3;cc++){const x=numAt(rr,cc);if(!isNaN(x))vals.push(x)}
        if(vals.length&&!guYears(vals)){YC.slice(3-vals.length).forEach((y,i)=>set(key+'.'+y,vals[i]));return}}}};
  sideBySide(3,'cof');sideBySide(4,'adr');
  // 5. loans: staff / agri, then CMSME etc. (5 columns)
  {const rs=rowsOf(5);
   const valNear=(r,c)=>{for(let cc=c+1;cc<A[r].length;cc++){const v=A[r][cc];if(v==='')continue;const x=guNum(v);if(!isNaN(x))return x;break}
     for(let rr=r+1;rr<Math.min(A.length,r+3);rr++){const x=numAt(rr,c);if(!isNaN(x))return x;if(A[rr][c]!=='')break}return NaN};
   for(const r of rs){const n=N[r];
     const cs=n.findIndex(x=>(guHas(x,'স্টাফলোন')||guHas(x,'স্টাফঋন'))&&!guHas(x,'বাদে')&&!guHas(x,'কৃষি'));
     if(cs<0)continue;
     const ca=n.findIndex(x=>guHas(x,'কৃষি')&&!guHas(x,'বাদে')&&!guHas(x,'স্টাফ'));
     set('l5.staff',valNear(r,cs));if(ca>=0)set('l5.agri',valNear(r,ca));break}}
  const l5rows=bodyOf(5).filter(r=>!N[r].some(n=>guHas(n,'স্টাফলোন')));
  {const hits=[];for(const r of l5rows){const h=labelAt(r,GU_S5);if(h&&!hits.some(x=>x.k===h.k))hits.push({...h,r})}
   if(hits.length){const lc=Math.max(...hits.map(h=>h.c)),cs=cols(hits.map(h=>h.r),lc);
     hits.filter(h=>h.k!=='cmT').forEach(h=>S5C.forEach((q,i)=>set('l5.'+h.k+'.'+q,numAt(h.r,cs[i]))))}}
  // 6. new accounts (6 columns), 7. recovery (8 columns)
  for(const t of table(6,GU_S6,6))if(t.k!=='tot')S6C.forEach((q,i)=>set('na.'+t.k+'.'+q,t.v[i]));
  for(const t of table(7,GU_S7,8))if(t.k!=='tot')S7C.forEach((q,i)=>set('rc.'+t.k+'.'+q,t.v[i]));
  // 8. BRPD-23: first row with numbers
  {const rs=bodyOf(8);for(const r of rs){const nums=A[r].map((v,c)=>({v,c})).filter(x=>x.v!==''&&guIsNum(x.v));
    if(nums.length){const cs=cols([r],nums[0].c-1);['sc','sa','pc','pa'].forEach((q,i)=>set('brpd.'+q,numAt(r,cs[i])));break}}}
  // 9. new loan accounts
  {const rs=rowsOf(9);const hr=rs.find(r=>N[r].some(n=>guHas(n,'হিসাবনম্বর')||guHas(n,'হিসাবনং')));
   if(hr!==undefined){const fc=t=>N[hr].findIndex(n=>t.some(x=>guHas(n,x)));
     const cA=fc(['হিসাবনম্বর','হিসাবনং']),cT=fc(['ধরন']),cM=fc(['মঞ্জুরিকৃত','মঞ্জুরকৃত','পরিমান']),cD=fc(['তারিখ']);
     for(let r=hr+1;r<A.length&&r<hr+400;r++){
       if(N[r].some(n=>n===guNz('মোট')||n===guNz('সর্বমোট')))break;
       if(sec[r]!==9&&sec[r]!==sec[hr])break;
       let acc=cA>=0?A[r][cA]:'',amt=cM>=0?numAt(r,cM):NaN,typ=cT>=0?String(A[r][cT]||'').trim():'';
       if(cM>=0&&isNaN(amt)&&typeof A[r][cM]==='string'){const t=toEn(A[r][cM]),m=t.match(/-?\d[\d,]*(\.\d+)?/);if(m){amt=parseFloat(m[0].replace(/,/g,''));const rest=t.replace(m[0],'').replace(/^[\s()]+|[\s()]+$/g,'');if(rest)typ=(typ?typ+' ':'')+'('+rest+')'}}
       if(typeof acc==='number'){acc=String(acc);if(/^\d{9,12}$/.test(acc))acc=acc.padStart(13,'0')}else acc=toEn(String(acc||'')).replace(/["'`‘’“”]/g,'').trim();
       if((acc===''||acc===undefined)&&isNaN(amt))continue;
       if(typeof acc==='string'&&!/\d/.test(acc)&&isNaN(amt))continue;
       g9.push({acc,type:typ,amt:isNaN(amt)?'':guStr(amt),date:cD>=0?guDate(A[r][cD]):''});
     }}}
  let asOn='';for(let r=0;r<Math.min(A.length,12)&&!asOn;r++)for(const v of A[r])if(typeof v==='string'&&guHas(guNz(v),'একনজরে')){const d=guDate(v);if(d){asOn=d;break}}
  const nf=Object.keys(g).length;
  return{g,g9,nf,asOn,miss:[...new Set(miss)]};
}

/* ---------- which branch is this? ---------- */
const guLev=(a,b)=>{if(!a||!b)return 0;const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,i)=>i);
  for(let i=1;i<=m;i++){const q=[i];for(let j=1;j<=n;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=q}
  return 1-p[n]/Math.max(m,n)};
const guBnKey=t=>guNz(String(t||'').replace(/^.*?নাম\s*[:ঃ]/,'').split(/শাখা|,|।|\|/)[0]).replace(/ং/g,'ঙ্').replace(/ঁ/g,'');
const guEnKey=t=>String(t||'').toLowerCase().replace(/\.[a-z]+$/,'').split(/branch|,/)[0].replace(/\(.*?\)/g,'').replace(/[^a-z]/g,'');
function guBranchOf(fname,sheet,A){
  const kids=childBranches();
  for(const c of ([fname,sheet].join(' ').match(/\d{3,5}/g)||[])){const k=kids.find(k=>k.code===c||k.code===c.padStart(4,'0'));if(k&&c.length>=3)return k.code}
  // Bangla branch name from the top rows of the sheet, English name from the file / sheet name
  const tops=[];for(let r=0;r<Math.min(A.length,4);r++)for(const v of A[r])if(typeof v==='string'&&/[ঀ-৿]/.test(v)&&!guHas(guNz(v),'জনতাব্যাংক')&&!guHas(guNz(v),'একনজরে'))tops.push(guBnKey(v));
  const ens=[fname.replace(/^[\d\s._-]+/,''),sheet].map(guEnKey).filter(Boolean);
  let best='',bs=0;
  for(const k of kids){
    const kb=guBnKey(k.nameBn),ke=guEnKey(k.name);
    const sc=Math.max(0,...tops.map(t=>guLev(t,kb)),...ens.map(e=>guLev(e,ke)));
    if(sc>bs){bs=sc;best=k.code}
  }
  return bs>=0.7?best:'';
}

/* ---------- page ---------- */
function pageGlUp(){
  if(!isArea())return`<div class="card">Only the Area Office can upload branch data.</div>`;
  GU.period=S.view.period||GU.period||prevMonth();
  S.view.after=guLoad;
  return`<div class="muted small"><a class="lk" onclick="go({page:'leaf',leaf:'gl_branch',period:'${GU.period}'})">Accounts / At a glance</a></div>
  <h2>Upload branch data <span class="bn">(এক নজরে)</span></h2>
  <div class="card"><div class="row" style="align-items:flex-end">
    <div style="flex:0 0 200px"><label>Reporting month</label><input type="month" id="gu_p" value="${GU.period}" onchange="GU.period=this.value;GU.items=[];go({page:'glup',period:this.value})"></div>
    <div style="flex:1 1 320px"><label>Excel files (.xlsx, .xls, .csv) - you can choose many at once</label><input type="file" id="gu_f" multiple accept=".xlsx,.xls,.xlsm,.csv" style="height:auto" onchange="run(()=>guPick(this))"></div>
    <div style="flex:0 0 auto"><button onclick="run(guTemplate)">Download blank template</button></div></div>
    <p class="muted small" style="margin:10px 0 0">Any Bangla font works: Bijoy (SutonnyMJ and other Bijoy fonts) is converted to Unicode automatically. Bangla or English digits both work.
    One file per branch, or one file with one sheet per branch. The branch is found from the file name, sheet name or the branch name written in the sheet; check it before saving.</p></div>
  <div id="gu_list" style="margin-top:14px"></div><div id="gu_rev"></div>
  <div class="card" style="margin-top:14px"><h3 style="margin-top:0">Upload and edit history for this month</h3><div id="gu_hist" class="muted small">Loading...</div></div>`;
}
async function guLoad(){
  const [m,h]=await Promise.all([api('/reports?leaf=gl_branch&period='+GU.period),api('/glance/hist?period='+GU.period)]);
  GU.exist={};m.reports.forEach(r=>GU.exist[r.office]=r);GU.hist=h.hist;
  guList();guHist();
}
async function guPick(inp){
  const files=[...inp.files];if(!files.length)return;
  await gaLoadLib();
  let added=0;
  for(const f of files){
    let wb;try{wb=XLSX.read(await f.arrayBuffer(),{type:'array',cellDates:true,cellNF:true})}catch(e){toast(f.name+': could not read this file.',true);continue}
    const sheets=wb.SheetNames.filter(n=>{const ws=wb.Sheets[n];return ws&&ws['!ref']});
    for(const sn of sheets){
      const A=guGrid(wb.Sheets[sn]);const p=guParse(A);
      if(p.nf<3&&!p.g9.length)continue;
      GU.items.push({id:Math.random().toString(36).slice(2),fname:f.name,sheet:sheets.length>1?sn:'',office:guBranchOf(f.name,sheets.length>1?sn:'',A),g:p.g,g9:p.g9,nf:p.nf,asOn:p.asOn,miss:p.miss,replace:false,done:null,err:null});
      added++;
    }
  }
  inp.value='';
  if(!added)throw new Error('No At a glance figures were found in the chosen file(s). Check that it is the এক নজরে format, or use the blank template.');
  toast(added+' sheet(s) read. Check the branch for each, then Save.');guList();
}
function guList(){
  const el=$('#gu_list');if(!el)return;
  if(!GU.items.length){el.innerHTML='';return}
  const kids=childBranches(),cnt={};GU.items.forEach(it=>{if(it.office)cnt[it.office]=(cnt[it.office]||0)+1});
  const pending=GU.items.filter(it=>!it.done);
  let h=`<div class="card"><div class="hrow"><h3 style="margin:0;flex:1">Files read (${GU.items.length})</h3><button onclick="GU.items=GU.items.filter(i=>!i.done);guList()">Clear saved rows</button> <button class="pri" onclick="run(guSaveAll)" ${pending.length?'':'disabled'}>Save all to ${esc(fmtPeriod(GU.period))}</button></div>
  <div class="gscroll" style="margin-top:10px"><table><tr><th>File / sheet</th><th>Branch</th><th>Figures found</th><th>Deposit / Loan (কোটি)</th><th>Already in JBRS</th><th></th></tr>`;
  for(const it of GU.items){
    const ex=it.office&&GU.exist[it.office],dup=it.office&&cnt[it.office]>1;
    const warn=[];if(it.asOn&&it.asOn.slice(0,7)!==GU.period)warn.push('file is for '+fmtD(it.asOn)+', not '+fmtPeriod(GU.period));if(!it.g['dep.a'])warn.push('deposit achievement missing');if(!it.g['adv.a'])warn.push('loan achievement missing');if(!it.g['h.name'])warn.push('branch head name missing');
    h+=`<tr><td class="small">${esc(it.fname)}${it.sheet?`<div class="muted">sheet: ${esc(it.sheet)}</div>`:''}</td>
    <td><select onchange="guSetOf('${it.id}',this.value)" ${it.done?'disabled':''} style="min-width:200px"><option value="">- choose -</option>${kids.map(k=>`<option value="${k.code}" ${it.office===k.code?'selected':''}>${k.code} - ${esc(k.name)}</option>`).join('')}<option value="${S.user.office}" ${it.office===S.user.office?'selected':''}>Area Office (own consolidated)</option></select>${dup?'<div class="small" style="color:#b00">Same branch chosen twice</div>':''}</td>
    <td class="small">${it.nf} cells${it.g9.length?', '+it.g9.length+' loan a/c':''}${warn.length?`<div style="color:#a60">${warn.join('; ')}</div>`:''}</td>
    <td class="bn small">${toBn(fmtN(parseFloat(it.g['dep.a'])))||'-'} / ${toBn(fmtN(parseFloat(it.g['adv.a'])))||'-'}</td>
    <td class="small">${it.done?`<span class="badge b-SUBMITTED">Saved</span>`:ex?`<span class="badge b-${ex.status}">${STATUS_TXT[ex.status]}</span><label class="small" style="display:block;margin-top:4px"><input type="checkbox" ${it.replace?'checked':''} onchange="guRep('${it.id}',this.checked)"> Replace</label>`:'<span class="muted">No</span>'}${it.err?`<div class="small" style="color:#b00">${esc(it.err)}</div>`:''}</td>
    <td style="white-space:nowrap">${it.done?'':`<button class="sm" onclick="guOpen('${it.id}')">Check / correct</button> <button class="sm" onclick="run(()=>guSave('${it.id}'))">Save</button> <button class="sm dan" onclick="guDel('${it.id}')">&times;</button>`}</td></tr>`;
  }
  h+=`</table></div><p class="muted small" style="margin:8px 0 0">Saved branch data is marked <b>Submitted</b> (as if the branch sent it), so it is included in the consolidated report. The branch sees it locked; use <b>Return</b> on the branch status page if the branch should correct it. Your own consolidated report is saved as a Draft.</p></div>`;
  el.innerHTML=h;
}
const guIt=id=>GU.items.find(i=>i.id===id);
function guSetOf(id,v){guIt(id).office=v;guList()}
function guRep(id,v){guIt(id).replace=v}
function guDel(id){GU.items=GU.items.filter(i=>i.id!==id);if(GU.rev&&GU.rev.id===id)guClose();guList()}
function guOpen(id){
  const it=guIt(id);GU.rev=it;
  S.cur={office:it.office,leaf:'gl_branch',period:GU.period,status:'UPLOAD',g:it.g,g9:it.g9};
  $('#gu_rev').innerHTML=`<div class="card" style="margin-top:14px" id="gu_revc"><div class="hrow"><h3 style="margin:0;flex:1">Check: ${esc(it.fname)}${it.sheet?' / '+esc(it.sheet):''} &rarr; ${esc(it.office?officeName(it.office):'branch not chosen')}</h3><button onclick="guClose()">Close</button></div>
  <p class="muted small">Corrections made here are kept for this upload. Empty cells were not found in the file.</p>${renderGlance(S.cur,true)}
  <div class="bar"><button class="pri" onclick="run(()=>guSave('${it.id}'))">Save this branch</button><button onclick="guClose()">Close</button></div></div>`;
  $('#gu_revc').scrollIntoView({behavior:'smooth'});
}
function guClose(){GU.rev=null;S.cur=null;const e=$('#gu_rev');if(e)e.innerHTML='';guList()}
async function guSave(id,bulk){
  const it=guIt(id);if(!it||it.done)return;
  if(!it.office)throw new Error(it.fname+': choose the branch first.');
  if(GU.items.some(x=>x!==it&&x.office===it.office&&!x.done))throw new Error(it.fname+': the same branch is chosen for another file. Fix that first.');
  const ex=GU.exist[it.office];
  if(ex&&!it.replace)throw new Error(officeName(it.office)+' already has a report for '+fmtPeriod(GU.period)+'. Tick Replace to overwrite it.');
  it.g9=(it.g9||[]).filter(z=>['acc','type','amt','date'].some(k=>String(z[k]||'').trim()));
  try{const j=await api('/glance/upload',{method:'PUT',body:{office:it.office,period:GU.period,data:{g:it.g,g9:it.g9},replace:!!ex,fname:it.fname+(it.sheet?' / '+it.sheet:'')}});
    it.done=j.status;it.err=null;GU.exist[it.office]={office:it.office,status:j.status};}
  catch(e){it.err=e.message;if(!bulk)throw e;return false}
  if(GU.rev===it)guClose();
  if(!bulk){toast(officeName(it.office)+': saved.');await guLoad()}
  return true;
}
async function guSaveAll(){
  const todo=GU.items.filter(i=>!i.done);
  const noB=todo.filter(i=>!i.office);if(noB.length)throw new Error('Choose the branch for: '+noB.map(i=>i.fname+(i.sheet?' / '+i.sheet:'')).join(', '));
  const rep=todo.filter(i=>GU.exist[i.office]&&!i.replace);
  if(rep.length&&!confirm(rep.length+' branch(es) already have a report for this month and Replace is not ticked. They will be skipped. Continue with the rest?'))return;
  let ok=0,bad=0;for(const it of todo){if(GU.exist[it.office]&&!it.replace)continue;(await guSave(it.id,true))?ok++:bad++}
  toast(ok+' saved'+(bad?', '+bad+' failed (see the list)':'')+'.',bad>0);await guLoad();
}
function guHist(){
  const el=$('#gu_hist');if(!el)return;
  if(!GU.hist.length){el.textContent='No uploads for this month yet.';return}
  const live={};GU.hist.forEach(h=>{if(!h.undone&&!(h.office in live))live[h.office]=h.id});
  el.innerHTML=`<div class="gscroll"><table><tr><th>When</th><th>Office</th><th>File / action</th><th>Before</th><th></th></tr>${GU.hist.map(h=>`<tr><td>${fmtDT(h.at)}</td><td>${esc(officeName(h.office))}</td><td>${esc(h.fname||'')}</td><td>${h.old_status?STATUS_TXT[h.old_status]:'No report'}</td>
  <td>${h.undone?'<span class="muted">Undone '+fmtDT(h.undone)+'</span>':live[h.office]===h.id?`<button class="sm dan" onclick="run(()=>guUndo(${h.id}))">Undo</button>`:''}</td></tr>`).join('')}</table></div>
  <p class="muted" style="margin:6px 0 0">Undo puts back exactly what was there before that upload or edit (or removes the report if there was none).</p>`;
}
async function guUndo(id){
  const h=GU.hist.find(x=>x.id===id);
  if(!confirm('Undo the upload for '+officeName(h.office)+'? '+(h.old_status?'The previous figures ('+STATUS_TXT[h.old_status]+') will come back.':'The report will be removed.')))return;
  await api('/glance/undo',{method:'POST',body:{id}});toast('Undone.');await guLoad();
}

/* ---------- blank template in the same layout the reader understands ---------- */
function guSheet(r,branchLine){
  const g=r.g||{},x=gctx(r.period),Y=x.Y,v=k=>{const n=parseFloat(g[k]);return isNaN(n)?'':n};
  const a=[['জনতা ব্যাংক পিএলসি.'],[branchLine],['এক নজরে '+x.asOn+' ভিত্তিক তথ্যাবলী'],[]];
  GHEAD.forEach(([k,l,t])=>a.push([l,t==='number'?v(k):(g[k]||'')]));
  a.push([],['১. বিভিন্ন ব্যবসায়িক সূচকের লক্ষ্যমাত্রা ও অর্জনের তথ্য (কোটি টাকায়)'],['ক্রম','খাতের নাম','অর্জন/'+toBn(Y-2),'অর্জন/'+toBn(Y-1),'লক্ষ্যমাত্রা/'+toBn(Y),'আনুপাতিক লক্ষ্যমাত্রা '+x.asOn,'অর্জন '+x.asOn,'অর্জনের হার']);
  for(const [sl,k,lab,ty] of S1){
    if(ty==='grow'||ty==='flow')a.push([sl,lab,v(k+'.y2'),v(k+'.y1'),v(k+'.t'),'',v(k+'.a'),'']);
    else if(ty==='cl')a.push([sl,lab,v('cl.y2'),v('cl.y1'),'','',v('cl.a'),'']);
    else a.push([sl,lab,'','','','','','']);
  }
  const yh=YC.map((y,i)=>toBn(Y-2+i)+' (%)');
  a.push([],['২. আমানতের মিশ্রণ'],['',...yh],['স্বল্প সুদের আমানত',...YC.map(y=>v('mix.low.'+y))],['উচ্চ সুদের আমানত','','','']);
  a.push([],['৩. কস্ট অব ফান্ড সংক্রান্ত তথ্য'],yh,YC.map(y=>v('cof.'+y)));
  a.push([],['৪. ADR (স্টাফ ঋণ ব্যতীত)'],yh,YC.map(y=>v('adr.'+y)));
  a.push([],['৫. ঋণ ও অগ্রিম সংক্রান্ত তথ্যাদি (কোটি টাকায়)'],['মোট ঋণ ও অগ্রিম','স্টাফ লোন','কৃষি ও তদারকি ঋণ','স্টাফ লোন, কৃষি ও তদারকি ঋণ বাদে'],['',v('l5.staff'),v('l5.agri'),'']);
  a.push([],['','বিবরণ',toBn(Y-1)+' সালে বিতরণকৃত ঋণ','','লক্ষ্যমাত্রা-'+toBn(Y),x.asOn+' পর্যন্ত বিতরণ',''],['','','সংখ্যা','পরিমাণ (লক্ষ টাকা)','পরিমাণ (লক্ষ টাকা)','সংখ্যা','পরিমাণ (লক্ষ টাকা)']);
  for(const [sl,lab,k] of S5R){if(!k){a.push([sl,lab]);continue}a.push([sl,lab,...S5C.map(q=>k==='cmT'?'':v('l5.'+k+'.'+q))])}
  a.push([],['৬. নতুন হিসাব খোলা সংক্রান্ত তথ্য'],['','বিবরণ','অর্জন '+toBn(Y-1),'','লক্ষ্যমাত্রা-'+toBn(Y),'','অর্জন '+x.asOn,''],['','','সংখ্যা','পরিমাণ','সংখ্যা','পরিমাণ','সংখ্যা','পরিমাণ']);
  for(const [sl,k,lab] of S6R)a.push([sl,lab,...S6C.map(q=>v('na.'+k+'.'+q))]);
  a.push(['','মোট']);
  a.push([],['৭. শ্রেণীকৃত/অবলোপনকৃত ঋণ আদায় ও সমন্বয়'],['','বিবরণ','৩১/১২/'+toBn(Y-1)+' স্থিতি','',x.asOn+' পর্যন্ত নগদ আদায়','','পুনঃতফসিলের মাধ্যমে আদায়','','সুদ মওকুফের মাধ্যমে আদায়',''],['','','সংখ্যা','পরিমাণ','সংখ্যা','পরিমাণ','সংখ্যা','পরিমাণ','সংখ্যা','পরিমাণ']);
  for(const [sl,k,lab] of S7R)a.push([sl,lab,...S7C.map(q=>v('rc.'+k+'.'+q))]);
  a.push(['','সর্বমোট']);
  a.push([],['৮. বিআরপিডি-২৩ সংক্রান্ত তথ্য'],[x.asOn+' পর্যন্ত প্রেরিত প্রস্তাব','','৩১/১২/'+toBn(Y)+' পর্যন্ত প্রেরণ করা যাবে',''],['সংখ্যা','পরিমাণ','সংখ্যা','পরিমাণ'],['sc','sa','pc','pa'].map(q=>v('brpd.'+q)));
  a.push([],['৯. নতুন ঋণ হিসাবের তথ্য '+x.mon+' পর্যন্ত'],['ক্রম','হিসাব নম্বর','ঋণের ধরণ','মঞ্জুরীকৃত ঋণ (লক্ষ টাকা)','মঞ্জুরীর তারিখ']);
  (r.g9||[]).forEach((z,i)=>a.push([i+1,z.acc,z.type,z.amt===''?'':parseFloat(z.amt),z.date?fmtD(z.date):'']));
  for(let i=(r.g9||[]).length;i<10;i++)a.push([i+1,'','','','']);
  a.push(['','মোট']);
  const ws=XLSX.utils.aoa_to_sheet(a);ws['!cols']=[{wch:8},{wch:42},...Array(8).fill({wch:14})];
  return ws;
}
async function guTemplate(){
  await gaLoadLib();
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,guSheet({period:GU.period,g:{},g9:[]},'শাখা: '),'Branch');
  XLSX.writeFile(wb,'JBRS At a glance template '+GU.period+'.xlsx');
}
