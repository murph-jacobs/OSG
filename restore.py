"""Verify the downloaded packages, then extract to a new directory. Python 3.10+."""
from pathlib import Path
import hashlib, sys, tarfile, shutil
base=Path(__file__).resolve().parent
out=Path(sys.argv[1] if len(sys.argv)>1 else 'SiteLens-V7-restored').resolve()
def digest(path):
    h=hashlib.sha256()
    with path.open('rb') as f:
        for buf in iter(lambda: f.read(1048576),b''):
            h.update(buf)
    return h.hexdigest()
packages={}
for row in (base/'SHA256.txt').read_text().splitlines():
    expected,name=row.split('  ',1)
    if digest(base/name)!=expected:
        sys.exit('Checksum mismatch for '+name)
    packages.setdefault(name.split('.')[0],[]).append(base/name)
out.mkdir()
links={}
for group,parts in packages.items():
    print('Restoring',group,flush=True)
    # Stream the original tar in order without creating a second large copy.
    class Stream:
        def __init__(self):
            self.parts=iter(parts)
            self.f=next(self.parts).open('rb')
        def read(self,n):
            while True:
                buf=self.f.read(n)
                if buf: return buf
                self.f.close()
                part=next(self.parts,None)
                if part is None: return b''
                self.f=part.open('rb')
    stream=Stream()
    with tarfile.open(fileobj=stream,mode='r|') as archive:
        for member in archive:
            dest=out/member.name
            if not dest.resolve().is_relative_to(out): sys.exit('Unsafe path')
            if member.issym():
                links[dest]=member.linkname
            elif member.isfile():
                dest.parent.mkdir(parents=True,exist_ok=True)
                with dest.open('xb') as f:
                    shutil.copyfileobj(archive.extractfile(member),f)
                dest.chmod(member.mode & 0o755)
            elif not member.isdir(): sys.exit('Unexpected entry')
    stream.f.close()
for dest,name in links.items():
    src=(dest.parent/name).resolve(strict=True)
    if not src.is_relative_to(out): sys.exit('Unsafe link')
    try: dest.symlink_to(name,target_is_directory=src.is_dir())
    except OSError:
        if src.is_dir(): shutil.copytree(src,dest)
        else: shutil.copyfile(src,dest)
for row in (base/'INVENTORY.tsv').read_text().splitlines()[1:]:
    expected,size,path=row.split('\t')
    if digest(out/path)!=expected: sys.exit('Restored file mismatch for '+path)
print('Verified all restored files in',out)
