#!/bin/bash
# Installs the test app on a running emulator, lets the robot walk, takes a picture each time it asks. Pictures and log go to $1
out=$1; mkdir -p $out; for i in $(seq 180); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done
[ $i = 180 ] && { echo 'the emulator does not start'; adb devices; tail -40 /tmp/emu.txt; exit 1; }; echo "started after $((i*2)) s"
adb shell settings put global hide_error_dialogs 1; adb install -r android/app/build/outputs/apk/debug/app-debug.apk || exit 1
adb logcat -c; adb logcat -v brief > $out/log.txt & L=$!; adb shell am start -W -n com.mdet118.ascension/.MainActivity
seen=0; for i in $(seq 600); do n=$(grep -c 'WALK SHOT' $out/log.txt); if [ "$n" -gt "$seen" ]; then seen=$n; sleep 1; w=$(grep -o 'WALK SHOT [a-z]*' $out/log.txt | tail -1 | awk '{print $3}'); adb exec-out screencap -p > $out/$w.png; fi; grep -q 'WALK END' $out/log.txt && break; sleep 1; done
# the back button: from the campaign it must not crash the app
adb shell input keyevent 4; sleep 3; adb exec-out screencap -p > $out/back.png; adb shell pidof com.mdet118.ascension >/dev/null && echo "WALK PASS alive after the back button" >> $out/log.txt || echo "WALK FAIL gone after the back button" >> $out/log.txt
kill $L; grep -a -A400 'WALK SHOT waves' $out/log.txt | grep -aiE 'mdet118|chromium|Capacitor|DEBUG|libc|lowmem|am_|ActivityManager|crash' | cut -c1-260 | head -90; grep -aE 'Process com.mdet118.ascension.*(died|has died)|F DEBUG|F/DEBUG|libc.*Fatal|crash_dump|lowmemorykiller|onRenderProcessGone|Render process' $out/log.txt | head -30; adb get-state >/dev/null 2>&1 || { echo "the emulator died"; tail -30 /tmp/emu.txt; free -m; };  grep -o 'WALK [A-Z]* .*' $out/log.txt; grep -E 'FATAL|AndroidRuntime.*Exception' $out/log.txt | head; grep -q 'WALK END' $out/log.txt && ! grep -q 'WALK FAIL' $out/log.txt
