/* Bridge supplies the selected act's data; Pilot owns PDF drawing and preview. */
let conductType='autopilot',cues=[],bridgePdfLanguage='fr';
function tr(key,values){return window.S2AStrings?.text(key,values,bridgePdfLanguage)||key;}
function loadTechnicalPreview(){return Promise.resolve(window.S2ATechnicalPreview);}
window.S2ABridgePDF=(()=>{
 let pending=null,currentDownload=null,generation=0;
 const post=message=>window.webkit?.messageHandlers.bridgeShow.postMessage(message);
 function request(scope){
  generation++;pending={...scope,requestID:'pdf-'+Date.now()+'-'+Math.random().toString(16).slice(2)};
  post({type:'rundownPDF',...pending});
 }
 function description(cue,types){
  const ids=(cue.cueTypeIds||[cue.cueTypeId]).filter(id=>id&&id!=='none'&&types.has(id));
  if(!ids.length)return cue.description||'';
  return ids.map(id=>{const text=cue.typeDescriptions?.[id]??(!cue.typeDescriptions&&id===ids[0]?cue.description||'':'');return text?(ids.length>1?types.get(id)+' - ':'')+text:'';}).filter(Boolean).join('\n');
 }
 function snapshot(payload){
  conductType=payload.conductType==='manual'?'manual':'autopilot';
  const manual=conductType==='manual',types=new Map([['sound',tr('Son')],['light',tr('Lumière')],['effect','FX'],...(payload.customCueTypes||[]).map(type=>[type.id,type.name])]);
  cues=payload.cues.map(cue=>({...cue,id:cue.id||String(cue.index),imageDataUrl:payload.images?.[String(cue.index)]||null}));
  const roots=cues.filter(cue=>cue.manualKind==='silent'||cue.mediaActions?.some(action=>action.kind==='audio'));
  return {title:payload.title.normalize('NFC'),manual,duration:payload.duration,ordered:cues,
   snapshot:cues.map((cue,index)=>{
    const child=manual&&!!cue.parentMusicId&&!roots.includes(cue),siblings=child?cues.filter(item=>item.parentMusicId===cue.parentMusicId&&!roots.includes(item)):[];
    const root=child?roots.find(item=>item.id===cue.parentMusicId):cue,main=Math.max(1,roots.indexOf(root)+1);
    return {number:manual?(child?main+'.'+(siblings.indexOf(cue)+1):String(main)):String(index+1).padStart(2,'0'),child,showBranch:!child||cues.some(item=>item.id===cue.parentMusicId),lastSibling:child&&siblings.at(-1)?.id===cue.id,
     cue:{...cue,description:description(cue,types).normalize('NFC'),name:cue.name.normalize('NFC')}};
   })};
 }
 function localize(){
  const keys={pdfPreviewClose:'Fermer',pdfPreviewDownload:'Télécharger',pdfPreviewFit:'Ajuster à l’écran'};
  for(const [id,key] of Object.entries(keys))document.getElementById(id).textContent=tr(key);
  for(const [id,key] of [['pdfPreviewZoomOut','Réduire le zoom de la conduite'],['pdfPreviewZoomIn','Agrandir le zoom de la conduite']])document.getElementById(id).setAttribute('aria-label',tr(key));
  window.S2AMaterial?.apply(document.getElementById('pdfPreviewDialog'));
 }
 async function receive(payload){
  if(!pending||payload.requestID!==pending.requestID||payload.workspaceID!==pending.workspaceID||payload.cueID!==pending.cueID)return;
  const received=pending;pending=null;const epoch=++generation;bridgePdfLanguage=payload.language||'fr';
  try{
   const input=snapshot(payload),result=await renderTechnicalPdfSnapshot(input);
   if(epoch!==generation)return;
   currentDownload=received;localize();
   const version=++pdfPreviewGeneration;
   await openGeneratedPdfPreview(result,safeFileName(result.title)+'-conduite-technique.pdf',tr('Conduite technique —')+' '+result.title,version);
  }catch(error){fail(received.requestID,error.message||tr('Impossible d’ouvrir la conduite PDF.'));}
 }
 function fail(requestID,message){if(pending?.requestID===requestID)pending=null;console.error(message);alert(message);}
 document.getElementById('pdfPreviewDownload').addEventListener('click',async event=>{
  event.preventDefault();const filename=event.currentTarget.download;if(!currentDownload||!pdfPreviewUrl)return;
  try{
   const bytes=new Uint8Array(await(await fetch(pdfPreviewUrl)).arrayBuffer());let binary='';
   for(let offset=0;offset<bytes.length;offset+=8192)binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));
   post({type:'saveRundownPDF',...currentDownload,filename,data:btoa(binary)});
  }catch(error){alert(error.message);}
 });
 return {request,receive,fail,snapshot};
})();
