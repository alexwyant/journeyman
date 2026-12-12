#!/usr/bin/env python3
"""Readiness check. A page is not 'ready' until this passes. Run: python3 tools/check.py
Checks every public page for: working internal links, the shared menu and footer, a title and description,
no retired names or prices, a word budget, a source link next to every headline statistic, and no internal notes."""
import re, sys, html, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = sorted(p.name for p in ROOT.glob('*.html'))
BUDGET = {'business.html': 1250, 'investors.html': 1150, 'plan.html': 800, 'architecture.html': 1100}   # words of visible text; default 480
RETIRED = ['Chalkline', 'Plumbline', 'Site Brain', 'Look to Bid', 'Panel Scan', 'Wall Record', 'on the hat', 'hat plan',
           'Tester Link', 'Room Harness', '8.37M', '81%', '63,190', '262,000', '$30.8', 'for you and your brother', 'your brother']
PRICES = {'Clip': '$49', 'phone': '$29', 'Site Core': '$149'}
fails = []
def text_of(s):
    b = s[s.index('<body'):]
    b = re.sub(r'<script.*?</script>|<style.*?</style>|<svg.*?</svg>', ' ', b, flags=re.S)
    return html.unescape(re.sub(r'<[^>]+>', ' ', b))
for name in PAGES:
    s = (ROOT / name).read_text()
    t = text_of(s)
    bad = lambda msg: fails.append(f'{name}: {msg}')
    if not re.search(r'<title>[^<]{8,}</title>', s): bad('missing a real <title>')
    if 'id="links"' not in s and 'class="jnav"' not in s: bad('missing the shared menu')
    if 'id="foot"' not in s: bad('missing the shared footer')
    if 'nav.js' not in s: bad('nav.js not loaded')
    if 'name="viewport"' not in s: bad('no viewport tag (phones)')
    for href in re.findall(r'href="([^"#:]+\.html)(?:#[^"]*)?"', s):
        if not (ROOT / href).exists(): bad(f'broken link to {href}')
    for w in RETIRED:
        if w.lower() in t.lower(): bad(f'retired wording: "{w}"')
    n = len(t.split()); cap = BUDGET.get(name, 480)
    if n > cap: bad(f'{n} words, budget is {cap}')
    if re.search(r'\s[—–]\s', t): bad('dash used as punctuation')
    if re.search(r'lorem|TODO|TBD|placeholder', t, re.I): bad('placeholder text')
    # headline statistics need a source link or the word estimate/assum/planned nearby
    for m in re.finditer(r'<div class="[^"]*\b(?:num|stat)\b[^"]*">(.*?)</div>', s, flags=re.S):
        block = m.group(1)
        if 'href="http' not in block and not re.search(r'estimate|assum|planned|per (worker|job|site|user)', block, re.I) and not re.search(r'id="', block):
            bad('statistic without a source: ' + re.sub(r'<[^>]+>', ' ', block)[:60].strip())
    if re.search(r'\$99\b', t) and name not in ('product.html', 'plan.html'): bad('old $99 price')
print(f'{len(PAGES)} pages checked')
if fails:
    print('\n'.join('FAIL  ' + f for f in fails)); sys.exit(1)
print('All checks passed')
