#!/bin/bash
# The same on the iPhone simulator: ios-walk.sh <App.app> <out>
app=$1; out=$2; mkdir -p $out; id=$(xcrun simctl list devices available -j | python3 -c "
import json,sys
d=json.load(sys.stdin)['devices'];L=[(k,x['name'],x['udid']) for k,v in d.items() if 'iOS' in k for x in v if x['name'].startswith('iPhone')]
L.sort(key=lambda x:(x[0],'Pro' in x[1] and 'Max' not in x[1]));print(L[-1][2]);print(L[-1],file=sys.stderr)")
xcrun simctl boot $id; xcrun simctl bootstatus $id -b >/dev/null; xcrun simctl install $id "$app" || exit 1
xcrun simctl launch --console-pty $id com.mdet118.ascension > $out/log.txt 2>&1 & 
seen=0; for i in $(seq 700); do n=$(grep -c 'WALK SHOT' $out/log.txt); if [ "$n" -gt "$seen" ]; then seen=$n; sleep 1; w=$(grep -o 'WALK SHOT [a-z]*' $out/log.txt | tail -1 | awk '{print $3}'); xcrun simctl io $id screenshot $out/$w.png >/dev/null 2>&1; fi; grep -q 'WALK END' $out/log.txt && break; sleep 1; done
xcrun simctl io $id screenshot $out/end.png >/dev/null 2>&1; grep -o 'WALK [A-Z]* .*' $out/log.txt; grep -q 'WALK END' $out/log.txt || { echo 'the walk stopped; the last lines:'; tail -25 $out/log.txt | cut -c1-250; ls ~/Library/Logs/DiagnosticReports 2>/dev/null | tail -5; }; [ -s $out/log.txt ] && ! grep -q WALK $out/log.txt && tail -60 $out/log.txt; grep -q 'WALK END' $out/log.txt && ! grep -q 'WALK FAIL' $out/log.txt
