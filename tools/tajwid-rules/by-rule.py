"""Builds src/tajwid/data/by-rule.json: «تعلّم القواعد بالأمثلة» (D-TAJWID-5). For each rule, from the rules found on
the words of Juz Amma (rules.json, cpfair/quran-tajweed, CC BY 4.0): 3 short example ayahs to teach it, 3 quiz
questions on other ayahs (2 with this rule, 1 with a near rule of the same family, to tell them apart) and the ayah
to read in «دورك». Shortest ayahs first (fewest words), then mushaf order, one ayah per surah where possible.
Nothing is typed by hand: words and ayahs come from quran.json, rule names and lines from the course.

Run: python3 tools/tajwid-rules/by-rule.py
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
QURAN = json.load(open(os.path.join(ROOT, 'src/content/quran.json'), encoding='utf-8'))
RULES = json.load(open(os.path.join(ROOT, 'src/tajwid/data/rules.json'), encoding='utf-8'))

GROUPS = [
    ('nun', 'النون الساكنة والتنوين', ['idgham-ghunnah', 'idgham-no-ghunnah', 'iqlab', 'ikhfa']),
    ('meem', 'الميم الساكنة', ['ikhfa-shafawi', 'idgham-shafawi']),
    ('ghunnah', 'الغنّة واللام', ['ghunnah', 'lam-shamsiyyah']),
    ('qalqalah', 'القلقلة', ['qalqalah']),
    ('madd', 'المدود', ['madd-tabee3i', 'madd-muttasil', 'madd-munfasil', 'madd-lazim', 'madd-arid', 'madd-leen']),
]
# the near rules a question may offer as wrong answers (the same family first)
NEAR = {
    'nun': ['idgham-ghunnah', 'idgham-no-ghunnah', 'iqlab', 'ikhfa', 'izhar'],
    'meem': ['ikhfa-shafawi', 'idgham-shafawi', 'izhar-shafawi', 'ikhfa'],
    'ghunnah': ['ghunnah', 'lam-shamsiyyah', 'lam-qamariyyah', 'idgham-ghunnah'],
    'qalqalah': ['qalqalah', 'ghunnah', 'tafkheem', 'madd-tabee3i'],
    'madd': ['madd-tabee3i', 'madd-muttasil', 'madd-munfasil', 'madd-lazim', 'madd-arid', 'madd-leen'],
}
MAX_WORDS = 8


def places(rule):
    """[(words, s, a, w)] where the rule is on word w, short ayahs of Juz Amma first."""
    out = []
    for s in range(78, 115):
        for a, found in RULES['surahs'][str(s)].items():
            n = len(QURAN['s'][s - 1]['v'][int(a) - 1].split(' '))
            if n > MAX_WORDS:
                continue
            for w, r in found:
                if r == rule:
                    out.append((n, s, int(a), w))
    out.sort()
    return out


def pick(cands, k, used):
    """k places from distinct ayahs not used yet, from distinct surahs first."""
    got, surahs = [], set()
    for strict in (True, False):
        for n, s, a, w in cands:
            if len(got) == k:
                return got
            if (s, a) in used or (strict and s in surahs):
                continue
            got.append((s, a, w))
            used.add((s, a))
            surahs.add(s)
    return got


def on_word(s, a, w):
    return {r for x, r in RULES['surahs'][str(s)][str(a)] if x == w}


def question(s, a, w, rule, group, seed):
    wrong = [r for r in NEAR[group] if r not in on_word(s, a, w)]
    wrong = (wrong[seed % len(wrong):] + wrong[:seed % len(wrong)])[:3]
    at = seed % (len(wrong) + 1)
    options = wrong[:at] + [rule] + wrong[at:]
    return {'s': s, 'a': a, 'w': w, 'options': options, 'answer': at}


def main():
    out = {'src': RULES['src'], 'credit': RULES['credit'], 'needs_review': True, 'groups': [], 'rules': []}
    seed = 0
    for gid, title, ids in GROUPS:
        out['groups'].append({'id': gid, 'title': title})
        for rule in ids:
            cands = places(rule)
            used = set()
            ex = pick(cands, 3, used)
            mine = pick(cands, 2, used)
            sib = [r for r in NEAR[gid] if r != rule and r in ids] or [r for r in NEAR[gid] if r != rule]
            other = []
            for r in sib:
                other = pick(places(r), 1, used)
                if other:
                    other = [(s, a, w, r) for s, a, w in other]
                    break
            qs = [(s, a, w, rule) for s, a, w in mine] + other
            qs = qs[1:2] + qs[2:] + qs[:1]  # the near rule is not the last question
            quiz = []
            for s, a, w, r in qs:
                seed += 1
                quiz.append(question(s, a, w, r, gid, seed))
            assert len(ex) == 3 and len(quiz) >= 2, rule
            out['rules'].append({'id': rule, 'group': gid, 'examples': [{'s': s, 'a': a, 'w': w} for s, a, w in ex],
                                 'quiz': quiz, 'turn': {'s': ex[0][0], 'a': ex[0][1]}})
    with open(os.path.join(ROOT, 'src/tajwid/data/by-rule.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    for r in out['rules']:
        ex = ' · '.join(QURAN['s'][e['s'] - 1]['v'][e['a'] - 1].split(' ')[e['w']] for e in r['examples'])
        print(r['id'], len(r['quiz']), ex)


if __name__ == '__main__':
    main()
