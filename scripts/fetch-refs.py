"""Fetch licensed reference images from Wikimedia Commons into reference/<topic>/ and log them in reference/SOURCES.md.
Usage: python -I scripts/fetch-refs.py   (reference only; nothing here is shown on the site unless licence column allows)"""
import json, os, re, sys, time, urllib.parse, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "reference")
UA = {"User-Agent": "reference-fetch/1.0 (design reference collection)"}
API = "https://commons.wikimedia.org/w/api.php"
OK = re.compile(r"^(CC0|CC BY|CC BY-SA|Public domain|PD|CC-BY)", re.I)
TOPICS = {
  "car": ["Mahindra XUV700 side view", "Hyundai Creta front", "Toyota Innova Crysta", "Tata Nexon rear", "Maruti Suzuki Ertiga"],
  "bus": ["Tata Starbus", "Ashok Leyland bus India", "Volvo 9400 bus India", "Tata Marcopolo bus", "Eicher bus India"],
  "motorbike": ["Royal Enfield Classic 350", "Hero Splendor", "Bajaj Pulsar", "Honda Activa", "TVS Apache"],
  "bicycle": ["Hero Cycles bicycle", "city bicycle side view", "roadster bicycle", "Hybrid bicycle side"],
  "helicopter": ["Bell 407 helicopter", "Airbus H125 helicopter", "AgustaWestland AW109", "Robinson R66 helicopter"],
  "plane": ["Airbus A320 side view", "Boeing 737-800 in flight", "Airbus A321neo", "airliner in flight from below"],
  "walker": ["man walking side view", "pedestrian walking street India", "person walking back view"],
  "backdrop-street": ["Mumbai street", "Delhi street", "Bangalore road", "Pune street", "Jaipur street", "Hyderabad road"],
  "backdrop-skyline": ["Mumbai skyline", "Gurgaon skyline", "Bangalore skyline", "Hyderabad skyline night", "Delhi skyline"],
  "backdrop-sky": ["cumulus clouds blue sky", "clouds above view from airplane", "sunset clouds sky", "night sky city lights aerial", "aerial view clouds"],
}
PER = 4
def get(params):
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json", "formatversion": 2})
    for i in range(4):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30))
        except Exception as e:
            time.sleep(2 + i * 3)
    return {}
def strip(s): return re.sub(r"<[^>]+>", "", s or "").strip()
rows = []
for topic, queries in TOPICS.items():
    d = os.path.join(ROOT, topic); os.makedirs(d, exist_ok=True)
    got = set(os.listdir(d)); n = len(got)
    for q in queries:
        if n >= PER * 2: break
        r = get({"action": "query", "generator": "search", "gsrnamespace": 6, "gsrsearch": q + " filetype:bitmap", "gsrlimit": 6,
                 "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime", "iiurlwidth": 1600})
        for p in r.get("query", {}).get("pages", []):
            ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata", {})
            lic = md.get("LicenseShortName", {}).get("value", "")
            if not OK.match(lic) or ii.get("mime") not in ("image/jpeg", "image/png") or ii.get("width", 0) < 1200: continue
            if md.get("NonFree", {}).get("value") == "true": continue
            ext = ".jpg" if ii["mime"] == "image/jpeg" else ".png"
            fn = re.sub(r"[^A-Za-z0-9._-]+", "_", p["title"].replace("File:", ""))[:60]
            fn = os.path.splitext(fn)[0] + ext
            if fn in got: continue
            try:
                b = urllib.request.urlopen(urllib.request.Request(ii.get("thumburl") or ii["url"], headers=UA), timeout=60).read()
            except Exception: time.sleep(3); continue
            open(os.path.join(d, fn), "wb").write(b); got.add(fn); n += 1
            rows.append((f"{topic}/{fn}", ii.get("descriptionurl", ""), strip(md.get("Artist", {}).get("value")), lic))
            print(topic, fn, lic, flush=True); time.sleep(1.5)
            if n >= PER * 2: break
        time.sleep(1.5)
path = os.path.join(ROOT, "SOURCES.md")
new = not os.path.exists(path)
with open(path, "a", encoding="utf-8") as f:
    if new: f.write("# Reference image sources\n\nReference only unless the licence allows use on the site (CC0 / CC-BY need credit on the page). Wikimedia Commons.\n\n| File | Source | Author | Licence |\n|---|---|---|---|\n")
    for r in rows: f.write("| " + " | ".join(x.replace("|", "/") for x in r) + " |\n")
