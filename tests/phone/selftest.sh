#!/usr/bin/env bash
# The virtual-phone self-test (Mahdi's OK: 15 Dec 2026, "Set it up").
# Runs on an Android emulator in GitHub Actions: installs the test app, plays the moves Mahdi makes
# (taps, card swipes, page swipes, the 0.6 s hold, the menu, the Quran bookmark), and keeps pictures,
# short videos and a results list in phone/. A FATAL line (install or crash) fails the job; a GAP line
# is a difference to fix before Mahdi gets the app.
set -u
APK="$1"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT=phone
PKG=com.mahdicorp.manhaji
mkdir -p "$OUT"
RES="$OUT/results.txt"
: > "$RES"
FAILED=0
n=0

pass() { echo "PASS  $*" | tee -a "$RES"; }
gap() { echo "GAP   $*" | tee -a "$RES"; }
fatal() { echo "FATAL $*" | tee -a "$RES"; FAILED=1; }
shot() { n=$((n + 1)); adb exec-out screencap -p > "$OUT/$(printf %02d $n)-$1.png"; }
# A dump that fails (for example "could not get idle state" while something keeps moving) is kept in dump-errors.txt.
dump() {
  adb shell rm -f /sdcard/ui.xml > /dev/null 2>&1
  local o; o=$(adb shell uiautomator dump /sdcard/ui.xml 2>&1)
  echo "$o" | grep -qi "dumped to" || echo "$(date +%T) $o" >> "$OUT/dump-errors.txt"
  rm -f "$OUT/ui.xml"; adb pull /sdcard/ui.xml "$OUT/ui.xml" > /dev/null 2>&1
}
at() { dump; python3 -I "$HERE/ui.py" "$OUT/ui.xml" "$1" "${2:-1}"; }
has() { at "$1" > /dev/null; }
tap() { local p; p=$(at "$1" "${2:-1}") || return 1; adb shell input tap $p; sleep "${3:-1.5}"; }
swipe() { adb shell input swipe "$@"; sleep 1.5; }
clip() { adb shell screenrecord --time-limit "$2" --bit-rate 1500000 "/sdcard/$1.mp4" & }
pullclip() { sleep 1; adb pull "/sdcard/$1.mp4" "$OUT/$1.mp4" > /dev/null 2>&1; }
alive() { [ -n "$(adb shell pidof $PKG | tr -d '\r')" ]; }

# A phone the size of Mahdi's tests (412 css px wide), animations on so the effects show.
adb shell wm size 540x1200
adb shell wm density 210
adb shell settings put system time_12_24 24 > /dev/null 2>&1
W=540; H=1200

# 1. Install: an install or parse failure stops everything.
out=$(adb install -r "$APK" 2>&1)
echo "$out"
if echo "$out" | grep -q Success; then pass "the test app installs"; else fatal "the test app does not install: $out"; echo "$out" > "$OUT/install.txt"; exit 1; fi
adb shell pm grant $PKG android.permission.POST_NOTIFICATIONS > /dev/null 2>&1

# 2. Open it like Mahdi does, and let the opening play.
adb logcat -c
clip 01-opening 10
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1
sleep 11
pullclip 01-opening
if alive; then pass "the app opens"; else fatal "the app closed at start"; fi
# The virtual phone draws without a graphics card, so the opening plays slowly: wait for Home's tab bar
# (up to 2 minutes), keeping a picture of what shows meanwhile.
shot opening-still
waited=11
reopened=0
until has "الرئيسية" || [ $waited -ge 130 ]; do
  # If the virtual phone's system closed the app while it loaded, say so and open it once more.
  if ! alive && [ $reopened -eq 0 ]; then
    gap "the virtual phone's system closed the app while it loaded (after ${waited} s); opening it again"
    adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 > /dev/null 2>&1; reopened=1
  fi
  sleep 5; waited=$((waited + 5))
done
cp "$OUT/ui.xml" "$OUT/ui-home.xml" 2>/dev/null || true
shot home
if has "الرئيسية"; then pass "Home shows its tab bar (after ${waited} s on the virtual phone)"; else gap "Home's tab bar not found after ${waited} s"; fi

# 3. Home cards: a finger swipe moves the deck (v23: cards follow the finger).
clip 02-card-swipe 7
sleep 0.5
swipe 120 $((H * 45 / 100)) 440 $((H * 45 / 100)) 300
shot home-card-swiped
swipe 120 $((H * 45 / 100)) 440 $((H * 45 / 100)) 300
pullclip 02-card-swipe
shot home-card-swiped-2

# 4. The pull-out menu.
if tap "القائمة" 1 1.2; then shot menu-open; pass "the menu opens"; adb shell input tap $((W / 2)) $((H / 2)); sleep 1; else gap "the menu button not found"; fi

