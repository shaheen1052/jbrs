/* ================= At a glance (এক নজরে): download as Excel in the report layout =================
   Same nine sections, order, merged headings and borders as the printed report. Unicode Bangla (Nikosh),
   Bangla digits. Figures are written as they appear in the report (text), so the sheet prints like JBRS. */
let GX_LIB=null;
function gxLoad(){
  if(window.ExcelJS)return Promise.resolve();
  return GX_LIB||(GX_LIB=new Promise((ok,no)=>{const s=document.createElement('script');s.src='/vendor/exceljs.min.js';s.onload=ok;s.onerror=()=>{GX_LIB=null;no(new Error('Could not load the Excel maker. Check the internet connection.'))};document.head.appendChild(s)}));
}
const GX_FONT='Nikosh',GX_COLS=11; // A: ক্রম, B: label, C..K: figures
const GX_THIN={style:'thin',color:{argb:'FF000000'}};
function gxSheet(wb,r,name){
  const ws=wb.addWorksheet(name,{pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,horizontalCentered:true,
    margins:{left:0.4,right:0.4,top:0.5,bottom:0.5,header:0.2,footer:0.2}},views:[{showGridLines:false}]});
  ws.columns=[{width:6},{width:34},...Array(GX_COLS-2).fill({width:12.5})];
  const g=r.g||{},g9=r.g9||[],c=gcalc(g,g9,r.period),x=gctx(r.period),Y=x.Y;
  const o=office(r.office);
  const N=k=>{const v=parseFloat(g[k]);return isNaN(v)?'':toBn(fmtN(v))};
  const Cv=(k,f)=>{const v=c[k];return v===null||v===undefined||!isFinite(v)?(f==='p'?'-':''):gfmt(v,f)};
  let row=1;
  const L=n=>String.fromCharCode(64+n);
  const put=(r0,c0,v,st={},r1=r0,c1=c0)=>{
    if(r1!==r0||c1!==c0)ws.mergeCells(r0,c0,r1,c1);
    const cell=ws.getCell(r0,c0);cell.value=v===undefined?'':v;
    cell.font={name:GX_FONT,size:st.size||11,bold:!!st.bold};
    cell.alignment=st.h==='right'?{vertical:'middle',horizontal:'right',shrinkToFit:true}:{vertical:'middle',horizontal:st.h||'center',wrapText:true};
    if(st.fill)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:st.fill}};
    if(st.border!==false)for(let rr=r0;rr<=r1;rr++)for(let cc=c0;cc<=c1;cc++){const k=ws.getCell(rr,cc);k.border={top:GX_THIN,left:GX_THIN,bottom:GX_THIN,right:GX_THIN};if(st.fill&&(rr!==r0||cc!==c0))k.fill=cell.fill}
  };
  const H={bold:true,fill:'FFF2F2F2'},T={h:'left'},Nm={h:'right'},Cc={h:'right',fill:'FFF7F7F7'},Sm={h:'right',bold:true,fill:'FFF7F7F7'};
  const sec=(no,t,unit,c0=1,c1=GX_COLS)=>{put(row,c0,toBn(no)+'. '+t,{bold:true,h:'left',border:false,size:12},row,unit?c1-2:c1);if(unit)put(row,c1-1,unit,{h:'right',border:false},row,c1);ws.getRow(row).height=20;row++};
  // title
  put(row,2,'জনতা ব্যাংক পিএলসি.',{bold:true,size:15,border:false},row,GX_COLS);ws.getRow(row).height=24;row++;
  put(row,2,(o?(o.nameBn||o.name):r.office)+(r.sources?' (একীভূত)':''),{bold:true,size:12,border:false},row,GX_COLS);row++;
  put(row,2,'এক নজরে '+x.asOn+' ভিত্তিক তথ্যাবলী :-',{bold:true,size:12,border:false},row,GX_COLS);row++;
  try{if(wb._gxLogo===undefined)wb._gxLogo=wb.addImage({base64:LOGO.split(',')[1],extension:'png'});const id=wb._gxLogo;ws.addImage(id,{tl:{col:0.15,row:0.1},ext:{width:46,height:46}})}catch(e){}
  row++;
  // header details: two per row
  const hv=([k,,t])=>t==='date'?(g[k]?toBn(fmtD(g[k])):''):t==='number'?N(k):(g[k]?toBn(g[k]):'');
  for(let i=0;i<GHEAD.length;i+=2){
    const a=GHEAD[i],b=GHEAD[i+1];
    put(row,1,a[1],{h:'left',bold:true},row,2);put(row,3,hv(a),{h:'left'},row,6);
    if(b){put(row,7,b[1],{h:'left',bold:true},row,9);put(row,10,hv(b),{h:'left'},row,11)}
    ws.getRow(row).height=30;row++;
  }
  row++;
  // 1
  sec('1','বিভিন্ন ব্যবসায়িক সূচকের লক্ষ্যমাত্রা ও অর্জনের তথ্য','(কোটি টাকায়)',1,8);
  ['ক্রম','খাতের নাম','অর্জন/'+toBn(Y-2),'অর্জন/'+toBn(Y-1),'লক্ষ্যমাত্রা/'+toBn(Y),'আনুপাতিক লক্ষ্যমাত্রা '+x.asOn,'অর্জন '+x.asOn,'অর্জনের হার'].forEach((t,i)=>put(row,i+1,t,H));
  ws.getRow(row).height=34;row++;
  for(const [sl,k,lab,ty] of S1){
    let v;
    if(ty==='grow'||ty==='flow')v=[[N(k+'.y2'),Nm],[N(k+'.y1'),Nm],[N(k+'.t'),Nm],[Cv(k+'.p'),Cc],[N(k+'.a'),Nm],[Cv(k+'.r','p'),Cc]];
    else if(ty==='sum')v=['y2','y1','t','p','a'].map(q=>[Cv(k+'.'+q),Sm]).concat([[Cv(k+'.r','p'),Sm]]);
    else if(ty==='cl')v=[[N('cl.y2'),Nm],[N('cl.y1'),Nm],[Cv('cl.t'),Cc],[Cv('cl.p'),Cc],[N('cl.a'),Nm],[Cv('cl.r','p'),Cc]];
    else v=['y2','y1','t','p','a','r'].map(q=>[Cv(k+'.'+q,'p'),Cc]);
    put(row,1,toBn(sl));put(row,2,lab,{h:'left',bold:ty==='sum'});v.forEach(([t,s],i)=>put(row,3+i,t,s));row++;
  }
  row++;
  // 2, 3, 4 side by side
  const yh=YC.map((y,i)=>toBn(Y-2+i)+' (%)');
  put(row,1,'২. আমানতের মিশ্রণ',{bold:true,h:'left',border:false,size:12},row,5);put(row,6,'৩. কস্ট অব ফান্ড সংক্রান্ত তথ্য',{bold:true,h:'left',border:false,size:12},row,8);put(row,9,'৪. ADR (স্টাফ ঋণ ব্যতীত)',{bold:true,h:'left',border:false,size:12},row,11);row++;
  put(row,1,'',H,row,2);yh.forEach((t,i)=>{put(row,3+i,t,H);put(row,6+i,t,H);put(row,9+i,t,H)});row++;
  put(row,1,'স্বল্প সুদের আমানত',T,row,2);YC.forEach((y,i)=>{put(row,3+i,N('mix.low.'+y),Nm);put(row,6+i,N('cof.'+y),Nm,row+1,6+i);put(row,9+i,N('adr.'+y),Nm,row+1,9+i)});row++;
  put(row,1,'উচ্চ সুদের আমানত',T,row,2);YC.forEach((y,i)=>put(row,3+i,Cv('mix.high.'+y),Cc));row++;
  row++;
  // 5
  sec('5','ঋণ ও অগ্রিম সংক্রান্ত তথ্যাদি','(কোটি টাকায়)',1,9);
  put(row,1,'মোট ঋণ ও অগ্রিম',H,row,2);put(row,3,'স্টাফ লোন',H,row,4);put(row,5,'কৃষি ও তদারকি ঋণ',H,row,6);put(row,7,'স্টাফ লোন, কৃষি ও তদারকি ঋণ বাদে',H,row,9);ws.getRow(row).height=30;row++;
  put(row,1,Cv('l5.total'),Cc,row,2);put(row,3,N('l5.staff'),Nm,row,4);put(row,5,N('l5.agri'),Nm,row,6);put(row,7,Cv('l5.net'),Cc,row,9);row+=2;
  put(row,1,'বিবরণ',H,row+1,2);put(row,3,toBn(Y-1)+' সালে বিতরণকৃত ঋণ',H,row,4);put(row,5,'লক্ষ্যমাত্রা-'+toBn(Y),H);put(row,6,x.asOn+' পর্যন্ত বিতরণ',H,row,7);row++;
  ['সংখ্যা','পরিমাণ (লক্ষ টাকা)','পরিমাণ (লক্ষ টাকা)','সংখ্যা','পরিমাণ (লক্ষ টাকা)'].forEach((t,i)=>put(row,3+i,t,H));ws.getRow(row).height=30;row++;
  for(const [sl,lab,k] of S5R){
    put(row,1,toBn(sl));
    if(!k){put(row,2,lab,{h:'left',bold:true},row,7);row++;continue}
    put(row,2,lab,{h:'left',bold:k==='cmT'});S5C.forEach((q,i)=>put(row,3+i,k==='cmT'?Cv('l5.cmT.'+q):N('l5.'+k+'.'+q),k==='cmT'?Sm:Nm));row++;
  }
  row++;
  // 6
  sec('6','নতুন হিসাব খোলা সংক্রান্ত তথ্য','(পরিমাণ লক্ষ টাকায়)',1,8);
  put(row,1,'বিবরণ',H,row+1,2);put(row,3,'অর্জন '+toBn(Y-1),H,row,4);put(row,5,'লক্ষ্যমাত্রা-'+toBn(Y),H,row,6);put(row,7,'অর্জন '+x.asOn,H,row,8);row++;
  for(let i=0;i<3;i++){put(row,3+i*2,'সংখ্যা',H);put(row,4+i*2,'পরিমাণ',H)}row++;
  for(const [sl,k,lab] of S6R){put(row,1,toBn(sl));put(row,2,lab,T);S6C.forEach((q,i)=>put(row,3+i,N('na.'+k+'.'+q),Nm));row++}
  put(row,1,'');put(row,2,'মোট',{h:'left',bold:true});S6C.forEach((q,i)=>put(row,3+i,Cv('na.tot.'+q),Sm));row+=2;
  // 7
  sec('7','শ্রেণীকৃত/অবলোপনকৃত ঋণ আদায় ও সমন্বয়','(পরিমাণ লক্ষ টাকায়)',1,10);
  put(row,1,'বিবরণ',H,row+1,2);
  ['৩১/১২/'+toBn(Y-1)+' তারিখ ভিত্তিক স্থিতি',x.asOn+' পর্যন্ত নগদ আদায়',x.asOn+' পর্যন্ত পুনঃতফসিলের মাধ্যমে আদায়',x.asOn+' পর্যন্ত সুদ মওকুফের মাধ্যমে আদায়'].forEach((t,i)=>put(row,3+i*2,t,H,row,4+i*2));
  ws.getRow(row).height=34;row++;
  for(let i=0;i<4;i++){put(row,3+i*2,'সংখ্যা',H);put(row,4+i*2,'পরিমাণ',H)}row++;
  for(const [sl,k,lab] of S7R){put(row,1,toBn(sl));put(row,2,lab,T);S7C.forEach((q,i)=>put(row,3+i,N('rc.'+k+'.'+q),Nm));row++}
  put(row,1,'');put(row,2,'সর্বমোট',{h:'left',bold:true});S7C.forEach((q,i)=>put(row,3+i,Cv('rc.tot.'+q),Sm));row+=2;
  // 8
  sec('8','বিআরপিডি-২৩ সংক্রান্ত তথ্য','(পরিমাণ লক্ষ টাকায়)',1,6);
  put(row,1,x.asOn+' পর্যন্ত প্রেরিত প্রস্তাব',H,row,3);put(row,4,'৩১/১২/'+toBn(Y)+' পর্যন্ত প্রেরণ করা যাবে',H,row,6);row++;
  put(row,1,'সংখ্যা',H,row,2);put(row,3,'পরিমাণ',H);put(row,4,'সংখ্যা',H,row,5);put(row,6,'পরিমাণ',H);row++;
  put(row,1,N('brpd.sc'),Nm,row,2);put(row,3,N('brpd.sa'),Nm);put(row,4,N('brpd.pc'),Nm,row,5);put(row,6,N('brpd.pa'),Nm);row+=2;
  // 9
  const src=g9.some(z=>z._src);
  sec('9','নতুন ঋণ হিসাবের তথ্য (সকল প্রকার কৃষি ঋণ, পার্সোনাল ঋণ, এসওডি, তদারকি ঋণ ও স্টাফ ঋণ ব্যতীত) '+x.mon+' পর্যন্ত','',1,GX_COLS);
  ws.getRow(row-1).height=34;
  // columns: ক্রম | (শাখা) | হিসাব নম্বর | ঋণের ধরণ | মঞ্জুরীকৃত ঋণ | মঞ্জুরীর তারিখ
  const C9=src?[[1,1],[2,2],[3,4],[5,7],[8,9],[10,11]]:[[1,1],[2,3],[4,6],[7,8],[9,10]];
  const hd=src?['ক্রম','শাখা','হিসাব নম্বর','ঋণের ধরণ','মঞ্জুরীকৃত ঋণ (লক্ষ টাকা)','মঞ্জুরীর তারিখ']:['ক্রম','হিসাব নম্বর','ঋণের ধরণ','মঞ্জুরীকৃত ঋণ (লক্ষ টাকা)','মঞ্জুরীর তারিখ'];
  hd.forEach((t,i)=>put(row,C9[i][0],t,H,row,C9[i][1]));ws.getRow(row).height=30;row++;
  g9.forEach((z,i)=>{
    const a=parseFloat(z.amt);
    const v=src?[[toBn(i+1),{}],[bnName(z._src),T],[toBn(z.acc||''),{}],[toBn(z.type||''),T],[isNaN(a)?'':toBn(fmtN(a)),Nm],[z.date?toBn(fmtD(z.date)):'',{}]]
               :[[toBn(i+1),{}],[toBn(z.acc||''),{}],[toBn(z.type||''),T],[isNaN(a)?'':toBn(fmtN(a)),Nm],[z.date?toBn(fmtD(z.date)):'',{}]];
    v.forEach(([t,s],j)=>put(row,C9[j][0],t,s,row,C9[j][1]));row++;
  });
  if(!g9.length){put(row,1,'-',{},row,GX_COLS);row++}
  const ai=src?3:2;
  put(row,1,'',{},row,C9[ai-1][1]);put(row,C9[ai][0],'মোট',{bold:true,h:'right'},row,C9[ai][1]);put(row,C9[ai+1][0],Cv('s9.tot'),Sm,row,C9[ai+1][1]);put(row,C9[ai+2][0],'',{},row,C9[ai+2][1]);row+=3;
  // signatures
  put(row,1,'কর্মকর্তা',{bold:true,border:false},row,3);put(row,8,o&&o.level==='BR'?'ব্যবস্থাপক':'অফিস প্রধান',{bold:true,border:false},row,11);
  ws.getCell(row,1).border={top:GX_THIN};ws.getCell(row,8).border={top:GX_THIN};
  for(let i=1;i<=row;i++)if(!ws.getRow(i).height)ws.getRow(i).height=19;
  ws.pageSetup.printArea='A1:'+L(GX_COLS)+row;
  return ws;
}
const gxSheetName=(t,used)=>{let s=String(t).replace(/[\[\]:*?\/\\]/g,' ').replace(/\s+/g,' ').trim().slice(0,31)||'Sheet';let n=s,i=2;while(used.has(n))n=s.slice(0,28)+' '+(i++);used.add(n);return n};
async function gxSave(wb,fname){
  const buf=await wb.xlsx.writeBuffer();
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=fname;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);
}
const gxEnName=code=>{const o=office(code);return String(o?o.name:code).replace(/,.*$/,'').replace(/[^\w\- ]/g,'').trim()};
/* one report (a branch, or the consolidated report on screen) */
async function gxOne(r){
  if(!r)throw new Error('Nothing to download.');
  await gxLoad();
  const wb=new ExcelJS.Workbook();wb.creator='JBRS';
  gxSheet(wb,r,gxSheetName(r.sources?'একীভূত':bnName(r.office),new Set()));
  await gxSave(wb,'At a glance '+gxEnName(r.office)+(r.sources?' consolidated':'')+' '+r.period+'.xlsx');
}
/* Area Office: consolidated of all submitted branches + one sheet per branch */
async function gxAll(){
  const c=S.collect;if(!c||!c.list.length)throw new Error('No submitted branch reports for this month.');
  await gxLoad();
  const list=c.list.slice().sort((a,b)=>String(a.office).localeCompare(String(b.office)));
  const t=consolidateGlance(list.map(x=>({core:{g:x.data.g||{},g9:x.data.g9||[],office:x.office}})));
  const own=await api('/report?office='+encodeURIComponent(S.user.office)+'&leaf=gl_branch&period='+c.period).catch(()=>({}));
  const keepH=own.report&&own.report.data?Object.fromEntries(Object.entries(own.report.data.g||{}).filter(([k])=>k.startsWith('h.'))):{};
  const wb=new ExcelJS.Workbook();wb.creator='JBRS';const used=new Set();
  gxSheet(wb,{office:S.user.office,leaf:'gl_branch',period:c.period,g:{...t.g,...keepH},g9:t.g9,sources:list.map(x=>x.office)},gxSheetName('একীভূত ('+toBn(list.length)+' শাখা)',used));
  for(const x of list)gxSheet(wb,{office:x.office,leaf:'gl_branch',period:c.period,g:x.data.g||{},g9:x.data.g9||[]},gxSheetName(bnName(x.office),used));
  const miss=childBranches().filter(k=>!list.some(x=>x.office===k.code));
  await gxSave(wb,'At a glance consolidated '+c.period+'.xlsx');
  toast('Excel downloaded: consolidated + '+list.length+' branches.'+(miss.length?' Not submitted yet: '+miss.length+'.':''));
}
