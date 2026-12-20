"""Imports the Juz Amma clips printed by juz.py (D-TAJWID-5) from the cut job's log into src/tajwid/audio-juz.

Run: python3 tools/tajwid-audio/import-juz.py <cut job log file>
Checks the tar's sha256 against the log, names each clip jSSSAAA.ogg (so it never meets the course's SSSAAA.ogg),
and writes the folder's manifest (file, page url, sha256, seconds) with the cut and the speech-model score.
"""
import base64, hashlib, io, json, os, re, subprocess, sys, tarfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../src/tajwid/audio-juz')
HEAD = {'reciter': 'عاقب عزيز', 'reciterLatin': 'Aaqib Azeez', 'riwaya': 'حفص', 'licence': 'CC0 1.0', 'from': 'Wikimedia Commons'}


def main(path):
    lines = [re.sub(r'^\ufeff?\S+Z ', '', l.rstrip('\n')) for l in open(path, encoding='utf-8', errors='replace')]
    b = lines.index('TAJWID-JUZ-BEGIN')
    e = lines.index('TAJWID-JUZ-END')
    data = base64.b64decode(''.join(lines[b + 1:e]))
    want = next(l.split()[-1] for l in lines if l.startswith('TAJWID-JUZ-SHA256 '))
    if hashlib.sha256(data).hexdigest() != want:
        raise SystemExit('the tar does not match its sha256 in the log')
    cuts = {}
    for l in lines:
        if l.startswith('JUZ-CUT '):
            x = json.loads(l[len('JUZ-CUT '):])
            cuts[(x['s'], x['a'])] = x
    os.makedirs(OUT, exist_ok=True)
    for old in os.listdir(OUT):
        if old.endswith('.ogg'):
            os.remove(os.path.join(OUT, old))
    manifest = dict(HEAD, clips={})
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        for m in sorted(tar.getmembers(), key=lambda m: m.name):
            s, a = int(m.name[0:3]), int(m.name[3:6])
            name = 'j' + m.name
            raw = tar.extractfile(m).read()
            dst = os.path.join(OUT, name)
            open(dst, 'wb').write(raw)
            sec = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst],
                                       capture_output=True, text=True).stdout.strip() or 0)
            c = cuts.get((s, a), {})
            manifest['clips'][f'{s}:{a}'] = {'file': name, 'url': c.get('page'), 'sha256': hashlib.sha256(raw).hexdigest(),
                                             'seconds': round(sec, 1), 'cut': c.get('cut'), 'score': c.get('score')}
    manifest['clips'] = dict(sorted(manifest['clips'].items(), key=lambda kv: tuple(int(x) for x in kv[0].split(':'))))
    with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')
    low = [(k, v['score']) for k, v in manifest['clips'].items() if (v['score'] or 0) < 0.75]
    size = sum(os.path.getsize(os.path.join(OUT, v['file'])) for v in manifest['clips'].values())
    print(f"{len(manifest['clips'])} clips, {size / 1048576:.1f} MB, low scores ({len(low)}): {low}")


if __name__ == '__main__':
    main(sys.argv[1])
