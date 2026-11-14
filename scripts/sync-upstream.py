"""Apply the verified macOS upstream refresh inside the staged application."""
import hashlib, os, zipfile
from pathlib import Path
archive=Path(os.environ['MUSE_UPSTREAM_ZIP'])
expected='56484080cbf41c703c187190fb0db3d85692d64ff2b0b5fc1ecc0c699026744a'
assert hashlib.sha256(archive.read_bytes()).hexdigest()==expected, 'Upstream ZIP checksum mismatch'
root=Path(os.environ['MUSE_APP'])/'Contents/Resources/Runtime'
paths=['BUILD.json','agent/agent.jsc','pool/_internal/av-14.2.0.dist-info/__pycache__/AUTHORS.cpython-312.pyc','pool/_internal/base_library.zip','pool/_internal/doubao_provider.cpython-312-darwin.so','services/license.jsc','services/merge.jsc','services/web.jsc']
with zipfile.ZipFile(archive) as z:
 prefix='MuseCanvas-0.21.2-mac-arm64/'
 manifest=z.read(prefix+'MANIFEST.sha256')
 for path in paths:
  target=root/path
  assert target.is_file() and not target.is_symlink(), path
  target.write_bytes(z.read(prefix+path))
 (root/'UPSTREAM-MANIFEST.sha256').write_bytes(manifest)
print('Verified macOS refresh applied:',len(paths),'files')
