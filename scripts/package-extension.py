"""Package exactly the current extension tree with maximum ZIP compression."""
from pathlib import Path
import json
import os
import zipfile

root = Path(__file__).resolve().parents[1]
extension = root / 'outputs' / 'extension'
version = json.loads((extension / 'manifest.json').read_text())['version']
archive = root / 'outputs' / f'Headerly-{version}.zip'
temporary = archive.with_suffix('.zip.tmp')
try:
    with zipfile.ZipFile(temporary, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as result:
        for source in sorted(extension.rglob('*')):
            if source.is_file() and source.name != '.DS_Store':
                result.write(source, source.relative_to(extension))
    os.replace(temporary, archive)
finally:
    temporary.unlink(missing_ok=True)
print(f'{archive.name}: {archive.stat().st_size} bytes')
