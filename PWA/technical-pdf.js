/* Canonical Pilot PDF engine. Shared unchanged with native Bridge. */
function pdfWinAnsiBytes(text){
  const extra={0x20AC:0x80,0x201A:0x82,0x0192:0x83,0x201E:0x84,0x2026:0x85,0x2020:0x86,0x2021:0x87,0x02C6:0x88,0x2030:0x89,0x0160:0x8A,0x2039:0x8B,0x0152:0x8C,0x017D:0x8E,0x2018:0x91,0x2019:0x92,0x201C:0x93,0x201D:0x94,0x2022:0x95,0x2013:0x96,0x2014:0x97,0x02DC:0x98,0x2122:0x99,0x0161:0x9A,0x203A:0x9B,0x0153:0x9C,0x017E:0x9E,0x0178:0x9F};
  const out=[];
  const normalized=String(text||'').normalize('NFC');
  for(const ch of normalized){
    const cp=ch.codePointAt(0);
    if(cp<=0x7F || (cp>=0xA0&&cp<=0xFF)) out.push(cp);
    else out.push(extra[cp]??0x3F);
  }
  return new Uint8Array(out);
}
function pdfHex(text){return Array.from(pdfWinAnsiBytes(text),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();}
function pdfText(x,y,size,text,bold=false){return `BT /${bold?'F2':'F1'} ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)} Tm <${pdfHex(text)}> Tj ET\n`;}
function pdfFill(r,g,b){return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg\n`;}
function pdfStroke(r,g,b){return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG\n`;}
function pdfRect(x,y,w,h,fill=true){return `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re ${fill?'f':'S'}\n`;}
function pdfRoundedRect(x,y,w,h,r=8){
 const k=.55228475;r=Math.min(r,w/2,h/2);const n=v=>v.toFixed(2);
 return `${n(x+r)} ${n(y)} m ${n(x+w-r)} ${n(y)} l ${n(x+w-r+r*k)} ${n(y)} ${n(x+w)} ${n(y+r-r*k)} ${n(x+w)} ${n(y+r)} c ${n(x+w)} ${n(y+h-r)} l ${n(x+w)} ${n(y+h-r+r*k)} ${n(x+w-r+r*k)} ${n(y+h)} ${n(x+w-r)} ${n(y+h)} c ${n(x+r)} ${n(y+h)} l ${n(x+r-r*k)} ${n(y+h)} ${n(x)} ${n(y+h-r+r*k)} ${n(x)} ${n(y+h-r)} c ${n(x)} ${n(y+r)} l ${n(x)} ${n(y+r-r*k)} ${n(x+r-r*k)} ${n(y)} ${n(x+r)} ${n(y)} c h f\n`;
}
function pdfLine(x1,y1,x2,y2,width=.7){return `${width.toFixed(1)} w ${x1.toFixed(1)} ${y1.toFixed(1)} m ${x2.toFixed(1)} ${y2.toFixed(1)} l S\n`;}
function wrapPdfText(text,maxChars){
  const paras=String(text||'').normalize('NFC').replace(/\r/g,'').split('\n'), lines=[];
  for(const para of paras){
    if(!para.trim()){lines.push('');continue;}
    const words=para.trim().split(/\s+/); let line='';
    for(const word of words){
      if(word.length>maxChars && !line){for(let i=0;i<word.length;i+=maxChars) lines.push(word.slice(i,i+maxChars));continue;}
      const trial=line?line+' '+word:word;
      if(trial.length>maxChars && line){lines.push(line);line=word;}else line=trial;
    }
    if(line)lines.push(line);
  }
  return lines;
}
async function cueImageToJpeg(dataUrl){
  if(!dataUrl)return null;
  return new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const canvas=document.createElement('canvas'); canvas.width=640; canvas.height=360;
        const ctx=canvas.getContext('2d'); ctx.fillStyle='#0d1118';ctx.fillRect(0,0,640,360);
        const scale=Math.min(640/img.naturalWidth,360/img.naturalHeight);
        const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
        ctx.drawImage(img,(640-w)/2,(360-h)/2,w,h);
        const jpeg=canvas.toDataURL('image/jpeg',0.84);
        const bin=atob(jpeg.split(',')[1]); const bytes=new Uint8Array(bin.length);
        for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
        resolve({bytes,width:640,height:360});
      }catch{resolve(null);}
    };
    img.onerror=()=>resolve(null); img.src=dataUrl;
  });
}
function concatBytes(parts){
  const total=parts.reduce((n,p)=>n+p.length,0), out=new Uint8Array(total);let off=0;
  for(const p of parts){out.set(p,off);off+=p.length;}return out;
}
function asciiBytes(s){return new TextEncoder().encode(s);}
function pdfUnicodeHex(text){return String(text).split('').map(char=>char.charCodeAt(0).toString(16).padStart(4,'0')).join('');}
function buildPdfDocument(pages){
  const catalogNum=1,pagesNum=2,fontNum=3,boldNum=4;let nextObj=5;
  for(const page of pages){
   page.pageObj=nextObj++;page.contentObj=nextObj++;
   for(const im of page.images){im.obj=nextObj++;if(im.alpha)im.alphaObj=nextObj++;}
  }
  const fields=[];
  for(const page of pages)for(const field of page.checkboxes||[]){field.obj=nextObj++;fields.push(field);}
  const objects=new Map();
  let acro='';
  if(fields.length){
   const off=nextObj++,on=nextObj++;
   const appearance=(id,mark)=>{
    const content=asciiBytes('1 1 1 rg 0 0 14 14 re f .30 .37 .49 RG 1 w .6 .6 12.8 12.8 re S '+mark);
    objects.set(id,concatBytes([asciiBytes(`<< /Type /XObject /Subtype /Form /BBox [0 0 14 14] /Resources << >> /Length ${content.length} >>\nstream\n`),content,asciiBytes('\nendstream')]));
   };
   appearance(off,'');appearance(on,'.27 .17 .55 RG 1.8 w 3 7 m 6 4 l 11 10 l S');
   acro=` /AcroForm << /Fields [${fields.map(field=>field.obj+' 0 R').join(' ')}] /NeedAppearances false >>`;
   for(const page of pages)for(const field of page.checkboxes||[]){
    const {x,y}=field,value=field.checked?'Yes':'Off';
    objects.set(field.obj,asciiBytes(`<< /Type /Annot /Subtype /Widget /FT /Btn /F 4 /T (${field.name||'item-'+field.obj}) /TU <FEFF${pdfUnicodeHex(field.label)}> /Rect [${x} ${y} ${x+14} ${y+14}] /P ${page.pageObj} 0 R /V /${value} /AS /${value} /AP << /N << /Off ${off} 0 R /Yes ${on} 0 R >> >> >>`));
   }
  }
  objects.set(catalogNum,asciiBytes(`<< /Type /Catalog /Pages ${pagesNum} 0 R${acro} >>`));
  objects.set(pagesNum,asciiBytes(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(p=>`${p.pageObj} 0 R`).join(' ')}] >>`));
  objects.set(fontNum,asciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'));
  objects.set(boldNum,asciiBytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'));
  for(const page of pages){
    const xobjs=page.images.length?` /XObject << ${page.images.map((im,i)=>`/Im${i+1} ${im.obj} 0 R`).join(' ')} >>`:'';
    const annots=page.checkboxes?.length?` /Annots [${page.checkboxes.map(field=>field.obj+' 0 R').join(' ')}]`:'';
    objects.set(page.pageObj,asciiBytes(`<< /Type /Page /Parent ${pagesNum} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontNum} 0 R /F2 ${boldNum} 0 R >>${xobjs} >> /Contents ${page.contentObj} 0 R${annots} >>`));
    const content=asciiBytes(page.content);
    objects.set(page.contentObj,concatBytes([asciiBytes(`<< /Length ${content.length} >>\nstream\n`),content,asciiBytes('\nendstream')]));
    for(const im of page.images){
      const imageHeader=`<< /Type /XObject /Subtype /Image /Width ${im.width} /Height ${im.height} /BitsPerComponent 8`;
      const imageStream=(bytes,properties)=>concatBytes([asciiBytes(`${imageHeader} ${properties} /Length ${bytes.length} >>\nstream\n`),bytes,asciiBytes('\nendstream')]);
      const format=im.alpha?`/FlateDecode /SMask ${im.alphaObj} 0 R`:'/DCTDecode';
      objects.set(im.obj,imageStream(im.bytes,`/ColorSpace /DeviceRGB /Filter ${format}`));
      if(im.alpha)objects.set(im.alphaObj,imageStream(im.alpha,'/ColorSpace /DeviceGray /Filter /FlateDecode'));
    }
  }
  const parts=[asciiBytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], offsets=[0];let pos=parts[0].length;
  for(let n=1;n<nextObj;n++){
    offsets[n]=pos;const body=objects.get(n),part=concatBytes([asciiBytes(`${n} 0 obj\n`),body,asciiBytes('\nendobj\n')]);parts.push(part);pos+=part.length;
  }
  const xrefPos=pos;let xref=`xref\n0 ${nextObj}\n0000000000 65535 f \n`;
  for(let n=1;n<nextObj;n++)xref+=`${String(offsets[n]).padStart(10,'0')} 00000 n \n`;
  xref+=`trailer\n<< /Size ${nextObj} /Root ${catalogNum} 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  parts.push(asciiBytes(xref));return concatBytes(parts);
}
function technicalMediaCounts(ordered){
 const files={audio:new Set(),video:new Set()};
 for(const cue of ordered)for(const action of cue.mediaActions||[])if(files[action.kind])files[action.kind].add(action.assetKey||action.path||action.id||action.name);
 return {audio:files.audio.size,video:files.video.size};
}
let technicalHeaderImagePromise=null;
async function loadTechnicalHeaderImage(){
 if(location.protocol==='file:'&&!window.S2ATechnicalHeader)await loadClassicScript('./technical-header-data.js',()=>typeof window.S2ATechnicalHeader==='string');
 if(!technicalHeaderImagePromise)technicalHeaderImagePromise=loadTechnicalHeaderImageFromSource(location.protocol==='file:'?window.S2ATechnicalHeader:'./assets/conduite-header.webp').catch(error=>{technicalHeaderImagePromise=null;throw error;});
 return technicalHeaderImagePromise;
}
function loadTechnicalHeaderImageFromSource(source){
 return new Promise((resolve,reject)=>{
  const image=new Image();image.onload=()=>{try{
   const canvas=document.createElement('canvas');canvas.width=1190;canvas.height=200;
   const ctx=canvas.getContext('2d'),scale=Math.max(canvas.width/image.naturalWidth,canvas.height/image.naturalHeight);
   const sourceWidth=canvas.width/scale,sourceHeight=canvas.height/scale;
   const sx=(image.naturalWidth-sourceWidth)/2,sy=Math.max(0,Math.min(image.naturalHeight-sourceHeight,image.naturalHeight*.42-sourceHeight/2));
   ctx.drawImage(image,sx,sy,sourceWidth,sourceHeight,0,0,canvas.width,canvas.height);
   const shade=ctx.createLinearGradient(0,0,canvas.width,0);shade.addColorStop(0,'rgba(2,8,24,.62)');shade.addColorStop(.65,'rgba(2,8,24,.32)');shade.addColorStop(1,'rgba(2,8,24,.12)');ctx.fillStyle=shade;ctx.fillRect(0,0,canvas.width,canvas.height);
   const bottom=ctx.createLinearGradient(0,120,0,200);bottom.addColorStop(0,'rgba(2,8,24,0)');bottom.addColorStop(1,'rgba(2,8,24,.45)');ctx.fillStyle=bottom;ctx.fillRect(0,120,canvas.width,80);
   const binary=atob(canvas.toDataURL('image/jpeg',.9).split(',')[1]),bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));resolve({bytes,width:canvas.width,height:canvas.height});
  }catch(error){reject(error);}};
  image.onerror=()=>reject(new Error(tr('Le visuel de l’en-tête est indisponible.')));image.src=source;
 });
}
async function loadTechnicalQrImage(){
 if(!window.S2ATechnicalQr)await loadClassicScript('./technical-qr-data.js',()=>typeof window.S2ATechnicalQr?.dataUrl==='string');
 const qr=window.S2ATechnicalQr;return {bytes:dataUrlToBytes(qr.dataUrl),width:qr.width,height:qr.height};
}
function pdfHeaderTitleLines(title){
 const ctx=document.createElement('canvas').getContext('2d');ctx.font='bold 20px Arial';
 const lines=[];let line='';
 for(const word of title.split(/\s+/)){
  const trial=line?line+' '+word:word;
  if(line&&ctx.measureText(trial).width>445){lines.push(line);line='';}
  for(const char of word){if(ctx.measureText(line+char).width>445){lines.push(line);line='';}line+=char;}
  line+=' ';
 }
 if(line.trim())lines.push(line.trim());return lines.slice(0,2).map(part=>part.trim());
}
function pdfAccentFill(manual=conductType==='manual'){return manual?pdfFill(.44,.24,.68):pdfFill(.14,.40,.76);}
function pdfPageHeader(page,title,ordered,pageIndex,headerImage,qrImage,manual=conductType==='manual',filterLabel=''){
 page.images.push({...headerImage});
 page.content+=`q 595 0 0 100 0 742 cm /Im1 Do Q\n`;
 page.images.push({...qrImage});page.content+='q\n'+pdfRoundedRect(495,750,84,84,6).replace('h f\n','h W n\n')+`q 84 0 0 84 495 750 cm /Im2 Do Q\nQ\n`;
 page.content+=pdfAccentFill(manual)+pdfRect(0,742,595,3,true);
 page.content+=(manual?pdfFill(.86,.77,1):pdfFill(.69,.85,1))+pdfText(36,811,9,tr('CONDUITE TECHNIQUE'),true);
 const titleLines=pdfHeaderTitleLines(title);let ty=787;
 for(const line of titleLines){page.content+=pdfFill(1,1,1)+pdfText(36,ty,20,line,true);ty-=22;}
 const lastTime=ordered.length?fmt(ordered[ordered.length-1].time):'00:00.0',counts=technicalMediaCounts(ordered);
 const media=tr('{count} fichier(s) audio',{count:counts.audio})+(counts.video?' • '+tr('{count} fichier(s) vidéo',{count:counts.video}):'');
 page.content+=(manual?pdfFill(.92,.87,.98):pdfFill(.83,.90,.98))+pdfText(36,751,8,`${ordered.length} Cue${ordered.length>1?'s':''} • ${tr("Dernière Cue :")} ${lastTime} • ${media}`);
 page.content+=pdfFill(.34,.38,.45)+pdfText(36,731,8,tr('Temps écoulé (temps restant avant la fin)'));
 if(filterLabel)page.content+=pdfAccentFill(manual)+pdfText(36,715,8,filterLabel,true);
 if(pageIndex>0)page.content+=(manual?pdfFill(.86,.77,1):pdfFill(.69,.85,1))+pdfText(438,811,8,tr('PAGE')+' '+(pageIndex+1),true);
}
function pdfCueLayout(entry,idx){
 const cue=entry.cue;
 const names=wrapPdfText(cue.name||`Cue ${idx+1}`,36);
 const descriptions=wrapPdfText(cue.description||tr('Aucune description'),52);
 const media=(cue.mediaActions||[]).flatMap(a=>wrapPdfText(a.kind==='stopAll'?`${tr('ARRÊT TOUS LES MÉDIAS')} • ${a.transition==='fade'?`${tr("FONDU")} ${Number(a.fadeDuration||3).toFixed(1)} s`:'CUT'}`:`${a.kind==='video'?tr('VIDÉO'):'AUDIO'} • ${a.name} • IN ${fmt(a.inPoint||0)} / OUT ${fmt(a.outPoint||a.duration||0)}${mediaLoops(a)?' • LOOP':''}${a.kind==='video'?` • ${a.muted?tr('MUETTE'):tr('SON ACTIF')}`:` • ${a.transition==='fade'?`${tr("FONDU")} ${Number(a.fadeDuration||3).toFixed(1)} s`:'CUT'}`}`,58));
 return {names,descriptions,media};
}
function pdfCueBlock(page,entry,idx,top,layout,context={manual:conductType==='manual',duration:projectDuration()}){
 const {cue,image}=entry,{names,descriptions,media}=layout,{manual,duration}=context;
 const blockH=Math.max(122,28+names.length*12+descriptions.length*10+(media.length?14+media.length*9:0));
 const bottom=top-blockH,child=manual&&(entry.child??isManualInternalCue(cue)),inset=child?24:0;
 if(child&&entry.showBranch!==false){
  const last=entry.lastSibling??(()=>{const siblings=manualChildren(cues.find(c=>c.id===cue.parentMusicId));return siblings[siblings.length-1]?.id===cue.id;})();
  const junction=top-26,trunkBottom=last?junction:bottom-10;
  page.content+=pdfFill(.66,.60,.75)+pdfRect(44,trunkBottom,1.5,top+10-trunkBottom,true)+pdfRect(44,junction,16,1.5,true);
 }
 page.content+=pdfFill(.965,.972,.982)+pdfRoundedRect(36+inset,bottom,523-inset,blockH-6,9);
 page.content+=pdfAccentFill(manual)+pdfRoundedRect(44+inset,bottom+12,3,blockH-30,1.5);
 page.content+=pdfFill(.10,.12,.16)+pdfText(52+inset,top-22,8,`CUE ${entry.number??String(idx+1).padStart(2,'0')}`,true);
 page.content+=pdfAccentFill(manual)+pdfText(52+inset,top-40,12,manual?(child?'+'+fmt(cue.relativeTime):'GO'):fmt(cue.time),true);
 if(manual)page.content+=pdfAccentFill(manual)+pdfText(52+inset,top-54,7,child?(cue.waitForGo===true?'Wait':'Next'):'Go',true);
 if(child&&entry.showBranch===false)page.content+=pdfFill(.34,.38,.45)+pdfText(52+inset,top-68,8,fmt(cue.time));
 if(!manual)page.content+=pdfFill(.34,.38,.45)+pdfText(52+inset,top-56,9,`(-${fmt(Math.max(0,duration-cue.time))})`);
 let ty=top-20;
 page.content+=pdfFill(.07,.09,.13);for(const line of names){page.content+=pdfText(137+inset,ty,10,line,true);ty-=12;}
 ty-=3;page.content+=pdfFill(.34,.38,.45);for(const line of descriptions){page.content+=pdfText(137+inset,ty,8,line);ty-=10;}
 if(media.length){ty-=3;page.content+=pdfAccentFill(manual)+pdfText(137+inset,ty,7,tr('MÉDIAS'),true);ty-=11;page.content+=pdfFill(.25,.29,.35);for(const line of media){page.content+=pdfText(137+inset,ty,7,line);ty-=9;}}
 if(image){const imIndex=page.images.length+1;page.images.push({...image});const iw=142,ih=79.9,ix=401,iy=bottom+(blockH-6-ih)/2;page.content+=pdfFill(.05,.06,.08)+pdfRoundedRect(ix-3,iy-3,iw+6,ih+6,5);page.content+=`q ${iw} 0 0 ${ih.toFixed(1)} ${ix} ${iy.toFixed(1)} cm /Im${imIndex} Do Q\n`;}
 return blockH+10;
}
function pdfPageFooter(page,pageIndex,pageCount,manual=conductType==='manual'){
 page.content+=pdfAccentFill(manual)+pdfRect(0,0,595,48,true);
 page.content+=pdfFill(1,1,1)+pdfText(36,30,7,tr('Toute reproduction non autorisée par l’artiste est interdite.'));
 page.content+=pdfText(36,15,7,tr('Créé avec S2A Pilot - S2A Production')+' - www.s2a-production.com');
 page.content+=pdfText(500,15,7,`Page ${pageIndex+1} / ${pageCount}`);
}

