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
        segs, _ = model.transcribe(audio[int(b * sr):int(e * sr)], language='ar', beam_size=1, word_timestamps=True,
                                   condition_on_previous_text=False, vad_filter=False, max_new_tokens=160)
        words = [[norm(w.word), round(b + w.start, 2), round(b + w.end, 2)] for s in segs for w in (s.words or [])]
        out[i] = [round(b, 2), round(e, 2), [w for w in words if w[0]]]
        print('HEARD ' + json.dumps([i] + out[i], ensure_ascii=False), flush=True)
        print(f'  {len(out)} pieces in {time.time() - t0:.0f} s', flush=True)
    json.dump(out, open(os.path.join(WORK, f'heard-{shard}.json'), 'w'), ensure_ascii=False)


def plan(pieces, heard, verses, quiet, split_inside=False):
    """[begin, end] seconds per ayah. The heard text of each piece (between pauses) is lined up with the ayahs (edlib,
    infix, so the basmala before ayah 1 is skipped). Two ayahs in different pieces: cut at the pause between them.
    Two ayahs inside one piece (the reciter did not pause): at the share of the piece's letters heard before the next
    ayah, moved to the longest short pause (`quiet`, silencedetect -30 dB 0.12 s) within 2.5 s."""
    import edlib
    htext, hpiece, hoff = [], [], []
    for k, h in enumerate(heard):
        htext.append(h)
        hpiece += [k] * len(h)
        hoff += list(range(len(h)))
    htext = ''.join(htext)
    ref = ''.join(verses)
    starts, n = [], 0
    for v in verses:
        starts.append(n)
        n += len(v)
    res = edlib.align(ref, htext, mode='HW', task='path')
    print(f'BAQARA align distance={res["editDistance"]} of {len(ref)} letters', flush=True)
    nice = edlib.getNiceAlignment(res, ref, htext)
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
        return r2h[i]

    first = [near(starts[a], 1) for a in range(len(verses))]
    last = [near(starts[a] + len(verses[a]) - 1, -1) for a in range(len(verses))]
    cuts = [[pieces[hpiece[first[0]]][0] - 0.15, None]]
    inside = 0
    for a in range(len(verses) - 1):
        pl, pf = hpiece[last[a]], hpiece[first[a + 1]]
        if pl >= pf:
            # the reciter pauses at the end of almost every ayah, and the model sometimes drops the last words of a
            # long piece or hears a repeat, so an ayah start is taken to the nearer edge of its piece
            share = hoff[first[a + 1]] / max(1, len(heard[pf]))
            if split_inside and 0.25 <= share <= 0.75 and pieces[pf][1] - pieces[pf][0] > 3:
                pl = pf  # short surahs: two short ayahs often share one breath, so cut inside the piece
            else:
                share = -1 if share < 0.5 else 2
            print('BAQARA-EDGE ' + json.dumps({'a': a + 2, 'piece': pf, 'share': round(share, 2), 'heard': heard[pf]}, ensure_ascii=False), flush=True)
            if share == -1 and pf > 0:
                pl, pf = pf - 1, pf
            elif share == 2 and pf + 1 < len(pieces):
                pl, pf = pf, pf + 1
        if pl < pf:
            cuts[-1][1] = pieces[pl][1] + 0.3
            cuts.append([pieces[pf][0] - 0.15, None])
            continue
        inside += 1
        b, e = pieces[pf]
        t = b + (e - b) * hoff[first[a + 1]] / max(1, len(heard[pf]))
        gap = [(y - x, (x + y) / 2) for x, y in quiet if b < (x + y) / 2 < e and abs((x + y) / 2 - t) <= 2.5]
        if gap:
            t = max(gap)[1]
        cuts[-1][1] = t + 0.1
        cuts.append([t - 0.1, None])
    cuts[-1][1] = pieces[hpiece[last[-1]]][1] + 0.3
    print(f'BAQARA {inside} ayah starts inside a piece', flush=True)
    return [[round(max(0.0, x), 2), round(y, 2)] for x, y in cuts]


def cut():
    src, audio, sr, total, pieces, _ = prepare(model=False)
    # what the model heard in each piece (the first run's `hear`, kept from its log)
    saved = json.load(open(os.path.join(HERE, 'baqara-heard.json'), encoding='utf-8'))
    if [[round(b, 2), round(e, 2)] for b, e in pieces] != [[b, e] for b, e, _ in saved]:
        raise SystemExit('the pieces differ from the ones heard before')
    heard = [h for _, _, h in saved]
    quran = json.load(open(os.path.join(HERE, '../../src/content/quran.json')))
    verses = [norm(v) for v in quran['s'][1]['v']]
    quiet = pauses(os.path.join(WORK, '2.wav'), -30, 0.12)
    cuts = plan(pieces, heard, verses, quiet)
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as tar:
        for a, (b, e) in enumerate(cuts, 1):
            said = ''.join(h for (pb, pe), h in zip(pieces, heard) if pb < e and pe > b)
            score = round(difflib.SequenceMatcher(None, said, verses[a - 1], autojunk=False).ratio(), 2)
            name = f'002{a:03d}.ogg'
            out = os.path.join(WORK, name)
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', f'{b:.2f}', '-to', f'{e:.2f}', '-i', src, '-ac', '1',
                            '-c:a', 'libopus', '-b:a', BITRATE, '-map_metadata', '-1', '-fflags', '+bitexact',
                            '-flags:a', '+bitexact', out], check=True)
            tar.add(out, arcname=name)
            print('BAQARA-CUT ' + json.dumps({'a': a, 'cut': [b, e], 'score': score, 'kb': os.path.getsize(out) // 1024}), flush=True)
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
