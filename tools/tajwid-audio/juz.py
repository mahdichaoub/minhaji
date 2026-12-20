"""One-time helper: the reciter's voice for every ayah of Juz Amma, surahs 78 to 114 (D-TAJWID-5, Mahdi 20 Dec 2026).

The same way as Al-Baqara (baqara.py): Aaqib Azeez's CC0 murattal from Wikimedia Commons (files.json, or found on
Commons by fetch.py for the surahs not scanned before, licence checked), pieces of speech between pauses heard by a
Quran speech model (a check, never a source of text), lined up with the ayahs of quran.json, cut per ayah.
  fetch          download each surah's file; print its record (JUZ-FILE) and keep files-juz.json for the next jobs
  hear K N       hear every N-th piece (all surahs), starting at K
  cut            line up and cut; print the clips as a base64 tar between TAJWID-JUZ-BEGIN/END
Nothing here ships in the app.
"""
import base64, difflib, hashlib, io, json, os, subprocess, sys, tarfile, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import baqara  # noqa: E402
from baqara import WORK, BITRATE, get, norm, pauses, plan  # noqa: E402

SURAHS = list(range(78, 115))
FILES = os.path.join(WORK, 'files-juz.json')


def fetch():
    import fetch as commons
    known = json.load(open(os.path.join(HERE, 'files.json')))
    out = {}
    for s in SURAHS:
        f = known.get(str(s))
        if not f:
            for t in range(4):
                try:
                    f = commons.find(s)
                    break
                except Exception as e:
                    print(f'  find {s}: {e}', flush=True)
                    time.sleep(20 * (t + 1))
        if not f:
            raise SystemExit(f'no file for surah {s}')
        if 'CC0' not in f.get('licence', '') and 'Public domain' not in f.get('licence', ''):
            raise SystemExit(f'surah {s}: licence {f.get("licence")}')
        path = os.path.join(WORK, f'{s}.audio')
        if not os.path.exists(path):
            get(f['url'], path)
            time.sleep(2)
        sha = hashlib.sha256(open(path, 'rb').read()).hexdigest()
        if f.get('sha256') and f['sha256'] != sha:
            raise SystemExit(f'surah {s}: the file differs from the one scanned before')
        f = dict(f, sha256=sha)
        out[str(s)] = f
        print('JUZ-FILE ' + json.dumps(dict(f, s=s), ensure_ascii=False), flush=True)
    json.dump(out, open(FILES, 'w'), ensure_ascii=False)


def load(s):
    import soundfile as sf
    wav = os.path.join(WORK, f'{s}.wav')
    if not os.path.exists(wav):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', os.path.join(WORK, f'{s}.audio'), '-ac', '1', '-ar', '16000', wav], check=True)
    audio, sr = sf.read(wav, dtype='float32')
    total = len(audio) / sr
    edges = [0.0] + [x for p in pauses(wav) for x in p] + [total]
    pieces = []
    for i in range(0, len(edges) - 1, 2):
        b, e = edges[i], edges[i + 1]
        while e - b > 0.25:
            pieces.append((b, min(e, b + 28)))
            b += 28
    return wav, audio, sr, total, pieces


def hear(shard, of):
    from faster_whisper import WhisperModel
    ct2 = os.path.join(WORK, 'ct2')
    if not os.path.exists(ct2):
        subprocess.run(['ct2-transformers-converter', '--model', 'tarteel-ai/whisper-base-ar-quran', '--output_dir', ct2,
                        '--quantization', 'int8'], check=True)
    model = WhisperModel(ct2, device='cpu', compute_type='int8', cpu_threads=os.cpu_count() or 4)
    out, k = {}, 0
    for s in SURAHS:
        _, audio, sr, _, pieces = load(s)
        for i, (b, e) in enumerate(pieces):
            k += 1
            if k % of != shard:
                continue
            segs, _ = model.transcribe(audio[int(b * sr):int(e * sr)], language='ar', beam_size=1, without_timestamps=True,
                                       condition_on_previous_text=False, vad_filter=False, max_new_tokens=160)
            out[f'{s}:{i}'] = norm(''.join(x.text for x in segs))
            print('HEARD ' + json.dumps([s, i, round(b, 2), round(e, 2), out[f'{s}:{i}']], ensure_ascii=False), flush=True)
    json.dump(out, open(os.path.join(WORK, f'heard-{shard}.json'), 'w'), ensure_ascii=False)


def cut():
    got = {}
    for name in os.listdir(WORK):
        if name.startswith('heard-'):
            got.update(json.load(open(os.path.join(WORK, name))))
    quran = json.load(open(os.path.join(HERE, '../../src/content/quran.json')))
    files = json.load(open(FILES))
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w:gz') as tar:
        for s in SURAHS:
            wav, _, _, _, pieces = load(s)
            heard = [got.get(f'{s}:{i}', '') for i in range(len(pieces))]
            verses = [norm(v) for v in quran['s'][s - 1]['v']]
            quiet = pauses(wav, -30, 0.12)
            print(f'JUZ surah {s}: {len(pieces)} pieces', flush=True)
            cuts = plan(pieces, heard, verses, quiet, split_inside=True)
            for a, (b, e) in enumerate(cuts, 1):
                said = ''.join(h for (pb, pe), h in zip(pieces, heard) if pb < e and pe > b)
                score = round(difflib.SequenceMatcher(None, said, verses[a - 1], autojunk=False).ratio(), 2)
                name = f'{s:03d}{a:03d}.ogg'
                out = os.path.join(WORK, name)
                subprocess.run(['ffmpeg', '-y', '-v', 'error', '-ss', f'{b:.2f}', '-to', f'{e:.2f}', '-i', os.path.join(WORK, f'{s}.audio'),
                                '-ac', '1', '-c:a', 'libopus', '-b:a', BITRATE, '-map_metadata', '-1', '-fflags', '+bitexact',
                                '-flags:a', '+bitexact', out], check=True)
                tar.add(out, arcname=name)
                print('JUZ-CUT ' + json.dumps({'s': s, 'a': a, 'cut': [b, e], 'score': score, 'page': files[str(s)]['page'],
                                               'kb': os.path.getsize(out) // 1024}, ensure_ascii=False), flush=True)
    data = base64.b64encode(buf.getvalue()).decode()
    print('TAJWID-JUZ-BEGIN')
    for i in range(0, len(data), 76):
        print(data[i:i + 76])
    print('TAJWID-JUZ-END')
    print('TAJWID-JUZ-SHA256 ' + hashlib.sha256(buf.getvalue()).hexdigest(), flush=True)


if __name__ == '__main__':
    {'fetch': fetch, 'hear': lambda: hear(int(sys.argv[2]), int(sys.argv[3])), 'cut': cut}[sys.argv[1]]()
