"""Generate the owner-only bridge download embedded in the server bundle."""
from pathlib import Path
import zipfile, base64, json, io
root = Path(__file__).resolve().parents[1]
out = io.BytesIO()
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as archive:
    for file in sorted((root / 'bridge').rglob('*')):
        rel = file.relative_to(root / 'bridge')
        if not file.is_file() or set(rel.parts) & {'data','gcode','node_modules'} or file.name in {'.env','.gitignore'}:
            continue
        info = zipfile.ZipInfo(str(rel).replace('\\','/'), date_time=(2026,9,20,0,0,0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        archive.writestr(info, file.read_bytes())
(root / 'lib/printer/downloads.generated.ts').write_text('// Generated server-only downloads. Never import into client code.\nexport const bridgeZip='+json.dumps(base64.b64encode(out.getvalue()).decode())+';\nexport const setupGuide='+json.dumps((root/'bridge/README.md').read_text())+';\n')
print('Owner-only bridge download packaged:', len(out.getvalue()), 'bytes')
