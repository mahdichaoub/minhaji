"""One-time helper for the tajwid course voice (S33, Mahdi's OK 19 Dec 2026).

Runs on GitHub (the workspace that builds the app is refused by Wikimedia with HTTP 429).
  scan: for each surah in refs.txt, find Aaqib Azeez's murattal file on Wikimedia Commons, check its licence,
        download it and print the pauses (silencedetect) so the ayah cut points can be chosen and checked.
  cut:  read cuts.json ({"s:a": [start, end]}), cut each ayah to mono Ogg Opus 32 kb/s and print the clips as a
        base64 tar between TAJWID-CLIPS-BEGIN and TAJWID-CLIPS-END.
Nothing here ships in the app.
"""
import base64, hashlib, io, json, os, re, subprocess, sys, tarfile, time, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
UA = 'ManhajiTajwidCourse/1.0 (https://github.com/mahdichaoub/minhaji; one-time download of CC0 recitations)'
API = 'https://commons.wikimedia.org/w/api.php'
WORK = os.path.join(HERE, '.work')
os.makedirs(WORK, exist_ok=True)


def get(url, tries=6):
    for t in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=300) as r:
                return r.read()
        except Exception as e:  # 429 or network: wait and retry
            print(f'  retry {t + 1} for {url[:90]}: {e}', flush=True)
            time.sleep(20 * (t + 1))
    raise SystemExit(f'could not fetch {url}')


def api(**params):
    params.update(format='json', formatversion='2')
    for t in range(5):
        res = json.loads(get(API + '?' + urllib.parse.urlencode(params)))
        if 'query' in res:
            return res
        print('  api answer without query: ' + json.dumps(res)[:300], flush=True)
        time.sleep(15 * (t + 1))
    return {'query': {'search': [], 'pages': [{}]}}


def surahs():
    refs = [l.strip() for l in open(os.path.join(HERE, 'refs.txt')) if l.strip()]
    out = {}
    for r in refs:
        s, a = map(int, r.split(':'))
        out.setdefault(s, []).append(a)
    return out


def find(s):
    pat = re.compile(rf"^File:Chapter {s}[,.] .*\(Murattal\)( v(\d+))?.*\.(mp3|ogg|oga|opus|flac|wav)$")
    res = api(action='query', list='search', srnamespace=6, srlimit=50,
              srsearch=f'intitle:"Chapter {s}" Murattal "Recitation of the Holy"')
    best = None
    for hit in res['query']['search']:
        m = pat.match(hit['title'])
        if m:
            v = int(m.group(2) or 1)
            if best is None or v > best[0]:
                best = (v, hit['title'])
    if not best:
        print(f'  no match for {s}: ' + json.dumps([h['title'] for h in res['query']['search']][:15], ensure_ascii=False), flush=True)
        return None
    info = api(action='query', titles=best[1], prop='imageinfo', iiprop='url|size|mime|extmetadata')
    ii = info['query']['pages'][0]['imageinfo'][0]
    meta = ii.get('extmetadata', {})
    val = lambda k: re.sub('<[^>]+>', '', meta.get(k, {}).get('value', ''))
    return {'title': best[1], 'url': ii['url'], 'page': ii['descriptionurl'], 'size': ii['size'],
            'licence': val('LicenseShortName'), 'artist': val('Artist')}


def audio(s, f):
    path = os.path.join(WORK, f'{s}.audio')
    if not os.path.exists(path):
        open(path, 'wb').write(get(f['url']))
        time.sleep(3)
    return path


def pauses(path, noise, d):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', f'silencedetect=noise={noise}dB:d={d}',
                        '-f', 'null', '-'], capture_output=True, text=True)
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r.stderr)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r.stderr)]
    return [[round(a, 2), round(b, 2)] for a, b in zip(st, en)]


def duration(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                       capture_output=True, text=True)
    return round(float(r.stdout.strip()), 2)


def scan():
    only = os.path.join(HERE, 'scan.txt')  # a second round can name just some surahs
    pick = {int(x) for x in open(only).read().split()} if os.path.exists(only) else None
    for s, ayahs in sorted(surahs().items()):
        if pick is not None and s not in pick:
            continue
        try:
            f = find(s)
        except Exception as e:
            print(f'  find {s}: {e}', flush=True)
            f = None
        if not f:
            print('SCAN ' + json.dumps({'s': s, 'missing': True}), flush=True)
            continue
        p = audio(s, f)
        out = dict(f, s=s, ayahs=ayahs, seconds=duration(p),
                   sha256=hashlib.sha256(open(p, 'rb').read()).hexdigest(),
                   p30=pauses(p, -30, 0.3), p35=pauses(p, -35, 0.5), p30f=pauses(p, -30, 0.12))
        print('SCAN ' + json.dumps(out, ensure_ascii=False), flush=True)


