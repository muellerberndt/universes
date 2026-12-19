#!/usr/bin/env python3
"""Compare the two public pages with the full records using Chromium."""
import argparse
import json
import math
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = 'L4-1805'


def check_sphere(page, name, tracks, law, paired):
    record = json.loads((ROOT / 'records' / 'spindle' / f'{name}.json').read_text())
    control = json.loads((ROOT / 'records' / 'loom' / f'{name}.json').read_text())
    assert record['loom_field_identical'] is True
    assert control['writes'] == record['writes']
    page.select_option('#pick', name)
    page.wait_for_selector('#reading')
    assert page.url.endswith('#' + name)
    assert page.locator('#record').get_attribute('href') == f'records/{law}/{name}.json'
    assert page.locator('[data-law][aria-current]').get_attribute('data-law') == law
    returns = json.loads((ROOT / 'returns/scores.json').read_text())['results']
    trips = next((r['trips'] for r in returns if r['sphere'] == name), [])
    assert page.locator('.mo-returns').is_visible() == bool(trips), name
    if trips:
        picker = page.locator('.mo-returns select')
        starts = list(dict.fromkeys(t['lineage'] for t in trips))
        assert picker.locator('option').count() == len(starts) + 1
        for index, origin in enumerate(starts):
            sequence = [t for t in trips if t['lineage'] == origin]
            picker.select_option(str(index))
            slider = page.locator('#motion input')
            assert slider.input_value() == str(sequence[0]['departure'])
            assert slider.get_attribute('max') == str(sequence[-1]['arrival'])
            slider.press('End')
            assert 'back at A' in page.inner_text('.mo-where')
            assert ' + '.join(str(t['elapsed']) for t in sequence) + ' ticks at A' in page.inner_text('.mo-where')
        picker.select_option('')
        assert page.locator('#motion input').get_attribute('min') == '1'
    home = json.loads((ROOT / 'home.json').read_text()).get(name)
    assert page.locator('#homeForecast').evaluate('e => e.hidden') == (home is None)
    if home:
        assert page.locator('#homeRecord').get_attribute('href') == f'home/{name}.json'
        forecast = page.locator('#homeResult').text_content()
        assert ('Both meters favor the forecast' in forecast) == home['all']['better']
        detail = json.loads((ROOT / 'home' / f'{name}.json').read_text())
        for label, row in zip(('all', 'quiet'), detail['rows']):
            expected = [1 if row[k]['lower'] > 0 else -1 if row[k]['upper'] < 0 else 0
                        for k in ('electric', 'magnetic')]
            assert home[label]['meters'] == expected
            if -1 in expected:
                message = forecast if label == 'all' else page.locator('#homeInfo').get_attribute('data-info')
                assert ('both meters favor zero' if expected == [-1, -1] else 'favors zero') in message.lower()
        more = page.locator('#homeInfo').get_attribute('data-info')
        assert f"{home['all']['n']:,} windows" in more
        assert more.count('two response directions resolved') == sum(bool(t['two']) for t in home.values())
        if home['quiet']['n']:
            assert f"{home['quiet']['n']:,} locally quiet windows" in more
            assert ('both meters favor the forecast' in more) == home['quiet']['better']
    stats = json.loads((ROOT / 'transfers.json').read_text())
    follow = json.loads((ROOT / 'comparisons.json').read_text())
    errors = json.loads((ROOT / 'routes.json').read_text())
    level = str(record['level'])
    assert page.locator('#sensitivity').is_visible() == (level == '6')
    assert page.locator('#rotationCheck').evaluate('e => e.hidden') == (level != '6')
    assert page.locator('#transfers').is_visible()
    for scope, measurements in [('single', stats['spheres'][name]), ('pooled', stats['levels'][str(record['level'])])]:
        page.locator('#' + scope).evaluate('(button) => button.click()')
        assert page.locator('#' + scope).get_attribute('aria-pressed') == 'true'
        readings = follow['spheres'][name] if scope == 'single' else follow['levels'][level]
        fields = json.loads((ROOT / 'field.json').read_text())
        meter = fields['spheres'][name] if scope == 'single' else fields['levels'][level]
        assert not page.locator('#turn').evaluate('e => e.hidden')
        choices = page.locator('#turnChart button').evaluate_all('a=>a.map(b=>b.getAttribute("aria-label"))')
        assert len(choices)==7
        for label, k in zip(choices, ('-1','0','0.5','1','1.5','lag','omit'), strict=True):
            z=meter['phase']['stats'][k]['z']
            assert (label.endswith('Unresolved') if z is None else abs(float(label.split(' · ')[1])-z)<=.00501)
        assert page.locator('#fieldRecord').get_attribute('href')==('field.json' if scope=='pooled' else 'field/'+name+'.json')
        angular = json.loads((ROOT / "angular.json").read_text())
        assert page.locator('#angular').evaluate('e => e.hidden') == (name not in angular)
        if name in angular:
            text = page.locator('#angularResult').text_content()
            if scope == 'single':
                limits = page.locator('.angular-range span:last-child').all_text_contents()
                assert len(limits) == 4 and ('Every tested' in text) == angular[name]['declines']
                for label, (_, _, lo, hi) in zip(limits, angular[name]['quarters'], strict=True):
                    a,b = (float(x.replace('−','-')) for x in label.split(' – '))
                    assert a <= lo < a + .000101 and b - .000101 < hi <= b, (label,lo,hi)
                assert page.locator('#angularRecord').get_attribute('href') == 'angular/' + name + '.json'
            else:
                samples = [v for v in angular.values() if str(v['level']) == level]
                assert str(sum(v['declines'] for v in samples)) + ' of 4' in text
                assert not page.locator('.angular-range').count()
        bars = errors['spheres'][name]['scores'] if scope == 'single' else errors['levels'][level]
        estimate = bars[str(2 ** int(level))]
        predicted = page.locator('#routeErrors .route-bar span:last-child').all_text_contents()
        assert predicted == ([f"{estimate[k]:.3f} rad" for k in ('continue','stay')] if estimate['windows'] else [])
        heading = readings['heading']
        if heading['headings']:
            assert f"{heading['headings']:,} heading forecasts" in page.locator('#headings').text_content()
        effect = readings['response']
        assert page.locator('#response').evaluate('e => e.hidden') == (effect['n'] == 0)
        if effect['n']:
            text = page.locator('#responseValues').text_content()
            assert f"{effect['real']:.4f}" in text and f"{effect['remote']['mean']:.4f}" in text
        for i, k in enumerate(('all', 'late', 'swaps', 'late_swaps')):
            fit = measurements['paired']['persistence'][k]
            values = page.locator('#transferTable tbody tr').nth(i).locator('td').all_text_contents()
            assert values[0] == f"{fit['pairs']:,}"
            for text, key in zip(values[1:], ('closing', 'next_opening'), strict=True):
                if fit['pairs']:
                    assert abs(float(text.replace('−', '-')) - fit[key]) <= .00501
                else:
                    assert text == '—'
    radius = json.loads((ROOT / 'reach.json').read_text())['levels'].get(level)
    assert page.locator('#reach').is_visible() == bool(radius)
    assert page.locator('#matchedLaunch').evaluate('e => e.hidden') == (level != '6')
    if level == '6':
        assert page.locator('#matchedLaunch a').get_attribute('href') == 'LOCATION.md'
        assert page.locator('#rotationCheck a').last.get_attribute('href') == 'audit.json'
    if radius:
        cells = page.locator('#reachGrid button')
        expected = [v for g in radius['distances'] for v in g['scores']]
        assert len(expected) == cells.count()
        assert page.locator('#reachRecord').get_attribute('href') == f'reach/{name}.json'
        labels = cells.evaluate_all('buttons => buttons.map(b => b.getAttribute("aria-label"))')
        for i,(label,v) in enumerate(zip(labels,expected,strict=True)):
            assert f'Write {i%32+1} ·' in label and label.startswith(f'{i//32} step')
            if v is not None:
                assert abs(float(label.split(' ')[-1].replace('−','-')) - v) <= .00501
    one = json.loads((ROOT / 'single.json').read_text()).get(name)
    assert page.locator('#oneMove').evaluate('e => e.hidden') == (one is None)
    if one:
        assert page.locator('#oneRecord').get_attribute('href') == f'single/{name}.json'
        label = page.locator('#oneWhere').text_content()
        assert f"Write {one['label']} · Homes {one['homes'][0]} and {one['homes'][1]}" in label
        assert ('Both meters' in label) == (one['grid'][5][4] == 3)
        cells = page.locator('#oneGrid td').all_text_contents()
        assert cells == [['·','E','L','E+L'][v] for row in one['grid'] for v in row]
    summary = page.inner_text('#lawDifference')
    pair = paired[name]
    assert f"{pair['different']:,} of {pair['signs']:,}" in summary
    for j, source in enumerate([record, control]):
        row = page.locator('#hands tbody tr').nth(j).locator('td').all_text_contents()
        fit = source['C'].get('angles') or []
        if fit:
            for value, expected in zip(row[1].split(' / '), fit, strict=True):
                assert math.isclose(float(value), expected, rel_tol=.0006), (name, row, fit)
        assert (row[2] == 'Pass') == source['C'].get(source['law'] + '_clock', False)
        assert source['C']['signs'] == pair['fit_signs']
    assert all(h == '#' + name for h in page.locator('[data-page]').evaluate_all(
        'links => links.map(a => a.hash)'))
    lines = record['B']['lines']
    both = [g for g in lines if g.get('eligible') and g.get('b1') and g.get('b2')]
    assert page.input_value('#scope') == ('both' if both else 'all')
    layer = page.locator('#spec canvas')
    if layer.count():
        page.wait_for_selector('#spec canvas[data-count]', state='attached')
    plotted = int(layer.get_attribute('data-count')) if layer.count() else page.locator('#spec circle').count()
    assert plotted == len(lines)
    assert page.locator('#table tbody tr').count() == min(300, len(both or lines))
    assert page.locator('#table th').count() == page.locator('#table tbody tr').first.locator('td').count()
    du = math.pi / (6 * math.log(3))
    dt = math.sqrt(1.5) / (3 * 2**record['level'])
    n = record['writes']
    assert page.text_content('#clock') == f'{3*n:,} comparisons · u = {n*du:.3f} · t = {n*dt:.3f}'
    bands = json.loads((ROOT / 'source.json').read_text())['spheres'][name]
    seen = [k for k, v in bands.items() if v['all'] and v['all']['resolved']]
    expected = ('in both bands.' if len(seen) == 2 else f'in the {seen[0]} only.' if seen else 'unresolved.')
    assert page.locator('#bands + #source').is_visible()
    assert page.inner_text('#sourceResult') == expected
    assert page.locator('#source a').get_attribute('href') == 'SOURCE.md'
    hint = page.locator('#sourceInfo').get_attribute('data-info')
    for k, group in bands.items():
        fit = group['all']
        value = (f"{fit['gain']:.3f} ± {fit['se']:.3f}".replace('-', '−')
                 if fit and fit['gain'] is not None else 'unavailable')
        assert f'{k} {value}' in hint.lower(), (name, hint)
    assert ('in each half' in hint) == all(
        fit and fit['resolved'] for group in bands.values() for fit in group.values())
    for i, g in enumerate(lines[:2]):
        rate = g['theta'] / du
        for section, values in [('bands', [g['dim'], g['k'] / (3*dt), g['theta'] / dt]),
                                ('thermal', [g['theta'], rate, math.exp(-rate), 1/math.tanh(rate/2)])]:
            row = page.locator(f'#{section} tbody tr').nth(i).locator('td').all_text_contents()
            assert len(row) >= len(values)
            for value, expected in zip(row, values):
                assert math.isclose(float(value.rstrip('×')), expected, rel_tol=.0006), (name, row, values)
    if name not in tracks:
        assert 'pending' in page.inner_text('#tracks')
        return
    panel = tracks[name]
    assert {r['active_sha256'] for r in record['receipts']} == {panel['active_sha256']}
    assert [r['receiver'] for r in record['receipts']] == [0, record['homes'] - 1]
    motion = json.loads((ROOT / 'motion' / f'{name}.json').read_text())
    assert motion['active_sha256'] == panel['active_sha256']
    assert motion['loom_active_sha256'] == control['receipts'][0]['active_sha256']
    assert page.locator('#motion canvas').is_visible()
    step = int(page.input_value('#motion input'))
    for i, history in enumerate(motion['local']):
        assert len(history) == record['writes']
        frame = history[step-1]
        local = page.locator('#motion .mo-local').nth(i)
        assert '→'.join(map(str, frame[:4])) in local.inner_text()
        sign = {0: '∅', 1: '+', -1: '−'}[frame[5 if law == 'loom' else 4]]
        assert local.locator('.mo-hand').inner_text().endswith(sign)
    for path, track in zip(motion['paths'], panel['tracks'], strict=True):
        assert len(path) == track['moves'] and path[0][0] == track['first']
        assert path[-1] == [track['last'], track['end']]
    rows = page.locator('#tracks .wide tbody tr')
    assert rows.count() == len(panel['tracks'])
    for i, track in enumerate(panel['tracks']):
        # Profile likelihood for the unit source, computed directly from squared errors.
        def passes(window):
            fit = track[window]
            return fit and all((q-alt)**2 - (q-track['sign'])**2 >= 2*fit['se']**2*math.log(20)
                               for q in fit['charge'] for alt in (0, -track['sign']))
        expected = ('Unresolved' if not passes('whole') else 'Both halves' if passes('early')
                    and passes('late') else 'Full interval only')
        row = rows.nth(i).locator('th,td').all_text_contents()
        assert row[4] == expected
        if track['whole']:
            for j, charge in enumerate(track['whole']['charge']):
                q, se = map(float, row[2+j].replace('−', '-').split(' ± '))
                assert abs(charge-q) <= .005 and abs(track['whole']['se']-se) <= .005


