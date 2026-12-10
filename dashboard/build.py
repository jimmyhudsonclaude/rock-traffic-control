#!/usr/bin/env python3
"""Build the Office TVs tab for the Rock Admin Dashboard from the settings page.

Run after changing settings.html, settings.js, common.js or themes.js:
    python3 dashboard/build.py
Then publish the files in dashboard/out/ to the dashboard (Claude does this: they go in as
files/rtc-*.js and files/rtc-app.css). Thumbnails: dashboard/thumbs.json maps each picture to its dashboard asset.
"""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'dashboard' / 'out'
OUT.mkdir(exist_ok=True)
html = (ROOT / 'settings.html').read_text()

# ---- markup: top bar + fatal + main, with every id prefixed ----
body = html[html.index('<div class="top">'):html.index('<script src="config.js')]
body = body.replace('<main id="main">', '<div class="rtc-main" id="main">').replace('</main>', '</div>')
body = body.replace('<div id="save-status"></div>', '<span id="pulse" class="hint"></span><div id="save-status"></div>')
body = re.sub(r'\b(id|for|aria-labelledby|aria-controls)="([^"]+)"', lambda m: f'{m.group(1)}="rtc-{m.group(2)}"', body)
body = body.replace('<h1><i class="ti ti-plane"></i>Traffic Control settings</h1>', '<h1><i class="ti ti-plane"></i>Office TVs</h1>')
body = body.replace('pick Calendar in the preview above', 'pick Calendar in the pictures above')
body = re.sub(r'\n\s*\n', '\n', body)

# ---- styles: scoped to #rtc-app, colors from the dashboard's own theme ----
css = html[html.index('<style>') + 7:html.index('</style>')]
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)

def scope_sel(sel):
    out = []
    for s in sel.split(','):
        s = s.strip()
        if not s or s.startswith(':root') or s.startswith('html'):
            continue
        if s == 'body': out.append('#rtc-app'); continue
        if s == 'main': out.append('#rtc-app .rtc-main'); continue
        s = re.sub(r'^main\b', '.rtc-main', s)
        s = re.sub(r'#([\w-]+)', r'#rtc-\1', s)
        out.append('#rtc-app ' + s)
    return ', '.join(out)

def scope(block):
    res, i = [], 0
    while i < len(block):
        j = block.find('{', i)
        if j < 0: break
        head = block[i:j].strip()
        if head.startswith('@media'):
            depth, k = 1, j + 1
            while depth:
                depth += {'{': 1, '}': -1}.get(block[k], 0); k += 1
            inner = scope(block[j + 1:k - 1])
            if inner.strip() and 'prefers-color-scheme' not in head:
                res.append(f'{head} {{\n{inner}\n}}')
            i = k; continue
        k = block.index('}', j)
        sel = scope_sel(head)
        if sel: res.append(f'{sel} {{{block[j + 1:k]}}}')
        i = k + 1
    return '\n'.join(res)

app_css = ('#rtc-app { --bg: var(--t-bg); --card: var(--t-card); --text: var(--t-ink); --muted: var(--t-muted); --line: var(--t-line);'
           ' --accent: var(--t-blue); --accent-soft: var(--t-tint); --danger: var(--t-down); --ok: var(--t-up); font: inherit; max-width: 1180px; }\n'
           + scope(css) + '\n'
           '#rtc-app .top { position: sticky; top: 0; border-radius: 10px; }\n'
           '#rtc-app .top-in, #rtc-app .rtc-main { max-width: none; }\n'
           '#rtc-app .top h1 { font: 800 22px var(--display, inherit); }\n'
           '#rtc-app #rtc-pulse { font-size: 12.5px; margin: 0; }\n'
           '#rtc-app #rtc-pulse.warn { color: var(--danger); font-weight: 600; }\n'
           '#rtc-app .pv img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }\n'
           '#rtc-app button.primary { color: var(--t-on, #fff); }\n'
           '#rtc-app #rtc-fatal { text-align: left; margin: 30px 0; }\n'
           '#rtc-app { font-family: var(--body, inherit); }\n')
(OUT / 'rtc-app.css').write_text(app_css)

thumbs = json.loads((ROOT / 'dashboard' / 'thumbs.json').read_text())
host = (ROOT / 'dashboard' / 'host.js').read_text()
host = host.replace('__THUMBS__', json.dumps(thumbs)).replace('__MARKUP__', json.dumps(body))
(OUT / 'rtc-host.js').write_text(host)
# common.js: only the parts the settings page uses (colors, defaults, dates, escaping). The TV drawing code stays out.
common = (ROOT / 'common.js').read_text()
core = common[common.index('  const COLORS'):common.index('  function key()')]
slim = ('// Built from common.js by dashboard/build.py: the parts the settings page needs.\n'
        'const RTC = (() => {\n  const MOCK = false;\n' + core +
        "  const pad = (n) => String(n).padStart(2, '0');\n"
        "  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;\n"
        '  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };\n'
        + common[common.index('  const esc = '):common.index('  return { MOCK')] +
        "  return { MOCK, COLORS, DEFAULTS, clone, withDefaults, key: () => '', ymd, addDays, esc };\n})();\n")
(OUT / 'rtc-common.js').write_text(slim)
for name in ['themes.js', 'settings.js']:
    (OUT / ('rtc-' + name)).write_text((ROOT / name).read_text())
print('built', sorted(p.name for p in OUT.iterdir()))
