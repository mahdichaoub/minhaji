# Finds a thing on the phone screen in a uiautomator dump, by its words (text or spoken name).
# Usage: python3 -I ui.py dump.xml "words" [n]   -> prints "x y" (the centre of the n-th match), exit 1 if none.
import re
import sys
import xml.etree.ElementTree as ET

path, words = sys.argv[1], sys.argv[2]
n = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3] else 1
try:
    root = ET.parse(path).getroot()
except Exception:
    sys.exit(1)
hits = []
for node in root.iter('node'):
    said = (node.get('text') or '') + ' ' + (node.get('content-desc') or '')
    if words in said:
        m = re.match(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', node.get('bounds') or '')
        if m:
            x1, y1, x2, y2 = map(int, m.groups())
            if x2 > x1 and y2 > y1:
                hits.append(((x1 + x2) // 2, (y1 + y2) // 2))
if len(hits) < n:
    sys.exit(1)
print(*hits[n - 1])
