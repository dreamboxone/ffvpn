#!/usr/bin/env python3
"""Check portable scripts, translations, and release metadata."""
import json
import pathlib
import subprocess
import sys

root = pathlib.Path(__file__).resolve().parents[1]
subprocess.run(['python3',str(root/'build/assets.py')],check=True)
for path in [root/'install.sh', root/'test/network.sh', *list((root/'build').glob('*.sh')), *list((root/'files/usr/libexec/ffvpn').glob('*')), root/'files/usr/libexec/rpcd/luci.ffvpn', root/'files/etc/init.d/ffvpn']:
    subprocess.run(['sh', '-n', str(path)], check=True)
for path in (root/'files').rglob('*.json'):
    json.loads(path.read_text())
for path in (root/'files').rglob('*.js'):
    subprocess.run(['node', '--check', str(path)], check=True)
extension = root/'browser-signin'
manifest = json.loads((extension/'manifest.json').read_text())
assert (extension/manifest['background']['service_worker']).is_file()
for script in manifest['content_scripts']:
    for name in script['js']:
        assert (extension/name).is_file()
for path in extension.glob('*.js'):
    subprocess.run(['node', '--check', str(path)], check=True)
for name in ('signin.js', 'relay.js'):
    subprocess.run(['node', str(root/'test'/name)], check=True)
subprocess.run([sys.executable, str(root/'test/versions.py')], check=True)
for source, installed in [('CORE_VERSION', 'core-version'), ('VERSION', 'version')]:
    version = (root/source).read_bytes()
    assert b'\r' not in version and version.endswith(b'\n'), source
    assert version == (root/'files/usr/share/ffvpn'/installed).read_bytes(), installed
for lang in ('en','zh','ru'):
    assert (root/f'README.{lang}.md').is_file()
subprocess.run(['shellcheck', '-S', 'error', str(root/'install.sh'), *map(str,(root/'files/usr/libexec/ffvpn').glob('*')),str(root/'files/usr/libexec/rpcd/luci.ffvpn')],check=True)
print('Portable checks passed')
