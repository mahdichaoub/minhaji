"""Imports the Al-Baqara clips printed by baqara.py (D-TAJWID-4) from the job's log into src/tajwid/audio-baqara.

Run: python3 tools/tajwid-audio/import-baqara.py <job log file>
Checks the tar's sha256 against the log, names each clip b002AAA.ogg (so it never meets the course's 002AAA.ogg),
and writes the folder's manifest (file, page url, sha256, seconds) with the cut and the speech-model score.
"""
import base64, hashlib, io, json, os, re, subprocess, sys, tarfile

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '../../src/tajwid/audio-baqara')
PAGE = "https://commons.wikimedia.org/wiki/File:Chapter_2,_Al-Baqarah_(Murattal)_-_Recitation_of_the_Holy_Qur%27an.mp3"


def main(path):
    lines = [re.sub(r'^\ufeff?\S+Z ', '', l.rstrip('\n')) for l in open(path, encoding='utf-8', errors='replace')]
    b = lines.index('TAJWID-BAQARA-BEGIN')
    e = lines.index('TAJWID-BAQARA-END')
    data = base64.b64decode(''.join(lines[b + 1:e]))
    want = next(l.split()[-1] for l in lines if l.startswith('TAJWID-BAQARA-SHA256 '))
    if hashlib.sha256(data).hexdigest() != want:
        raise SystemExit('the tar does not match its sha256 in the log')
    cuts = {}
    for l in lines:
        if l.startswith('BAQARA-CUT '):
            x = json.loads(l[len('BAQARA-CUT '):])
            cuts[x['a']] = x
    manifest = json.load(open(os.path.join(OUT, 'manifest.json'), encoding='utf-8'))
    manifest['clips'] = {}
    with tarfile.open(fileobj=io.BytesIO(data)) as tar:
        for m in sorted(tar.getmembers(), key=lambda m: m.name):
            a = int(m.name[3:6])
            name = 'b' + m.name
            raw = tar.extractfile(m).read()
            dst = os.path.join(OUT, name)
            open(dst, 'wb').write(raw)
            sec = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', dst],
                                       capture_output=True, text=True).stdout.strip() or 0)
            manifest['clips'][f'2:{a}'] = {'file': name, 'url': PAGE, 'sha256': hashlib.sha256(raw).hexdigest(),
                                           'seconds': round(sec, 1), 'cut': cuts.get(a, {}).get('cut'),
                                           'score': cuts.get(a, {}).get('score')}
    manifest['clips'] = dict(sorted(manifest['clips'].items(), key=lambda kv: int(kv[0].split(':')[1])))
    with open(os.path.join(OUT, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
        f.write('\n')
    low = [(k, v['score']) for k, v in manifest['clips'].items() if (v['score'] or 0) < 0.75]
    size = sum(os.path.getsize(os.path.join(OUT, v['file'])) for v in manifest['clips'].values())
    print(f"{len(manifest['clips'])} clips, {size / 1048576:.1f} MB, low scores: {low}")


if __name__ == '__main__':
    main(sys.argv[1])
