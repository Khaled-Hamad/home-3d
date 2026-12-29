#!/usr/bin/env python3
"""Build the single-file owner brief app from src/.

usage: python3 intake/build.py [out.html] [--config intake/config.json]

Without arguments it rewrites intake/index.html with the default settings (no recipient, no build service).
See docs/publishing.md for the settings."""
import json, sys, pathlib
here = pathlib.Path(__file__).resolve().parent
src = here / 'src'
args = [a for a in sys.argv[1:] if not a.startswith('--')]
out = pathlib.Path(args[0]) if args else here / 'index.html'
config = {"sendTo": {"name": "", "email": "", "note": ""}, "buildService": {"enabled": False, "endpoint": "", "token": "", "label": "Send to the 3D build service"}}
if '--config' in sys.argv:
    config.update(json.loads(pathlib.Path(sys.argv[sys.argv.index('--config') + 1]).read_text(encoding='utf-8')))
css = (src / 'base.css').read_text(encoding='utf-8') + (src / 'app.css').read_text(encoding='utf-8')
js = ''.join((src / n).read_text(encoding='utf-8') for n in ['core.js', 'data.js', 'steps.js', 'detect.js', 'ui.js', 'pages.js', 'editor.js', 'output.js', 'main.js'])
body = (src / 'body.html').read_text(encoding='utf-8')
cfg = json.dumps(config, indent=2).replace('</', '<\\/')
html = f'''<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="description" content="Describe your home step by step for its interactive 3D model: plans, layout, rooms and systems.">
<title>Home 3D model \u00b7 owner brief</title>
<style>
{css}</style>
</head>
<body>
{body}<script type="application/json" id="app-config">
{cfg}
</script>
<noscript><p>This app needs JavaScript. Open it in a current version of Edge, Chrome, Safari or Firefox.</p></noscript>
<script>
(() => {{
  'use strict';
{js}}})();
</script>
</body>
</html>
'''
out.write_text(html, encoding='utf-8')
print(out, len(html.encode('utf-8')), 'bytes')
