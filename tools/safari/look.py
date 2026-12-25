#!/usr/bin/env python3
"""Look at the game in WebKit, the engine of Safari on the iPhone. Chromium does not show faults that only Safari has.

  apt-get install -y gir1.2-webkit2-4.1 python3-gi xvfb imagemagick        (Ubuntu; use the system's own Python)
  python3 -m http.server 8963 &                                            (in the root of the repo)
  xvfb-run -a -s "-screen 0 393x793x24" python3.12 tools/safari/look.py http://localhost:8963/game/ /tmp/out- steps.json

steps.json is a list of [what, value, milliseconds to wait after it]:
  ["js", "document.querySelector('#guest').click();1", 1800]               run this, print what it gives back
  ["screen", "hub", 100]                                                   take a picture: /tmp/out-hub.png
Sideways: W=852 H=393, and the same size for xvfb-run. Set LIBGL_ALWAYS_SOFTWARE=1 without a graphics card, and
WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS=1 in a container that runs as root (own pages only).
It is not the iPhone itself (touch, notch and memory differ), but it paints like it. Nothing is kept between two runs."""
import json, os, subprocess, sys
import gi
gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1')
from gi.repository import GLib, Gtk, WebKit2

url, out, steps = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
W, H = int(os.environ.get('W', 393)), int(os.environ.get('H', 793))
window = Gtk.Window(); window.set_default_size(W, H)
view = WebKit2.WebView.new_with_context(WebKit2.WebContext.new_ephemeral()); view.set_size_request(W, H)
settings = view.get_settings()
settings.set_property('hardware-acceleration-policy', WebKit2.HardwareAccelerationPolicy.ALWAYS)
settings.set_property('enable-write-console-messages-to-stdout', True)
settings.set_property('user-agent', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1')
window.add(view); window.show_all()
at = 0

def result(v, r):
    try: print('js:', v.evaluate_javascript_finish(r).to_string()[:2000], flush=True)
    except Exception as e: print('js error:', e, flush=True)

def step():
    global at
    if at >= len(steps): Gtk.main_quit(); return False
    what, value, wait = steps[at]; at += 1
    if what == 'js': view.evaluate_javascript(value, len(value.encode()), None, None, None, result)
    if what == 'screen': subprocess.run(['import', '-window', 'root', out + value + '.png'])
    GLib.timeout_add(wait, step); return False

def loaded(v, event):
    if event == WebKit2.LoadEvent.FINISHED and not at: GLib.timeout_add(1500, step)

view.connect('load-changed', loaded); view.load_uri(url)
GLib.timeout_add_seconds(int(os.environ.get('LIMIT', 120)), Gtk.main_quit); Gtk.main()
