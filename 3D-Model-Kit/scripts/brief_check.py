#!/usr/bin/env python3
"""Check an owner brief package before building a model.

usage: python3 scripts/brief_check.py projects/<slug>

Reads projects/<slug>/brief.json (made with intake/index.html, format apartment-brief/2 or the older /1), checks that
it is complete and that every attached file is present, and prints a summary for the build: floors, their plans,
scale and layout, the rooms, checks and blockers. Exit code 1 when something blocks the build (then ask the owner),
0 otherwise. See references/brief-format.md."""
import json, os, sys


def exists(d, rel):
    return bool(rel) and os.path.isfile(os.path.join(d, rel))


def check_v2(d, b, blockers, checks):
    proj, floors, rooms = b.get('project') or {}, b.get('floors') or [], b.get('rooms') or []
    if not str(proj.get('name') or '').strip():
        blockers.append('the project has no name')
    if not floors:
        blockers.append('the brief has no floors')
    if not any((f.get('plan') or {}).get('files') for f in floors):
        blockers.append('no plan file is attached to any floor')
    for f in floors:
        plan = f.get('plan') or {}
        for x in plan.get('files') or []:
            if not exists(d, x.get('path')):
                blockers.append('missing file: ' + str(x.get('path')))
        for rel in (plan.get('annotated'), (f.get('layout') or {}).get('file')):
            if rel and not exists(d, rel):
                checks.append('%s: %s is listed but missing' % (f.get('name'), rel))
        f_rooms = [r for r in rooms if r.get('floorId') == f.get('id')]
        if not f_rooms and f.get('kind') != 'roof' and plan.get('files'):
            blockers.append('%s has a plan but no rooms' % f.get('name'))
        if not plan.get('files'):
            checks.append('%s has no plan: build the floors that have one and list this floor as an open question' % f.get('name'))
        if not plan.get('scale'):
            if plan.get('estimatedPxPerM'):
                checks.append('%s: the scale was estimated from the wall thickness (%s px per metre); confirm it with a printed dimension or a door width' % (f.get('name'), plan.get('estimatedPxPerM')))
            elif not str(plan.get('knownDimension') or '').strip() and plan.get('files'):
                checks.append('%s: no scale line and no known length: scale from the dimensions printed on the plan or from a door width, and state it' % f.get('name'))
        if plan.get('north') in (None, 'unknown'):
            checks.append('%s: north is not known: assume it is up and state it' % f.get('name'))
        if plan.get('files') and not f.get('layout'):
            checks.append('%s: no layout was read in the app: measure the layout from the plan' % f.get('name'))
        unplaced = [str(r.get('name')) for r in f_rooms if not r.get('onPlan') and r.get('type') not in ('balcony', 'terrace', 'roof', 'garden', 'pool')]
        if f.get('layout') and unplaced:
            checks.append('%s: rooms not placed on the plan: %s' % (f.get('name'), ', '.join(unplaced)))
    for f in b.get('inspiration') or []:
        if not exists(d, f.get('path')):
            checks.append('missing photo: ' + str(f.get('path')))
    for r in rooms:
        for ph in r.get('photos') or []:
            if not exists(d, ph):
                checks.append('missing room photo: ' + str(ph))
    ids = [r.get('id') for r in rooms]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    if dup:
        blockers.append('duplicate room ids: ' + ', '.join(dup))
    if not rooms:
        blockers.append('no rooms are listed')
    if any(not str(r.get('name') or '').strip() for r in rooms):
        blockers.append('a room has no name')
    print('Brief: %s (projects/%s) | %s | status %s | %d floor(s) | %d rooms | %d whole-home defaults kept' % (
        proj.get('name'), proj.get('slug'), proj.get('typeLabel'), b.get('status'), len(floors), len(rooms), len(b.get('assumptions') or [])))
    print('Model file: build/%s%s' % (proj.get('fileName'), ' (one per floor)' if len(floors) > 1 and proj.get('modelPerFloor') != 'stack' else ''))
    for f in floors:
        plan, lay = f.get('plan') or {}, f.get('layout') or {}
        sc = plan.get('scale')
        scale = ('line %.2f m = %s px/m' % (sc.get('lengthM'), sc.get('pxPerM'))) if sc else ('estimated %s px/m' % plan.get('estimatedPxPerM') if plan.get('estimatedPxPerM') else 'none')
        size = ('%s x %s m, %s walls, %s doors, %s windows, %s areas' % (lay['sizeM'][0], lay['sizeM'][1], lay.get('walls'), lay.get('doors'), lay.get('windows'), lay.get('roomAreas'))) if lay.get('sizeM') else ('layout in pixels only' if lay else 'no layout')
        print('Floor %s (%s): plan %s | scale %s | north %s | %s' % (f.get('name'), f.get('kindLabel'), plan.get('primary') or 'none', scale, plan.get('north'), size))
        for r in [r for r in rooms if r.get('floorId') == f.get('id')]:
            op = r.get('onPlan') or {}
            where = ('area %s, %s m2' % (op.get('area'), op.get('areaM2'))) if op else 'not on the plan'
            print('  %-22s %-24s %-26s %s' % (str(r.get('slug') or r.get('id'))[:22], str(r.get('name'))[:24], str(r.get('typeLabel'))[:26], where))


