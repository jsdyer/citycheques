"""Check the actual static site at phone and desktop widths."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def exercise(page):
    get = page.locator
    page.set_default_timeout(6500)
    get('#app').wait_for()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.screenshot(path=ROOT / 'browser-checks' / f"{page.viewport_size['width']}.png")
    assert get('.receipt').count() == 2
    assert '$4,617,988' in get('#grid').inner_text()
    assert get('.record').first.get_attribute('href').endswith('#page=132')
    get('#cities button').filter(has_text='Burnaby').click()
    assert get('.receipt').count() == 1
    page.reload()
    get('#app').wait_for()
    assert '$1,849,198' in get('#grid').inner_text()
    get('#find').fill('zznonexistent')
    assert 'No matches' in get('#grid').inner_text()
    get('#clear').click()
    get('#more').click()
    assert get('.receipt').count() > 12
    get('#ideas button').nth(1).click()
    assert 'Change unavailable' in get('#grid').inner_text()
    previous = page.url
    get('#how').click()
    assert get('#method').evaluate("d => d.open")
    assert page.url == previous
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")


def main():
    (ROOT / 'browser-checks').mkdir(exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pl:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            for width in (375, 1280):
                errors = []
                page = browser.new_page(viewport={'width': width, 'height': 850})
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body=''))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                exercise(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
