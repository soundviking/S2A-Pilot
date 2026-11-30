"""Bundle the actual Pilot Show stylesheet; no server or companion installer."""
from pathlib import Path
import re, shutil, os
repo=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('S2A_BRIDGE_BUILD',str(repo/'S2A-Copilot/build')))/'S2A Pilot Bridge.app/Contents/Resources/Show'
out.mkdir(parents=True,exist_ok=True)
for f in (repo/'S2A-Copilot/Show').iterdir():
    if f.is_file():shutil.copy2(f,out/f.name)
html=(repo/'PWA/index.html').read_text()
(out/'pilot-show.css').write_text('\n'.join(re.findall(r'<style[^>]*>(.*?)</style>',html,re.S)))
shutil.copy2(repo/'S2A-Copilot/Resources/S2APilotBridgeIcon.png',out/'bridge.png')
shutil.copy2(repo/'PWA/icons/s2a-pilot-512.png',out/'pilot-placeholder.png')
print('Bundled Pilot Iceman styles and Bridge Show assets')

shutil.copy2(repo/'PWA/copilot-assets/qrcode.js',out/'qrcode.js')

# Use the same dialog and its scoped styles as Pilot.
dialog=re.search(r'<dialog id="copilotDialog".*?</dialog>',html,re.S).group()
shell=out/'index.html'
source=shell.read_text()
assert source.count('<!-- COPILOT_DIALOG -->') == 1, 'Bridge must use the canonical Pilot dialog'
shell.write_text(source.replace('<!-- COPILOT_DIALOG -->',dialog))
shutil.copy2(repo/'PWA/copilot-dialog.css',out/'copilot-dialog.css')
shutil.copy2(repo/'PWA/copilot-assets/copilot-logo.png',out/'copilot-logo.png')

# Bundle Pilot's exact PDF generator, preview controller, markup and Material UI.
for name in ['technical-pdf.js','pdf-preview.js','pdf-preview.css','technical-preview.js','technical-header-data.js','technical-qr-data.js','material-ui.js','material-ui.css','i18n-catalog.js']:
    shutil.copy2(repo/'PWA'/name,out/name)
(out/'material-symbols').mkdir(exist_ok=True)
shutil.copy2(repo/'PWA/material-symbols/LICENSE.txt',out/'material-symbols/LICENSE.txt')
preview=re.search(r'<dialog id="pdfPreviewDialog".*?</dialog>',html,re.S).group()
source=shell.read_text()
assert source.count('<!-- PDF_PREVIEW_DIALOG -->') == 1
shell.write_text(source.replace('<!-- PDF_PREVIEW_DIALOG -->',preview))
# Formatting is also sourced from Pilot, rather than reimplemented for Bridge.
app=(repo/'PWA/app.js').read_text()
formats=[re.search(r'^function '+name+r'\([^\n]*',app,re.M).group() for name in ['roundTenth','fmt','mediaLoops','safeFileName','dataUrlToBytes']]
(out/'pilot-pdf-format.js').write_text('\n'.join(formats)+'\n')

(out/'assets').mkdir(exist_ok=True)
shutil.copy2(repo/'PWA/assets/conduite-header.webp',out/'assets/conduite-header.webp')
