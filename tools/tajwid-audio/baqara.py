"""One-time helper: the reciter's voice for every ayah of Al-Baqara (D-TAJWID-4, Mahdi's OK 20 Dec 2026).

Runs on GitHub (Wikimedia refuses the workspace with HTTP 429). Steps:
  1. download Aaqib Azeez's CC0 murattal of Al-Baqara (the file scanned on 19 Dec, files.json, checked by sha256);
  2. find the pauses (silencedetect) and hear each piece of speech between them with a Quran speech model
     (tarteel-ai/whisper-base-ar-quran: a check, never a source of text);
  3. line the heard text up with the ayahs of quran.json (edlib, infix alignment, so the isti'adha and basmala before
     ayah 1 are skipped) and cut each ayah at the pause nearest its first and last letters;
  4. score each clip (heard text vs its ayah) and print the clips as a base64 tar between TAJWID-BAQARA-BEGIN/END,
     with the cuts and scores as JSON lines (BAQARA-CUT).
Nothing here ships in the app.
"""
import base64, difflib, hashlib, io, json, os, re, subprocess, sys, tarfile, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, '.work')
os.makedirs(WORK, exist_ok=True)
UA = 'ManhajiTajwidCourse/1.0 (https://github.com/mahdichaoub/minhaji; one-time download of a CC0 recitation)'
BITRATE = '16k'


def get(url, path, tries=8):
    for t in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=600) as r, open(path, 'wb') as f:
                while True:
                    b = r.read(1 << 20)
                    if not b:
                        return
                    f.write(b)
        except Exception as e:
            print(f'  retry {t + 1}: {e}', flush=True)
            time.sleep(30 * (t + 1))
    raise SystemExit('could not download')


def norm(t):
    t = re.sub(r'[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08F0-\u08F2]', '', t)
    t = re.sub('[\u0671\u0622\u0623\u0625]', '\u0627', t).replace('\u0649', '\u064A').replace('\u0629', '\u0647')
    return re.sub(r'[^\u0621-\u064A]', '', t)


def pauses(path, noise=-30, d=0.3):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', f'silencedetect=noise={noise}dB:d={d}',
                        '-f', 'null', '-'], capture_output=True, text=True)
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r.stderr)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r.stderr)]
    return list(zip(st, en))


def prepare(model=True):
    import soundfile as sf

    f = json.load(open(os.path.join(HERE, 'files.json')))['2']
    src = os.path.join(WORK, '2.mp3')
    if not os.path.exists(src):
        get(f['url'], src)
    sha = hashlib.sha256(open(src, 'rb').read()).hexdigest()
    if sha != f['sha256']:
        raise SystemExit(f'the downloaded file differs from the scanned one: {sha}')
    wav = os.path.join(WORK, '2.wav')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src, '-ac', '1', '-ar', '16000', wav], check=True)
    audio, sr = sf.read(wav, dtype='float32')
    total = len(audio) / sr
    ps = pauses(wav)
    print(f'BAQARA seconds={total:.1f} pauses={len(ps)}', flush=True)

    # speech pieces between pauses (long pieces split at 28 s so the model hears all of them)
    edges = [0.0] + [x for p in ps for x in p] + [total]
    pieces = []
    for i in range(0, len(edges) - 1, 2):
        b, e = edges[i], edges[i + 1]
        while e - b > 0.25:
            pieces.append((b, min(e, b + 28)))
            b += 28
    if not model:
        return src, audio, sr, total, pieces, None
    # the same model, converted for CTranslate2 (int8 on the CPU, several times faster than transformers)
    from faster_whisper import WhisperModel
    ct2 = os.path.join(WORK, 'ct2')
    if not os.path.exists(ct2):
        subprocess.run(['ct2-transformers-converter', '--model', 'tarteel-ai/whisper-base-ar-quran', '--output_dir', ct2,
                        '--quantization', 'int8'], check=True)
    model = WhisperModel(ct2, device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4)
    return src, audio, sr, total, pieces, model


