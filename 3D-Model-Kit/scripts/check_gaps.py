#!/usr/bin/env python3
"""Find floor that belongs to no room area, and areas that overlap.
usage: python3 check_gaps.py layout.json
Floor = union of CEILINGS rectangles (every finished ceiling sits over a floor). A room's area = its `parts`
rectangles, or its `rect`. Strips thinner than a wall are ignored. Reports each uncovered patch over 0.02 m2 and each overlap between two rooms."""
import json, sys
import numpy as np
from scipy import ndimage
d = json.load(open(sys.argv[1]))
C = 0.02
xs = np.arange(0, 40, C) + C / 2; zs = np.arange(0, 40, C) + C / 2
X, Z = np.meshgrid(xs, zs)
floor = np.zeros_like(X, bool)
for c in d['CEILINGS']:
    x0, z0, x1, z1 = c[:4]; floor |= (X > x0) & (X < x1) & (Z > z0) & (Z < z1)
owner = {}
cnt = np.zeros_like(X, np.int16)
for r in d['ROOMS']:
    if r['id'] == 'garden': continue
    m = np.zeros_like(X, bool)
    for x0, z0, x1, z1 in r.get('parts') or [r['rect']]:
        m |= (X > x0 + 1e-3) & (X < x1 - 1e-3) & (Z > z0 + 1e-3) & (Z < z1 - 1e-3)
    owner[r['id']] = m; cnt += m
gap = floor & (cnt == 0)
# ignore wall-thick slivers (under 0.16 m across): ceilings run over the tops of walls
gap = ndimage.binary_opening(gap, structure=np.ones((8, 8), bool))
lab, n = ndimage.label(gap)
bad = 0
for k in range(1, n + 1):
    m = lab == k; a = m.sum() * C * C
    if a < 0.02: continue
    bad += 1
    print('NOT IN ANY AREA: %.2f m2 at x %.2f-%.2f, z %.2f-%.2f' % (a, X[m].min() - C/2, X[m].max() + C/2, Z[m].min() - C/2, Z[m].max() + C/2))
ids = list(owner)
for i in range(len(ids)):
    for j in range(i + 1, len(ids)):
        a = (owner[ids[i]] & owner[ids[j]]).sum() * C * C
        if a > 0.02:
            bad += 1; print('OVERLAP: %s and %s share %.2f m2' % (ids[i], ids[j], a))
print('OK: every floor area belongs to exactly one room' if not bad else '%d problem(s)' % bad)
