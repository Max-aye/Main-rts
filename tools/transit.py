"""Link OSM urban bus relations to directed road indices in city.bin.

Run after extract.py and build_city. Stops are projected onto the nearest
member of their own route. Only contiguous, drivable paths are retained.
The data describes routes, not schedules or real-time vehicles.
"""
from pathlib import Path
import gzip
import json
import math
import re
import sys
import osmium as osm
import shapely as S
from geo import to_world, flat


def select(pbf):
    data = json.loads(gzip.decompress(Path('public/data/city.bin').read_bytes()))
    lines = data['lines']
    index = {tuple(o[2]): i+1 for i, o in enumerate(lines) if 3 <= o[0] <= 6 and o[1] >= 4.8}
    ways, stops = {}, {}
    with open('raw/local.ndjson', encoding='utf8') as stream:
        for record in stream:
            typ, oid, tags, coords = json.loads(record)
            if typ == 'w' and 'highway' in tags:
                if tags.get('oneway') == '-1':
                    coords.reverse()
                path = tuple(flat([to_world(*q) for q in coords]))
                if path in index:
                    ways[oid] = index[path]
            if typ == 'n' and (tags.get('highway') == 'bus_stop' or
                               tags.get('public_transport') in ['platform', 'stop_position']):
                stops[oid] = S.Point(to_world(*coords))
    shape = {}
    def line(edge):
        if edge not in shape:
            p = lines[abs(edge)-1][2]
            coords = list(zip([x*.1 for x in p[::2]], [z*.1 for z in p[1::2]]))
            shape[edge] = S.LineString(coords if edge > 0 else coords[::-1])
        return shape[edge]

    def match(edges, platforms):
        # Direction chosen globally. A one-way is never reversed.
        previous = {}
        for edge in edges:
            states = {}
            for q in [edge] if lines[edge-1][5] else [edge, -edge]:
                start = line(q).coords[0]
                if not previous:
                    dist = math.dist(start, platforms[0].coords[0]) if platforms else 0
                    states[q] = (min(50, dist), [q])
                    continue
                choices = []
                for p, (score, seq) in previous.items():
                    gap = math.dist(line(p).coords[-1], start)
                    choices.append((score + min(500, gap) + (1000 if gap > .1 else 0), seq+[q]))
                states[q] = min(choices)
            previous = states
        order = min(previous.values())[1]
        chains = []
        for edge in order:
            if not chains or line(chains[-1][-1]).coords[-1] != line(edge).coords[0]:
                chains.append([])
            chains[-1].append(edge)
        # Never route across a missing or currently disconnected segment.
        return [s for s in chains if len(s) >= 3 and sum(line(e).length for e in s) >= 480]

    results = []
    stream = osm.FileProcessor(pbf, osm.osm.RELATION).with_filter(osm.filter.KeyFilter('route'))
    for relation in stream:
        tag = relation.tags
        ref = tag.get('ref', '')
        if tag.get('route') != 'bus' or not re.fullmatch(r'\d{1,2}[а-я]?', ref):
            continue
        if not tag.get('to') or not tag.get('from'):
            continue
        edges = [ways[m.ref] for m in relation.members if m.type == 'w' and m.ref in ways]
        platforms = [stops[m.ref] for m in relation.members if m.type == 'n' and m.ref in stops]
        if len(edges) < 3 or len(platforms) < 2:
            continue
        chains = match(edges, platforms)
        if not chains:
            continue
        variants = [[seq, []] for seq in chains]
        segments = [(j, k, line(e)) for j, seq in enumerate(chains) for k, e in enumerate(seq)]
        tree = S.STRtree([p[2] for p in segments])
        for p in platforms:
            j, k, road = segments[tree.nearest(p)]
            if road.distance(p) > 24:
                continue
            t = round(road.project(p), 1)
            station = [k, t]
            if station not in variants[j][1]:
                variants[j][1].append(station)
        for _, locations in variants:
            locations.sort()
        results.append([relation.id, ref, tag['from'], tag['to'], variants])
    results.sort(key=lambda r: (int(re.match(r'\d+', r[1])[0]), r[1], r[0]))
    encoded = json.dumps(results, ensure_ascii=False, separators=(',', ':'))
    Path('src/transit-data.json').write_text(encoded+'\n', encoding='utf-8')
    print(data['date'], 'directions', len(results), 'routes', len(set(r[1] for r in results)),
          'chains', sum(len(r[-1]) for r in results), 'stop projections',
          sum(len(t) for r in results for _, t in r[-1]), 'bytes', len(encoded.encode()))


if __name__ == '__main__':
    select(sys.argv[1] if len(sys.argv)>1 else 'raw/far.osm.pbf')