def hear(shard, of):
    src, audio, sr, total, pieces, model = prepare()
    out = {}
    t0 = time.time()
    for i, (b, e) in enumerate(pieces):
        if i % of != shard:
            continue
        segs, _ = model.transcribe(audio[int(b * sr):int(e * sr)], language='ar', beam_size=1, without_timestamps=True,
                                   condition_on_previous_text=False, vad_filter=False, max_new_tokens=160)
        out[i] = norm(''.join(s.text for s in segs))
        print('HEARD ' + json.dumps([i, round(b, 2), round(e, 2), out[i]], ensure_ascii=False), flush=True)
        print(f'  {len(out)} pieces in {time.time() - t0:.0f} s', flush=True)
    json.dump(out, open(os.path.join(WORK, f'heard-{shard}.json'), 'w'), ensure_ascii=False)


def cut():
    import edlib
    src, audio, sr, total, pieces, _ = prepare(model=False)
    heard = [''] * len(pieces)
    for name in os.listdir(WORK):
        if name.startswith('heard-'):
            for k, v in json.load(open(os.path.join(WORK, name))).items():
                heard[int(k)] = v
    print(f'BAQARA heard {sum(1 for h in heard if h)} of {len(pieces)} pieces', flush=True)

    # the heard text, with the piece each letter came from
    htext, hpiece = [], []
    for k, h in enumerate(heard):
        htext.append(h)
        hpiece += [k] * len(h)
    htext = ''.join(htext)
    quran = json.load(open(os.path.join(HERE, '../../src/content/quran.json')))
    verses = [norm(v) for v in quran['s'][1]['v']]
    ref = ''.join(verses)
    starts, n = [], 0
    for v in verses:
        starts.append(n)
        n += len(v)
    res = edlib.align(ref, htext, mode='HW', task='path')
    print(f'BAQARA align distance={res["editDistance"]} of {len(ref)} letters', flush=True)
    nice = edlib.getNiceAlignment(res, ref, htext)
    # map each reference letter to a heard letter
    r2h, ri, hi = {}, 0, res['locations'][0][0]
    for qa, ta in zip(nice['query_aligned'], nice['target_aligned']):
        if qa != '-' and ta != '-':
            r2h[ri] = hi
        if qa != '-':
            ri += 1
        if ta != '-':
            hi += 1

    def near(i, step):
        while i not in r2h and 0 <= i < len(ref):
            i += step
        return r2h.get(i)

    cuts, buf = {}, io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as tar:
        for a in range(1, 287):
            first = near(starts[a - 1], 1)
            last = near(starts[a - 1] + len(verses[a - 1]) - 1, -1)
            if first is None or last is None:
                print('BAQARA-CUT ' + json.dumps({'a': a, 'missing': True}), flush=True)
                continue
            p0, p1 = hpiece[first], hpiece[last]
            b = max(0.0, pieces[p0][0] - 0.15)
            e = min(total, pieces[p1][1] + 0.3)
            said = ''.join(heard[p0:p1 + 1])
            score = round(difflib.SequenceMatcher(None, said, verses[a - 1], autojunk=False).ratio(), 2)
            name = f'002{a:03d}.ogg'
            out = os.path.join(WORK, name)
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', f'{b:.2f}', '-to', f'{e:.2f}', '-i', src, '-ac', '1',
                            '-c:a', 'libopus', '-b:a', BITRATE, '-map_metadata', '-1', '-fflags', '+bitexact',
                            '-flags:a', '+bitexact', out], check=True)
            tar.add(out, arcname=name)
            cuts[a] = [round(b, 2), round(e, 2)]
            print('BAQARA-CUT ' + json.dumps({'a': a, 'cut': cuts[a], 'score': score, 'kb': os.path.getsize(out) // 1024}), flush=True)
    data = base64.b64encode(buf.getvalue()).decode()
    print('TAJWID-BAQARA-BEGIN')
    for i in range(0, len(data), 76):
        print(data[i:i + 76])
    print('TAJWID-BAQARA-END')
    print('TAJWID-BAQARA-SHA256 ' + hashlib.sha256(buf.getvalue()).hexdigest(), flush=True)


if __name__ == '__main__':
    if sys.argv[1] == 'hear':
        hear(int(sys.argv[2]), int(sys.argv[3]))
    else:
        cut()
