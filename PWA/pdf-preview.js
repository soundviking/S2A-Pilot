/* Canonical Pilot PDF preview controller, also used by Bridge. */
const pdfPreviewElement=id=>document.getElementById(id);
let pdfPreviewUrl=null,pdfPreviewDispose=null,pdfPreviewGeneration=0;
function closePdfPreview(){
 pdfPreviewGeneration++;pdfPreviewElement('pdfPreviewDialog').close();
 if(pdfPreviewDispose){pdfPreviewDispose();pdfPreviewDispose=null;}
 pdfPreviewElement('pdfPreviewPages').replaceChildren();
 if(pdfPreviewUrl){URL.revokeObjectURL(pdfPreviewUrl);pdfPreviewUrl=null;}
 pdfPreviewElement('pdfPreviewDownload').removeAttribute('href');
}
async function openGeneratedPdfPreview({bytes,title,pages},filename,heading,generation){
 if(generation!==pdfPreviewGeneration)return;
  if(pdfPreviewDispose)pdfPreviewDispose();if(pdfPreviewUrl)URL.revokeObjectURL(pdfPreviewUrl);
  pdfPreviewUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const link=pdfPreviewElement('pdfPreviewDownload');link.href=pdfPreviewUrl;link.download=filename;
  pdfPreviewElement('pdfPreviewTitle').textContent=heading;document.body.append(pdfPreviewElement('pdfPreviewDialog'));pdfPreviewElement('pdfPreviewDialog').showModal();
  const zoom=pdfPreviewElement('pdfPreviewDialog').querySelector('.pdfPreviewZoom');zoom.hidden=false;
  try{
   const preview=await loadTechnicalPreview();if(generation!==pdfPreviewGeneration)return;
   pdfPreviewDispose=preview.mountTechnicalPreview(pages,title,{
    container:pdfPreviewElement('pdfPreviewPages'),minus:pdfPreviewElement('pdfPreviewZoomOut'),plus:pdfPreviewElement('pdfPreviewZoomIn'),label:pdfPreviewElement('pdfPreviewZoomLabel'),fit:pdfPreviewElement('pdfPreviewFit')
   });
  }catch(previewError){
   if(generation!==pdfPreviewGeneration)return;
   zoom.hidden=true;const message=document.createElement('p');message.textContent=tr('L’aperçu est indisponible. Votre PDF est prêt : utilisez Télécharger.');message.setAttribute('role','status');pdfPreviewElement('pdfPreviewPages').replaceChildren(message);console.warn('PDF preview unavailable; PDF download remains available.');
  }
}

function installPdfPreview(){
 const close=pdfPreviewElement('pdfPreviewClose'),dialog=pdfPreviewElement('pdfPreviewDialog');
 if(!close||!dialog||dialog.dataset.pdfPreviewInstalled)return;
 dialog.dataset.pdfPreviewInstalled='true';close.addEventListener('click',closePdfPreview);
 dialog.addEventListener('cancel',event=>{event.preventDefault();closePdfPreview();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installPdfPreview);else installPdfPreview();
