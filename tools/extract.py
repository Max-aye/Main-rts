"""Read a Geofabrik Far Eastern Federal District PBF, keep local geodata."""
import osmium as osm, os, sys, json, time, collections
src=sys.argv[1] if len(sys.argv)>1 else 'raw/far.osm.pbf'
# Includes the Amur, Silinka, Dzyomgi, and outer neighborhoods.
west, south, east, north=136.735,50.408,137.295,50.739
def inside(x,y): return west<x<east and south<y<north
want='building building:part place highway shop amenity tourism public_transport addr:housenumber railway leisure sport landuse historic office natural man_made barrier water waterway power aeroway military route public_transport name craft healthcare entrance boundary traffic_sign'.split()
geo=osm.geom.GeoJSONFactory()
counts=collections.Counter()
stream=osm.FileProcessor(src).with_locations('sparse_mem_array').with_areas().with_filter(osm.filter.KeyFilter(*want))
print(stream.header.get('osmosis_replication_timestamp'),flush=True)
start=time.monotonic()
with open('raw/local.ndjson','w') as f:
    def emit(obj, geom):
        code=obj.type_str()
        counts[code]+=1
        print(json.dumps([code,obj.id,dict(obj.tags),geom],separators=(',',':'),ensure_ascii=False),file=f)
    for obj in stream:
        try:
            if obj.is_node():
                x,y=obj.lon,obj.lat
                if inside(x,y): emit(obj,[x,y])
            elif obj.is_way():
                if len(obj.nodes)<2:continue
                p=obj.nodes[0]
                if not inside(p.lon,p.lat) and not (len(obj.nodes)>15 and any(inside(p.lon,p.lat) for p in obj.nodes)): continue
                emit(obj,[[n.lon,n.lat] for n in obj.nodes])
            elif obj.is_area() and not obj.from_way():
                if any(any(inside(p.lon,p.lat) for p in ring) for ring in obj.outer_rings()):
                    emit(obj,json.loads(geo.create_multipolygon(obj))['coordinates'])
        except (osm.InvalidLocationError,RuntimeError): counts['bad']+=1
print(counts,time.monotonic()-start)
