"""Serve repository assets at a Pages-style URL without external requests."""
from pathlib import Path
from urllib.parse import urlsplit


ASSET_TYPES = {
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
}


def serve(page, document):
    # Keep the test host in sync with new root scripts and styles. Use a
    # file inventory so a request can never select an arbitrary disk path.
    root = Path(__file__).resolve().parents[1]
    files = [*root.iterdir(), *root.glob('village/*.webp')]
    assets = {p.relative_to(root).as_posix(): p for p in files
              if p.suffix in ASSET_TYPES and p.is_file() and not p.is_symlink()}

    def handle(route):
        url = urlsplit(route.request.url)
        if url.hostname != 'localhost':
            return route.abort()
        name = url.path.removeprefix('/Ascension-/').removeprefix('/')
        if name in ('', 'classic.html'):
            return route.fulfill(content_type='text/html', body=document())
        asset = assets.get(name)
        if asset is None:
            return route.fulfill(status=404, content_type='text/plain', body='Missing test asset')
        return route.fulfill(content_type=ASSET_TYPES[asset.suffix], body=asset.read_bytes())

    page.route('**/*', handle)


def enter_classic(page):
    """Exercise the title form before running a Classic scenario on current builds."""
    if page.locator('#titleScreen[open]').count():
        page.evaluate("""()=>{
            $('startMap').checked=false;
            $('titleNew').click();
            $('worldForm').requestSubmit();
        }""")
        assert not page.locator('#titleScreen[open]').count()


def load_frontier(page, size=20):
    """Run the old procedural campaign scenarios on their saved map size.

    In particular, region 210 is the capital of a 20x20 save, not Crownlands.
    Keep the player's chosen difficulty, economy and faction count.
    """
    page.evaluate("""size=>{
        const old=fresh(s.generation.seed,size,s.generation.kingdoms);
        old.kingdom=s.kingdom;
        const raw=JSON.stringify(old);
        if(!enterWorld(decodeSave(raw),false,false,raw))throw Error('Frontier load failed');
        resetCamera(true);
    }""",size)
