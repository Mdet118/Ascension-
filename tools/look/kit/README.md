# Battle buildings

`kit.py` cuts towers and houses out of the map's castles, towns and villages (`game/look/props.json`) and writes `game/look/kit.json`. The pictures stay in `atlas.webp`.
Each piece has a detailed and a light (`_lo`) version. `l` is the average brightness of its roof, so any roof colour comes out equally strong.
The battle (`game/siege/view.js`, `KIT`) uses them as many copies of one model; keeps are the whole castle or fort of the map.

    python3 tools/look/kit/kit.py
