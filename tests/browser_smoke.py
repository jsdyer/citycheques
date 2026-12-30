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


def exercise_round(page):
    get = page.locator
    get('#tie-open').click()
    assert page.url.endswith('#tie=suppliers&view=play')
    page.reload()
    get('#tie-picks').wait_for()
    page.evaluate('document.fonts.ready')
    assert get('.tie-value').all_inner_texts() == ['?', '?']
    assert get('#tie-picks button').count() == 3
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    for i in range(3):
        choice = get('#tie-picks button').nth(i)
        box = choice.bounding_box()
        assert box['y'] + box['height'] <= page.viewport_size['height']
        choice.click()
        assert page.url.endswith('#tie=suppliers&view=answer')
        result = get('#tie-result')
        assert ('$69,507' in result.inner_text()) and ('Correct' in result.inner_text()) == (i == 2)
        box = result.bounding_box()
        assert box['y'] + box['height'] <= page.viewport_size['height']
        if i != 2:
            get('#tie-retry').click()
    assert get('.tie-lines a').first.get_attribute('href').endswith('#page=132')
    assert get('.tie-lines a').last.get_attribute('href').endswith('#page=77')
    get('#tie-next').click()
    page.reload()
    get('#tie-controls').wait_for()
    assert '$257' in get('#tie-result').inner_text()
    assert get('.tie-value').all_inner_texts() == ['$135,704', '$135,961']
    assert get('.tie-lines a').count() == 3
    get('.tie-slip select').last.select_option('2024')
    assert 'Michelin' in get('#tie-title').inner_text()
    get('#tie-browse').click()
    assert get('#tie-picker option').count() == 23
    original = get('#tie-picker').input_value()
    get('#tie-forward').click()
    assert original != get('#tie-picker').input_value()
    get('#tie-prev').click()
    assert '$69,507' in get('#tie-rows').inner_text()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    get('#tie-search').click()
    assert get('#tie').is_hidden()
    get('#find').fill('Costco')
    assert '$135,961' in get('#grid').inner_text()
    assert 'q=Costco' in page.url


def main():
    (ROOT / 'browser-checks').mkdir(exist_ok=True)
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT / 'dist'))
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server, sync_playwright() as pl:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pl.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
        try:
            for width in (320, 375, 1280):
                errors = []
                page = browser.new_page(viewport={'width': width, 'height': 568 if width == 320 else 850})
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.route('**/assets/tool-metrics.js', lambda r: r.fulfill(body=''))
                page.goto(f'http://127.0.0.1:{server.server_port}/')
                exercise(page)
                exercise_round(page)
                assert not errors, errors
                page.close()
        finally:
            browser.close()
            server.shutdown()


if __name__ == '__main__':
    main()
