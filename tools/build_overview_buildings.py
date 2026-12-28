"""Build a compact building-footprint GeoJSON for the zoomed-out city view.

OpenFreeMap only carries individual building footprints from zoom 14, and its
zoom 13 tiles merge buildings into blocks without heights. This file lets the
"All Napoli" overview show real extruded buildings. Source: OpenStreetMap
building footprints. Pass an Overpass JSON export (out geom) as the first
argument. The committed file was built from a wider Overpass extract so the
overview has no hard rectangular edge around the centre.
"""
import json, sys

src = sys.argv[1] if len(sys.argv) > 1 else "/workspace/napoli-map/buildings.json"
out = sys.argv[2] if len(sys.argv) > 2 else "public/buildings-overview.json"
S, N, W, E = 40.79, 40.89, 14.16, 14.33

els = json.load(open(src))["elements"]

def in_area(e):
    b = e.get("bounds")
    return bool(b) and not (b["maxlat"] < S or b["minlat"] > N or b["maxlon"] < W or b["minlon"] > E)

def height_of(tags):
    try:
        if "height" in tags:
            return max(3.0, min(90.0, float(str(tags["height"]).replace("m", "").strip())))
    except ValueError:
        pass
    try:
        if "building:levels" in tags:
            return max(3.0, min(90.0, float(tags["building:levels"]) * 3.2))
    except ValueError:
        pass
    return None

def ring(geom):
    pts = []
    for p in geom:
        q = [round(p["lon"], 5), round(p["lat"], 5)]
        if not pts or pts[-1] != q:
            pts.append(q)
    if len(pts) >= 3 and pts[0] != pts[-1]:
        pts.append(pts[0])
    return pts if len(pts) >= 4 else None

def stitch(members):
    segs = [[(p["lat"], p["lon"]) for p in m["geometry"]] for m in members if m.get("role") == "outer" and m.get("geometry")]
    rings = []
    while segs:
        cur = segs.pop()
        changed = True
        while changed and cur[0] != cur[-1]:
            changed = False
            for j, s in enumerate(segs):
                if s[0] == cur[-1]:
                    cur = cur + s[1:]; segs.pop(j); changed = True; break
                if s[-1] == cur[-1]:
                    cur = cur + s[::-1][1:]; segs.pop(j); changed = True; break
                if s[-1] == cur[0]:
                    cur = s[:-1] + cur; segs.pop(j); changed = True; break
                if s[0] == cur[0]:
                    cur = s[::-1][:-1] + cur; segs.pop(j); changed = True; break
        if cur[0] == cur[-1]:
            rings.append([{"lat": a, "lon": b} for a, b in cur])
    return rings

feats = []
fid = 1

def add(geom, tags):
    global fid
    r = ring(geom)
    if not r:
        return
    h = height_of(tags)
    props = {"h": round(h, 1)} if h else {}
    feats.append({"type": "Feature", "id": fid, "properties": props, "geometry": {"type": "Polygon", "coordinates": [r]}})
    fid += 1

outers_in_rel = set()
for e in els:
    if e["type"] == "relation":
        for m in e.get("members", []):
            if m.get("role") == "outer":
                outers_in_rel.add(m["ref"])
for e in els:
    if not in_area(e):
        continue
    tags = e.get("tags", {})
    if e["type"] == "relation" and (tags.get("type") == "building" or "building" in tags):
        for g in stitch(e.get("members", [])):
            add(g, tags)
for e in els:
    if e["type"] == "way" and e["id"] not in outers_in_rel and in_area(e) and "building" in e.get("tags", {}):
        add(e["geometry"], e["tags"])

json.dump({"type": "FeatureCollection", "features": feats}, open(out, "w"), separators=(",", ":"))
print("features", len(feats), "with height", sum(1 for f in feats if "h" in f["properties"]))
