#!/usr/bin/env python3
"""Syntax-check the model and confirm it is self-contained.

usage: python3 scripts/syntax_check.py model.html

Pulls the big <script> out and runs `node --check` on it, then looks for references to anything off the page
(scripts, stylesheets, images, fonts or frames loaded over http, https or //). Prints SYNTAX OK and OFFLINE OK when
both pass; exits 1 otherwise."""
import re, subprocess, sys, tempfile
if len(sys.argv) != 2:
    print(__doc__); sys.exit(2)
s = open(sys.argv[1], encoding='utf-8').read()
big = max(re.findall(r'<script[^>]*>(.*?)</script>', s, re.S), key=len)
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
    f.write(big)
r = subprocess.run(['node', '--check', f.name], capture_output=True, text=True)
ok = r.returncode == 0
print('SYNTAX OK' if ok else r.stderr[-3000:])
ext = re.findall(r'<(?:script|link|img|iframe|source|video|audio)\b[^>]*\b(?:src|href)\s*=\s*["\']((?:https?:)?//[^"\']+)', s, re.I)
ext += re.findall(r'@import\s+(?:url\()?["\']?((?:https?:)?//[^"\')\s]+)', s, re.I)
ext += re.findall(r'url\(\s*["\']?((?:https?:)?//[^"\')\s]+)', s, re.I)
if ext:
    ok = False
    print('NOT OFFLINE: %d external reference(s), e.g. %s' % (len(ext), ', '.join(sorted(set(ext))[:5])))
else:
    print('OFFLINE OK: no external references')
sys.exit(0 if ok else 1)
