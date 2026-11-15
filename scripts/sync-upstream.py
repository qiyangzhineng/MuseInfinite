"""Install the checksum-pinned complete macOS runtime into a staged application."""
import hashlib, os, zipfile, tempfile, subprocess, shutil
from pathlib import Path
archive=Path(os.environ['MUSE_UPSTREAM_ZIP']).resolve()
expected='aea3247497f5c34a83ce54634342afcfc6b85936d4cf741d4fd4714c64758540'
assert hashlib.file_digest(archive.open('rb'),'sha256').hexdigest()==expected if hasattr(hashlib,'file_digest') else hashlib.sha256(archive.read_bytes()).hexdigest()==expected, 'Upstream ZIP checksum mismatch'
root=Path(os.environ['MUSE_APP'])/'Contents/Resources/Runtime'
assert root.is_dir() and not root.is_symlink()
with tempfile.TemporaryDirectory(prefix='muse-upstream-') as tmp:
 subprocess.run(['ditto','-x','-k',str(archive),tmp],check=True)
 source=Path(tmp)/'MuseCanvas-0.23.1-mac-arm64'
 assert (source/'protocol/MuseProtocol').is_file()
 # Local instance location must survive, but never copy user state from a download.
 instance=(root/'instance.json').read_bytes() if (root/'instance.json').is_file() else None
 shutil.rmtree(root)
 shutil.copytree(source,root,symlinks=True)
 shutil.copy2(root/'MANIFEST.sha256',root/'UPSTREAM-MANIFEST.sha256')
 if instance is not None:(root/'instance.json').write_bytes(instance)
print('Verified complete macOS 0.23.1 runtime installed into stage')
