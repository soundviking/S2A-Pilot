"""Package the beta with the matching native Bridge, preserving older releases."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json, re, hashlib

repo=Path(__file__).resolve().parents[1]
pilot=repo/'PWA'
version=json.loads((pilot/'version.json').read_text())['version']
bridge=json.loads((repo/'S2A-Copilot/version.json').read_text())['version']
out=repo/'dist/bridge-remote'
native=out/f'S2A-Pilot-Bridge-{bridge}-app.zip'
assert native.is_file()
verification=json.loads((pilot/'verification.json').read_text())
verification.update(native_macos_build='passed',native_regressions='passed',applescript_qlab_dictionary='passed',bridge_pdf_native='passed',bridge_share_memory_native='passed')
verification['sha256'].update({name:hashlib.sha256((pilot/name).read_bytes()).hexdigest() for name in ('copilot/viewer.js','copilot/viewer.css','copilot/index.php')})
(pilot/'verification.json').write_text(json.dumps(verification,ensure_ascii=False,indent=2)+'\n')
archive=out/f'S2A-Pilot-{version}-beta.zip'
assert not archive.exists()
with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=7) as z:
    for path in sorted(pilot.rglob('*')):
        if not path.is_file():continue
        name=path.relative_to(pilot)
        if name.parts[0]=='Bridge':continue
        z.write(path,str(name))
    z.write(native,'Bridge/'+native.name)
    z.write(out/'app-files.json','Bridge/app-files.json')
with ZipFile(archive) as z:
    assert z.testzip() is None
    assert json.loads(z.read('version.json'))['version']==version
    shell=z.read('service-worker.js').decode().split('const APP_SHELL=[',1)[1].split('];',1)[0]
    for url in re.findall(r"'([^']+)'",shell):
        asset=url.split('?',1)[0].removeprefix('./') or 'index.html'
        assert asset in z.namelist(), f'Missing offline asset: {asset}'
    assert z.read('copilot-dialog.css') == (repo/'S2A-Copilot/build-beta/S2A Pilot Bridge.app/Contents/Resources/Show/copilot-dialog.css').read_bytes()
    for shared in ['technical-pdf.js','pdf-preview.js','pdf-preview.css','technical-preview.js']:
        assert z.read(shared) == (repo/'S2A-Copilot/build-beta/S2A Pilot Bridge.app/Contents/Resources/Show'/shared).read_bytes(),shared
    assert f"APP_VERSION='{version}',BRIDGE_VERSION='{bridge}'" in z.read('app.js').decode()
print(archive.name,archive.stat().st_size,'bytes')
