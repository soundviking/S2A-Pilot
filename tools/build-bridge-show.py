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