def cut():
    cuts = json.load(open(os.path.join(HERE, 'cuts.json')))
    known = json.load(open(os.path.join(HERE, 'files.json')))  # found by scan; no search needed
    files = {}
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as tar:
        for ref, (b, e) in cuts.items():
            s, a = map(int, ref.split(':'))
            if s not in files:
                files[s] = known[str(s)]
            p = audio(s, files[s])
            if hashlib.sha256(open(p, 'rb').read()).hexdigest() != files[s]['sha256']:
                raise SystemExit(f'surah {s}: the downloaded file differs from the scanned one')
            name = f'{s:03d}{a:03d}.ogg'
            out = os.path.join(WORK, name)
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(b), '-to', str(e), '-i', p, '-ac', '1', '-c:a', 'libopus',
                            '-b:a', '32k', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', out], check=True)
            tar.add(out, arcname=name)
        info = json.dumps({str(s): f for s, f in files.items()}, ensure_ascii=False).encode()
        ti = tarfile.TarInfo('files.json'); ti.size = len(info)
        tar.addfile(ti, io.BytesIO(info))
    data = base64.b64encode(buf.getvalue()).decode()
    print('TAJWID-CLIPS-BEGIN')
    for i in range(0, len(data), 76):
        print(data[i:i + 76])
    print('TAJWID-CLIPS-END')
    print('TAJWID-CLIPS-SHA256 ' + hashlib.sha256(buf.getvalue()).hexdigest(), flush=True)
    verify(cuts)


def norm(t):
    t = re.sub(r'[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]', '', t)
    t = re.sub('[\u0671\u0622\u0623\u0625]', '\u0627', t).replace('\u0649', '\u064A').replace('\u0629', '\u0647')
    return re.sub(r'[^\u0621-\u064A]', '', t)


def encode(src, b, e, out):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(b), '-to', str(e), '-i', src, '-ac', '1', '-c:a', 'libopus',
                    '-b:a', '32k', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', out], check=True)


def verify(cuts):
    """Listen to each clip with a Quran speech model and say which ayah it sounds like (a check, not a source).
    A clip that does not sound like its ayah is cut again: the speech between the pauses near it is heard piece by
    piece, and the run of pieces that reads most like the ayah becomes the new clip (printed as a second tar)."""
    import difflib
    try:
        from transformers import pipeline
        asr = pipeline('automatic-speech-recognition', model='tarteel-ai/whisper-base-ar-quran', device='cpu')
    except Exception as e:
        print(f'VERIFY unavailable: {e}', flush=True)
        return
    quran = json.load(open(os.path.join(HERE, '../../src/content/quran.json')))
    known = json.load(open(os.path.join(HERE, 'files.json')))
    done_path = os.path.join(HERE, 'verified.txt')
    done = set(open(done_path).read().split()) if os.path.exists(done_path) else set()
    ratio = lambda x, y: difflib.SequenceMatcher(None, x, y).ratio()

    def hear(path):
        try:
            return asr(path)['text']
        except Exception as e:
            print(f'VERIFY-ERROR {path}: {e}', flush=True)
            return ''

    fixed = {}
    for ref, (b, e) in cuts.items():
        if ref in done:
            continue
        s, a = map(int, ref.split(':'))
        v = quran['s'][s - 1]['v']
        target = norm(v[a - 1])
        h = norm(hear(os.path.join(WORK, f'{s:03d}{a:03d}.ogg')))
        score = {x: round(ratio(h, norm(v[x - 1])), 2) for x in range(max(1, a - 2), min(len(v), a + 2) + 1)}
        ok = max(score, key=score.get) == a and score[a] >= 0.75
        print('VERIFY ' + json.dumps({'ref': ref, 'ok': ok, 'score': score}, ensure_ascii=False), flush=True)
        if ok:
            continue
        src = audio(s, known[str(s)])
        lo, hi = max(0, b - 25), e + 25
        win = os.path.join(WORK, 'win.wav')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(lo), '-to', str(hi), '-i', src, '-ac', '1', '-ar', '16000', win], check=True)
        ps = pauses(win, -30, 0.12)
        edges = [0.0] + [x for p in ps for x in p] + [hi - lo]
        chunks = [(edges[i], edges[i + 1]) for i in range(0, len(edges) - 1, 2) if edges[i + 1] - edges[i] > 0.25]
        heard = []
        for i, (cb, ce) in enumerate(chunks):
            cp = os.path.join(WORK, 'chunk.wav')
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', str(cb), '-to', str(ce), '-i', win, cp], check=True)
            heard.append(norm(hear(cp)))
        best = (0, None)
        for i in range(len(chunks)):
            for j in range(i, min(len(chunks), i + 15)):
                r = ratio(''.join(heard[i:j + 1]), target)
                if r > best[0]:
                    best = (r, (i, j))
        if best[1]:
            i, j = best[1]
            nb, ne = round(lo + max(0, chunks[i][0] - 0.2), 2), round(lo + chunks[j][1] + 0.25, 2)
            encode(src, nb, ne, os.path.join(WORK, f'{s:03d}{a:03d}.ogg'))
            fixed[ref] = [nb, ne]
            print('REFIX ' + json.dumps({'ref': ref, 'score': round(best[0], 2), 'cut': [nb, ne]}), flush=True)
    if fixed:
        dump(fixed, 'TAJWID-FIX')


def dump(cuts, tag):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as tar:
        for ref in cuts:
            s, a = map(int, ref.split(':'))
            tar.add(os.path.join(WORK, f'{s:03d}{a:03d}.ogg'), arcname=f'{s:03d}{a:03d}.ogg')
    data = base64.b64encode(buf.getvalue()).decode()
    print(f'{tag}-BEGIN')
    for i in range(0, len(data), 76):
        print(data[i:i + 76])
    print(f'{tag}-END')
    print(f'{tag}-SHA256 ' + hashlib.sha256(buf.getvalue()).hexdigest(), flush=True)


if __name__ == '__main__':
    {'scan': scan, 'cut': cut}[sys.argv[1]]()