# 5. Tasks page from the tab bar, then a sideways page swipe and back.
if tap "مهامي"; then pass "the tasks page opens from the tab bar"; else gap "the tasks tab not found"; fi
tap "عرض القائمة" 1 1 || true
shot tasks-list
clip 03-page-swipe 6
sleep 0.5
swipe 60 $((H * 70 / 100)) 480 $((H * 70 / 100)) 250
swipe 480 $((H * 70 / 100)) 60 $((H * 70 / 100)) 250
pullclip 03-page-swipe
shot tasks-after-page-swipes

# 6. Gap 3 (15 Dec 20:41): a task opened from the list has v23's «تمّ بحمد الله» button.
if tap "الذكر والفضل"; then
  shot task-sheet
  if tap "تمّ بحمد الله" 1 1.5; then
    pass "a task sheet has «تمّ بحمد الله»"
    if has "تمّ بحمد الله"; then gap "the sheet stays open after «تمّ بحمد الله»"; else pass "«تمّ بحمد الله» marks the task and closes the sheet"; fi
    shot task-marked
  else
    has "اضغط على الدائرة" && pass "a counted task sheet shows v23's counter" || gap "the task sheet has no «تمّ بحمد الله» button"
    adb shell input keyevent KEYCODE_BACK; sleep 1
  fi
else
  gap "no task row to open"
fi

# 7. Hold a task 0.6 s or more, then drag it down (v23's reorder).
if p=$(at "الذكر والفضل" 2); then
  set -- $p
  clip 04-hold-reorder 6
  sleep 0.5
  adb shell input motionevent DOWN "$1" "$2"
  sleep 0.9
  for d in 30 60 90 120 150; do adb shell input motionevent MOVE "$1" $(($2 + d)); sleep 0.15; done
  shot hold-lifted
  adb shell input motionevent UP "$1" $(($2 + 150))
  pullclip 04-hold-reorder
  shot hold-dropped
  pass "the hold move was played (see the video)"
else
  gap "no second task row to hold"
fi

# 8. Gap 2: the Quran wird task continues from the last page read.
if tap "صفحة (هدف الختمة)"; then
  if tap "أكمل القراءة من صفحة" 1 3; then
    has "صفحات المصحف" && pass "the Quran task opens the mushaf at the last page" || gap "the Quran task did not open a mushaf page"
    shot wird-to-page
  else
    gap "the Quran task sheet has no «أكمل القراءة من صفحة»"; adb shell input keyevent KEYCODE_BACK; sleep 1
  fi
else
  gap "the Quran task row was not found on today's list"
  tap "الرئيسية" || true
  tap "المصحف" 1 3 || true
fi

# 9. Gap 1: the Quran bookmark turns saffron and hangs v23's ribbon.
if tap "ضع علامة على هذه الصفحة" 1 1.5; then
  shot quran-bookmarked
  has "إزالة العلامة من هذه الصفحة" && pass "the bookmark is set and shown" || gap "the bookmark did not change state"
else
  has "إزالة العلامة من هذه الصفحة" && { pass "the page already has the bookmark"; shot quran-bookmarked; } || gap "the Quran bookmark button not found"
fi
# 9b. v23 sets the bookmark by holding a verse: hold one for 1.2 s and see what the phone shows.
adb shell input motionevent DOWN $((W / 2)) $((H * 40 / 100))
sleep 1.2
shot quran-verse-holding
adb shell input motionevent UP $((W / 2)) $((H * 40 / 100))
sleep 1.5
shot quran-verse-held

# 9c. The side pull tab on the Quran page, then the rail's «المصحف»: it should go where he reads.
adb shell input tap 6 $((H / 2)); sleep 1.2
shot quran-rail-open
if tap "المصحف" 1 3; then shot quran-from-rail; has "صفحات المصحف" && pass "the rail's «المصحف» opens the page he reads" || gap "the rail's «المصحف» did not open a mushaf page"; else gap "the rail's «المصحف» not found"; fi
clip 05-quran-swipe 5
sleep 0.5
swipe 60 $((H / 2)) 480 $((H / 2)) 300
pullclip 05-quran-swipe
shot quran-next-page

# 10. Back to Home with the phone's back button (it must never quit the app).
adb shell input keyevent KEYCODE_BACK; sleep 1.5
adb shell input keyevent KEYCODE_BACK; sleep 1.5
alive && pass "back never quits the app" || gap "back closed the app"
shot after-back
dump; cp "$OUT/ui.xml" "$OUT/ui-end.xml" 2>/dev/null || true

# 11. Crashes.
adb logcat -d > "$OUT/logcat.txt" 2>/dev/null
if grep -q "FATAL EXCEPTION" "$OUT/logcat.txt"; then fatal "the app crashed (see logcat.txt)"; else pass "no crash"; fi
grep -E "chromium.*(Uncaught|Error)" "$OUT/logcat.txt" | head -20 > "$OUT/page-errors.txt" || true
[ -s "$OUT/page-errors.txt" ] && gap "the page printed errors (see page-errors.txt)" || pass "no page errors"

rm -f "$OUT/ui.xml"
echo "---- results ----"
cat "$RES"
exit $FAILED
