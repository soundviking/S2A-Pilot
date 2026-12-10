const fs=require('node:fs');
module.exports=()=>{
 const shell=fs.readFileSync('S2A-Copilot/Show/index.html','utf8');
 const dialog=fs.readFileSync('PWA/index.html','utf8').match(/<dialog id="copilotDialog"[\s\S]*?<\/dialog>/)[0];
 if(shell.split('<!-- COPILOT_DIALOG -->').length!==2)throw Error('Expected exactly one shared dialog placeholder');
 const preview=fs.readFileSync('PWA/index.html','utf8').match(/<dialog id="pdfPreviewDialog"[\s\S]*?<\/dialog>/)[0];
 return shell.replace('<!-- COPILOT_DIALOG -->',dialog).replace('<!-- PDF_PREVIEW_DIALOG -->',preview);
};