async function renderTechnicalPdfSnapshot({title,manual,duration,ordered,snapshot,printedFilter=''}){
 const prepared=[];
 for(const entry of snapshot)prepared.push({...entry,image:await cueImageToJpeg(entry.cue.imageDataUrl)});
 const firstVisual=prepared.find(entry=>entry.image);
 const headerImage=firstVisual?await loadTechnicalHeaderImageFromSource(firstVisual.cue.imageDataUrl):await loadTechnicalHeaderImage(),qrImage=await loadTechnicalQrImage(),pages=[];let page=null,y=0,count=0;
 function newPage(){page={content:'',images:[]};pages.push(page);pdfPageHeader(page,manual?title+' - '+tr('Spectacle'):title,ordered,pages.length-1,headerImage,qrImage,manual,printedFilter);y=printedFilter?704:720;count=0;}
 newPage();
 for(let idx=0;idx<prepared.length;idx++){
  const entry=prepared[idx],layout=pdfCueLayout(entry,idx),height=Math.max(122,28+layout.names.length*12+layout.descriptions.length*10+(layout.media.length?14+layout.media.length*9:0))+10;
  if(count&&(count===5||y-height<54))newPage();
  // Very long descriptions continue on another page rather than being lost or crossing the footer.
  const chunks=[];let names=[...layout.names],descriptions=[...layout.descriptions],media=[...layout.media];
  do{
   const part={names:[],descriptions:[],media:[]};let available=y-54-38;
   while(names.length&&available>=12){part.names.push(names.shift());available-=12;}
   while(!names.length&&descriptions.length&&available>=10){part.descriptions.push(descriptions.shift());available-=10;}
   if(!names.length&&!descriptions.length&&media.length&&available>=23){available-=14;while(media.length&&available>=9){part.media.push(media.shift());available-=9;}}
   chunks.push(part);y-=pdfCueBlock(page,entry,idx,y,part,{manual,duration});count++;
   if(names.length||descriptions.length||media.length)newPage();
  }while(names.length||descriptions.length||media.length);
 }
 for(let i=0;i<pages.length;i++)pdfPageFooter(pages[i],i,pages.length,manual);
 return{bytes:buildPdfDocument(pages),title,pages};
}