def check_v1(d, b, blockers, checks):
    proj, plan, rooms = b.get('project') or {}, b.get('plan') or {}, b.get('rooms') or []
    if not str(proj.get('name') or '').strip():
        blockers.append('the project has no name')
    files = plan.get('files') or []
    if not files:
        blockers.append('no plan file is attached')
    for f in files + (b.get('inspiration') or []):
        if not exists(d, f.get('path')):
            blockers.append('missing file: ' + str(f.get('path')))
    if not rooms:
        blockers.append('no rooms are listed')
    ids = [r.get('id') for r in rooms]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    if dup:
        blockers.append('duplicate room ids: ' + ', '.join(dup))
    if any(not str(r.get('name') or '').strip() for r in rooms):
        blockers.append('a room has no name')
    sc = plan.get('scale')
    if not sc and not str(plan.get('knownDimension') or '').strip():
        checks.append('no scale line and no known length: scale from the dimensions printed on the plan or from a door width, and state it')
    if plan.get('north') in (None, 'unknown'):
        checks.append('north is not known: assume it is up and state it')
    unpinned = [str(r.get('name')) for r in rooms if not r.get('pin')]
    if unpinned:
        checks.append('rooms not pinned on the plan: ' + ', '.join(unpinned))
    print('Brief: %s (projects/%s) | status %s | %d rooms | %d plan file(s) | %d assumptions (format 1)' % (
        proj.get('name'), proj.get('slug'), b.get('status'), len(rooms), len(files), len(b.get('assumptions') or [])))
    print('Model file to write: build/%s' % proj.get('fileName'))
    if sc:
        print('Scale: %s m line on %s = %s px per metre' % (sc.get('lengthM'), sc.get('file'), sc.get('pxPerM')))
    for r in rooms:
        pin = r.get('pin')
        where = 'no pin'
        if pin:
            where = 'pin %s, %s m from the image top-left' % (pin.get('xM'), pin.get('yM')) if pin.get('xM') is not None else 'pin at %s, %s px' % (pin.get('x'), pin.get('y'))
        print('  %-18s %-22s %-26s %s' % (r.get('id'), str(r.get('name'))[:22], str(r.get('typeLabel'))[:26], where))


def main():
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    d = sys.argv[1]
    path = os.path.join(d, 'brief.json')
    if not os.path.isfile(path):
        print('BLOCKER: there is no brief.json in ' + d)
        return 1
    b = json.load(open(path, encoding='utf-8'))
    blockers, checks = [], []
    schema = b.get('schema')
    if schema == 'apartment-brief/2':
        check_v2(d, b, blockers, checks)
    elif schema == 'apartment-brief/1':
        check_v1(d, b, blockers, checks)
    else:
        blockers.append('unknown brief format %r (expected apartment-brief/2 or /1)' % schema)
    if b.get('status') != 'final':
        checks.append('the owner has not confirmed the brief (status: draft)')
    for o in b.get('openPoints') or []:
        checks.append('owner app: ' + (str(o.get('page')) + ': ' if o.get('page') else '') + str(o.get('text')))
    for c in checks:
        print('CHECK: ' + c)
    for x in blockers:
        print('BLOCKER: ' + x)
    print('OK: the brief is ready to build' if not blockers else '%d blocker(s): ask the owner before building' % len(blockers))
    return 1 if blockers else 0


if __name__ == '__main__':
    sys.exit(main())