def check(url, sample):
    errors = []
    tracks = json.loads((ROOT / 'tracks.json').read_text())['spheres']
    paired = json.loads((ROOT / 'hands.json').read_text())['spheres']
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('response', lambda r: errors.append((r.url, r.status)) if r.status >= 400 else None)
        page.goto(f'{url}/#{REFERENCE}')
        page.wait_for_selector('#overlay svg', state='attached')
        page.click('#groups summary')
        assert page.input_value('#pick') == REFERENCE
        assert page.locator('#table tbody tr td:first-child').all_inner_texts() == ['348', '539', '597']
        assert page.locator('#table tbody tr td:last-child').all_inner_texts() == ['no'] * 3
        assert '417 of 643' in page.inner_text('#counts')
        assert 'positive charge' in page.inner_text('#consensus')
        page.click('#sourceInfo')
        assert page.inner_text('#explain') == page.locator('#sourceInfo').get_attribute('data-info')
        assert 'electric term cancels' in page.inner_text('#explain')
        page.keyboard.press('Escape')
        assert page.request.get(f'{url}/SOURCE.md').ok
        page.click('.finding .info')
        assert page.locator('#explain').is_visible()
        page.keyboard.press('Escape')
        assert not page.locator('#explain').is_visible()
        slider = page.locator('#motion input')
        page.click('.mo-trace button:last-child')
        assert slider.input_value() == '162'
        page.click('.mo-next')
        assert slider.input_value() == '163'
        page.click('.mo-back')
        page.click('.mo-play')
        page.wait_for_function("document.querySelector('#motion input').valueAsNumber > 162")
        page.click('.mo-play')
        write = slider.input_value()
        for mode in ('xy', 'polar'):
            page.click(f'.mo-mode [data-view={mode}]')
            assert slider.input_value() == write
            a = page.inner_text('.mo-values')
            page.select_option('.mo-origin', '1')
            assert page.inner_text('.mo-values') != a and slider.input_value() == write
            page.select_option('.mo-origin', '0')
        slider.press('End')
        assert 'Cancelled' in page.inner_text('.mo-where')
        page.click('.mo-mode [data-view=overhead]')
        page.click('#transfers summary')
        page.click('#pooled')
        page.hover('#transfers .info')
        assert 'Select contacts' in page.inner_text('#explain')
        page.keyboard.press('Escape')
        page.click('#time summary')
        page.locator('#endWrite').press('Home')
        assert page.inner_text('#clock') == '0 comparisons · u = 0.000 · t = 0.000'
        page.locator('#endWrite').press('ArrowRight')
        assert page.inner_text('#clock') == '3 comparisons · u = 0.477 · t = 0.026'
        page.select_option('#scope', 'all')
        page.click('#all')
        assert page.locator('#table tbody tr').count() == 643
        page.click('#less')
        page.click('#table [data-k=omega]')
        assert page.locator('#table tbody tr td:first-child').first.inner_text() == '642'
        page.click('[data-y=sn]')
        assert 'signal / noise' in page.locator('#spec').inner_text()
        for path, link in [('3d.html', 'depth'), ('', 'surface')]:
            page.click(f'a[data-page={link}]')
            page.wait_for_selector('.empty' if path else '#reading')
            assert page.url == f'{url}/{path}#{REFERENCE}'
            assert page.locator('[data-page][aria-current=page]').get_attribute('data-page') == link
            if path:
                assert page.inner_text('h2') == 'No data yet'
                page.click('button.info')
                assert 'zero sideways speed' in page.inner_text('#explain')
                page.keyboard.press('Escape')
                assert not page.locator('table, select, .chart').count()
            else:
                page.click('#time summary')
                page.locator('details.methods').last.locator('summary').click()
            for width in (320, 375, 390, 560, 768, 910, 1280):
                page.set_viewport_size({'width': width, 'height': 900})
                assert page.evaluate('document.body.scrollWidth <= innerWidth'), (path, width)
                for div in page.locator('#reading .scroll:visible').all():
                    assert div.evaluate('d => d.scrollWidth <= d.clientWidth+1'), (path, width, div.inner_text())
        page.select_option('#pick', 'L4-3805')
        page.wait_for_selector('.mo-returns select')
        page.select_option('.mo-returns select', '1')
        page.click('.mo-mode [data-view=xy]')
        page.select_option('.mo-bar select', '60')
        for width in (320, 1280):
            page.set_viewport_size({'width':width, 'height':900})
            page.click('.mo-play')
            page.wait_for_function("document.querySelector('#motion input').value === '1213' && document.querySelector('.mo-play').innerText === 'Play'")
            assert '16 + 4 + 9 ticks at A' in page.inner_text('.mo-where')
            assert 'x 0.000 · y 0.000' in page.inner_text('.mo-values')
            assert page.evaluate('document.body.scrollWidth <= innerWidth')
        assert page.request.get(f'{url}/RETURNS.md').ok
        names = page.locator('#pick option').evaluate_all('xs => xs.map(x => x.value)')
        assert len(names) == len(set(names)) and set(names) == set(tracks) == set(paired)
        if 'L6-41007' in tracks:
            page.select_option('#pick', 'L6-41007')
            page.wait_for_selector('#reading')
            page.locator('#reach > summary').click()
            assert page.locator('#matchedLaunch').is_visible()
            assert page.request.get(f'{url}/LOCATION.md').ok
            assert page.request.get(f'{url}/audit.json').ok
            assert page.request.get(f'{url}/checks/positive6.json').ok
            page.locator('#sensitivity button').click()
            assert 'A family needs three' in page.inner_text('#explain')
            page.keyboard.press('Escape')
            for w in (320, 390, 768, 1280):
                page.set_viewport_size({'width':w, 'height':900})
                page.locator('#matchedLaunch button').click()
                assert page.inner_text('#explain') == page.locator('#matchedLaunch button').get_attribute('data-info')
                assert page.evaluate('document.body.scrollWidth <= innerWidth')
                page.keyboard.press('Escape')
            page.locator('#reach > summary').click()
            page.locator('#motion input').press('Home')
            page.locator('.mo-play').click()
            page.wait_for_function("document.querySelector('#motion input').valueAsNumber > 1")
            page.locator('.mo-play').click()
        if sample:
            names = [REFERENCE, 'L0-1801', 'L2-3803', 'L2-41003', 'L4-41005', 'L6-41007']
        for name in names:
            check_sphere(page, name, tracks, 'spindle', paired)
            if name == 'L4-41005':
                assert 'negative charge in both halves' in page.inner_text('#consensus')
        page.select_option('#pick', REFERENCE)
        page.wait_for_selector('#reading')
        page.click('#compare summary')
        page.click('#chargeComparison a[href="#L4-41005"]')
        page.wait_for_function("""document.querySelector('#pick').value === 'L4-41005' &&
                                  !document.querySelector('#reading').hidden""", timeout=5000)
        assert page.input_value('#pick') == 'L4-41005'
        assert 'negative charge in both halves' in page.inner_text('#consensus')
        page.click('[data-law=loom]')
        page.wait_for_selector('#reading')
        assert page.url == f'{url}/?law=loom#L4-41005'
        page.click('[data-page=depth]')
        page.wait_for_selector('.empty')
        assert page.url == f'{url}/3d.html?law=loom#L4-41005'
        assert page.locator('a[href="WAVE.md"]').is_visible()
        assert page.request.get(f'{url}/WAVE.md').ok
        page.get_by_role('button', name='Test of a 3D wave model').click()
        assert 'No constant clock step' in page.inner_text('#explain')
        page.keyboard.press('Escape')
        assert page.locator('[data-law=loom]').get_attribute('aria-current') == 'page'
        assert not page.locator('table, select, .chart').count()
        page.click('[data-page=surface]')
        page.wait_for_selector('#reading')
        assert page.url == f'{url}/?law=loom#L4-41005'
        page.click('#time summary')
        for name in names:
            check_sphere(page, name, tracks, 'loom', paired)
        page.click('[data-law=spindle]')
        page.wait_for_selector('#reading')
        assert page.url == f'{url}/#{names[-1]}'
        assert not errors, errors
        print(f'Both pages, both laws and {len(names)} spheres passed. Checked navigation, widths, clocks, bands, sources, filters and charges.')
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:8000')
    parser.add_argument('--sample', action='store_true', help='Check six representative spheres')
    args = parser.parse_args()
    check(args.url.rstrip('/'), args.sample)
