"""Serve repository assets at a Pages-style URL without external requests."""
from pathlib import Path

def serve(page, document):
    def handle(route):
        path = route.request.url.split('?', 1)[0]
        if '/village/' in path and path.endswith('.webp'):
            return route.fulfill(content_type='image/webp',body=(Path('village')/Path(path).name).read_bytes())
        for name, mime in [('city-art.js','application/javascript'),('village.css','text/css'),('hud.css','text/css'),('hud.js','application/javascript'),('march.js','application/javascript'),('towns.js','application/javascript'),('orders.js','application/javascript'),('bandits.js','application/javascript'),('city-render.js','application/javascript'),('districts.js','application/javascript'),('world-view.js','application/javascript'),('title.js','application/javascript'),('title.css','text/css'),('vale.svg','image/svg+xml'),('factions.js','application/javascript'),('interface.js','application/javascript'),('interface.css','text/css')]:
            if path.endswith('/'+name):
                return route.fulfill(content_type=mime,body=Path(name).read_text())
        return route.fulfill(content_type='text/html',body=document())
    page.route('**/*',handle)

def enter_classic(page):
    """Exercise the title form before running a Classic scenario on current builds."""
    if page.locator('#titleScreen[open]').count():
        page.evaluate("""()=>{
            $('startMap').checked=false;
            $('titleNew').click();
            $('worldForm').requestSubmit();
        }""")
        assert not page.locator('#titleScreen[open]').count()
