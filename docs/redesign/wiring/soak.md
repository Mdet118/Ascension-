# 75 · Long-play soak test

From repository root run CHROMIUM=/path/to/chromium python tests/soak.py --days 1. Fractional days allow smoke runs. A day means 86,400 simulation seconds. At 8× this takes at least three hours per full day. Uses an isolated context and actual game frames. A blocked save waits for the next safe boundary. No user saves touched.
