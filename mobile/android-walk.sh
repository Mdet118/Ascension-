#!/bin/bash
# Installs the test app on a running emulator, lets the robot walk, takes a picture each time it asks. Pictures and log go to $1
out=$1; mkdir -p $out; adb wait-for-device; until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 2; done
adb shell settings put global hide_error_dialogs 1; adb install -r android/app/build/outputs/apk/debug/app-debug.apk || exit 1
adb logcat -c; adb logcat -v brief > $out/log.txt & L=$!; adb shell am start -W -n com.mdet118.ascension/.MainActivity
seen=0; for i in $(seq 600); do n=$(grep -c 'WALK SHOT' $out/log.txt); if [ "$n" -gt "$seen" ]; then seen=$n; sleep 1; w=$(grep -o 'WALK SHOT [a-z]*' $out/log.txt | tail -1 | awk '{print $3}'); adb exec-out screencap -p > $out/$w.png; fi; grep -q 'WALK END' $out/log.txt && break; sleep 1; done
# the back button: from the campaign it must not crash the app
adb shell input keyevent 4; sleep 3; adb exec-out screencap -p > $out/back.png; adb shell pidof com.mdet118.ascension >/dev/null && echo "WALK PASS alive after the back button" >> $out/log.txt || echo "WALK FAIL gone after the back button" >> $out/log.txt
kill $L; grep -o 'WALK [A-Z]* .*' $out/log.txt; grep -E 'FATAL|AndroidRuntime.*Exception' $out/log.txt | head; grep -q 'WALK END' $out/log.txt && ! grep -q 'WALK FAIL' $out/log.txt
