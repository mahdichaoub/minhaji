"""Builds src/tajwid/data/baqara.json: the tajwid rules on each word of Al-Baqara (D-TAJWID-4).

Source: cpfair/quran-tajweed (github.com/cpfair/quran-tajweed, commit 496f71c), data file
tajweed.hafs.uthmani-pause-sajdah.json (sha256 151d616a...ebf67), licence CC BY 4.0. Only its Al-Baqara part is kept
here (cpfair-surah2.json). Its offsets count letters in the Tanzil.net Uthmani text, which spells some signs a little
differently from our quran.json (QuranEnc), so each rule is placed on our text by looking for the letter the rule is
about (the noon, the meem, the lam, the madd letter...) next to the expected place, keeping the running shift.
A rule whose letter is not found is left out (counted in `missed`). Nothing is typed by hand.

Run: python3 tools/tajwid-rules/build.py   (prints a summary; writes the JSON)
"""
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
QURAN = json.load(open(os.path.join(ROOT, 'src/content/quran.json'), encoding='utf-8'))
SRC = json.load(open(os.path.join(HERE, 'cpfair-surah2.json'), encoding='utf-8'))

TAN = '\u064b\u064c\u064d\u08f0\u08f1\u08f2'
MADD = 'اويىٰۦۥـٓ'
# the letter each rule starts on
LETTER = {
    'lam_shamsiyyah': 'ل', 'qalqalah': 'قطبجد',
    'ikhfa': 'ن' + TAN, 'idghaam_ghunnah': 'ن' + TAN, 'idghaam_no_ghunnah': 'ن' + TAN, 'iqlab': 'ن' + TAN,
    'ikhfa_shafawi': 'م', 'idghaam_shafawi': 'م', 'ghunnah': 'نم',
    'madd_2': MADD, 'madd_246': MADD, 'madd_6': MADD, 'madd_munfasil': MADD, 'madd_muttasil': MADD,
    'hamzat_wasl': 'ٱ',
}
# cpfair's rule → the course's rule id (course.json `rules`); hamzat_wasl and silent letters are only used to keep
# the shift and are not shown.
RULE = {
    'lam_shamsiyyah': 'lam-shamsiyyah', 'qalqalah': 'qalqalah', 'ikhfa': 'ikhfa', 'idghaam_ghunnah': 'idgham-ghunnah',
    'idghaam_no_ghunnah': 'idgham-no-ghunnah', 'iqlab': 'iqlab', 'ikhfa_shafawi': 'ikhfa-shafawi',
    'idghaam_shafawi': 'idgham-shafawi', 'ghunnah': 'ghunnah', 'madd_2': 'madd-tabee3i', 'madd_246': 'madd-arid',
    'madd_6': 'madd-lazim', 'madd_munfasil': 'madd-munfasil', 'madd_muttasil': 'madd-muttasil',
    'idghaam_mutajanisayn': 'idgham-mutajanisain', 'idghaam_mutaqaribayn': 'idgham-mutaqaribain',
}
STEPS = [0, 1, -1, 2, -2, 3, -3, 4, 5, 6, -4]


def place(text, notes):
    """[(token index, course rule id)] in order, without repeats, and how many rules were not found."""
    starts, i = [], 0
    for w in text.split(' '):
        starts.append(i)
        i += len(w) + 1
    shift, out, missed = 0, [], 0
    for n in notes:
        r = n['rule']
        if r not in RULE and r not in LETTER:
            continue
        want = LETTER.get(r)
        pos = None
        if want:
            for k in STEPS:
                p = n['start'] + shift + k
                if 0 <= p < len(text) and text[p] in want:
                    pos, shift = p, shift + k
                    break
            if pos is None:
                missed += 1
                continue
        else:
            pos = min(max(n['start'] + shift, 0), len(text) - 1)
        if r not in RULE:
            continue
        tok = max(k for k, s in enumerate(starts) if s <= pos)
        rule = RULE[r]
        # cpfair's 2-4-6 madd is the madd before a stop: on a waw or yaa with sukun after a fatha it is madd al-leen
        if r == 'madd_246' and text[pos] in 'وي' and text[pos + 1:pos + 2] == '\u06e1':
            rule = 'madd-leen'
        item = [tok, rule]
        if item not in out:
            out.append(item)
    return out, missed


def main():
    verses = QURAN['s'][1]['v']
    ayahs, missed, total = {}, 0, 0
    for x in SRC:
        found, m = place(verses[x['ayah'] - 1], x['annotations'])
        ayahs[str(x['ayah'])] = found
        missed += m
        total += len(x['annotations'])
    assert len(ayahs) == len(verses) == 286
    out = {
        'src': 'cpfair/quran-tajweed (github.com/cpfair/quran-tajweed) · commit 496f71c · CC BY 4.0',
        'credit': 'أحكام التجويد على كلمات سورة البقرة: مشروع quran-tajweed (cpfair)، برخصة CC BY 4.0، مُطابَقةً على نصّ المصحف في التطبيق.',
        'needs_review': True,
        'missed': missed,
        'ayahs': ayahs,
    }
    path = os.path.join(ROOT, 'src/tajwid/data/baqara.json')
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print(f'{len(ayahs)} ayahs, {sum(len(v) for v in ayahs.values())} rules placed, {missed} of {total} notes not found')


if __name__ == '__main__':
    main()
