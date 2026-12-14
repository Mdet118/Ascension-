"""Serve repository assets at a Pages-style URL without external requests."""
from pathlib import Path

def serve(page, document):
    def handle(route):
        path = route.request.url
        for name, mime in [('factions.js','application/javascript'),('interface.js','application/javascript'),('interface.css','text/css')]:
            if path.endswith('/'+name):
                return route.fulfill(content_type=mime,body=Path(name).read_text())
        return route.fulfill(content_type='text/html',body=document())
    page.route('**/*',handle)
