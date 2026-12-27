#!/usr/bin/env python3
"""Generate structured, honest starter content packs for all 39 Istanbul districts.
This creates metadata/configuration, not fabricated map geometry or 3D meshes.
"""
from pathlib import Path
import json, re, zipfile

ROOT = Path("Generated/Istanbul/Districts")
DISTRICTS = {
"Adalar":["Büyükada","Heybeliada","Burgazada","Kınalıada"],
"Arnavutköy":["Arnavutköy Merkez","Hadımköy","Taşoluk","Bolluca"],
"Ataşehir":["İçerenköy","Küçükbakkalköy","Kayışdağı","Atatürk"],
"Avcılar":["Ambarlı","Cihangir","Denizköşkler","Firuzköy"],
"Bağcılar":["Bağcılar Merkez","Güneşli","Mahmutbey","Kirazlı"],
"Bahçelievler":["Yenibosna","Şirinevler","Soğanlı","Kocasinan"],
"Bakırköy":["Yeşilköy","Yeşilyurt","Florya","Ataköy"],
"Başakşehir":["Başakşehir","Bahçeşehir","Kayabaşı","İkitelli"],
"Bayrampaşa":["Terazidere","Yıldırım","Kartaltepe","Altıntepsi"],
"Beşiktaş":["Ortaköy","Arnavutköy","Bebek","Kuruçeşme","Etiler","Levent"],
"Beykoz":["Anadoluhisarı","Kanlıca","Paşabahçe","Çubuklu","Polonezköy"],
"Beylikdüzü":["Gürpınar","Kavaklı","Yakuplu","Adnan Kahveci"],
"Beyoğlu":["Galata","Karaköy","Cihangir","Çukurcuma","Taksim","Kasımpaşa"],
"Büyükçekmece":["Mimaroba","Kumburgaz","Celaliye","Mimarsinan","Tepecik"],
"Çatalca":["Çatalca Merkez","Çakıl","İzzettin","Karacaköy"],
"Çekmeköy":["Taşdelen","Alemdağ","Ömerli","Mimar Sinan"],
"Esenler":["Davutpaşa","Menderes","Nine Hatun","Tuna"],
"Esenyurt":["Esenyurt Merkez","Saadetdere","Haramidere","Mehterçeşme"],
"Eyüpsultan":["Eyüp","Göktürk","Kemerburgaz","Alibeyköy","Rami"],
"Fatih":["Balat","Fener","Sultanahmet","Eminönü","Samatya","Yedikule","Zeyrek"],
"Gaziosmanpaşa":["Küçükköy","Karadeniz","Sarıgöl","Merkez"],
"Güngören":["Merter","Tozkoparan","Gençosman","Haznedar"],
"Kadıköy":["Moda","Yeldeğirmeni","Caferağa","Osmanağa","Fenerbahçe","Caddebostan"],
"Kağıthane":["Çağlayan","Seyrantepe","Gültepe","Hamidiye"],
"Kartal":["Dragos","Yakacık","Soğanlık","Cevizli"],
"Küçükçekmece":["Halkalı","Atakent","Sefaköy","Cennet"],
"Maltepe":["Küçükyalı","İdealtepe","Altayçeşme","Başıbüyük"],
"Pendik":["Kurtköy","Kaynarca","Güzelyalı","Şeyhli"],
"Sancaktepe":["Samandıra","Sarıgazi","Yenidoğan","Meclis"],
"Sarıyer":["Tarabya","Yeniköy","Emirgan","İstinye","Büyükdere","Rumelihisarı","Kilyos"],
"Silivri":["Silivri Merkez","Selimpaşa","Gümüşyaka","Değirmenköy"],
"Sultanbeyli":["Abdurrahmangazi","Battalgazi","Fatih","Hasanpaşa","Mimar Sinan"],
"Sultangazi":["Cebeci","Habibler","Zübeyde Hanım","50. Yıl"],
"Şile":["Şile Merkez","Ağva","Kumbaba","Kızılcaköy"],
"Şişli":["Nişantaşı","Teşvikiye","Bomonti","Mecidiyeköy","Feriköy"],
"Tuzla":["Aydınlı","İçmeler","Postane","Orhanlı"],
"Ümraniye":["Çakmak","Yamanevler","Dudullu","Atakent","Ihlamurkuyu"],
"Üsküdar":["Kuzguncuk","Beylerbeyi","Çengelköy","Kandilli","Salacak","Altunizade"],
"Zeytinburnu":["Kazlıçeşme","Merkezefendi","Veliefendi","Sümer","Telsiz"]
}
def slug(s):
    tr=str.maketrans("çğıöşüÇĞİÖŞÜ","cgiosuCGIOSU")
    return re.sub(r"[^a-z0-9]+","-",s.translate(tr).lower()).strip("-")
def write_json(folder, name, data):
    (folder/name).write_text(json.dumps(data, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
for district, localities in DISTRICTS.items():
    folder=ROOT/slug(district); folder.mkdir(parents=True, exist_ok=True)
    common={"district":district,"city":"İstanbul","country":"TR","package_id":"IST-"+slug(district).upper(),
            "locality_examples":localities,
            "locality_completeness":"starter index; not an exhaustive official mahalle register"}
    docs={
      "00-manifest.json":{**common,"package_version":1,"engine_target":"Unreal Engine 5.4","package_type":"district-world-cell","asset_status":"metadata-only; geometry not imported","required_assets":["boundary","roads","building-footprints","terrain","materials","collision","lighting","audio","landmarks","interiors"]},
      "01-geography.json":{**common,"source":"OpenStreetMap administrative boundaries (planned)","source_status":"not downloaded","source_crs":"EPSG:4326","world_crs":"local projected metric CRS to be selected and recorded","elevation_source":"licensed DEM or terrain source; pending"},
      "02-localities.json":{**common,"validation_source":"official municipal/administrative register","status":"needs authoritative validation"},
      "03-roads.json":{**common,"osm_filter":{"element":["way"],"tag":"highway"},"attributes":["osm_id","highway","name","surface","lanes","oneway","maxspeed","width"],"status":"query specification only"},
      "04-buildings.json":{**common,"osm_filter":{"element":["way","relation"],"tag":"building"},"attributes":["osm_id","building","building:levels","height","roof:shape","roof:material","building:material","addr:*"],"height_policy":"never invent missing building heights","status":"query specification only"},
      "05-landmarks.json":{**common,"verified_landmarks":[],"instruction":"Add verified POIs with source ID, coordinates, reference imagery, rights and field-survey status.","status":"catalogue not populated"},
      "06-materials.json":{**common,"pbr_material_families":["asphalt","concrete","granite-paving","historic-stone","plaster","brick","roof-tile","glass","water"],"license_policy":"record author, source, license and attribution for each texture","mobile_profile":"baked lighting, reduced shader complexity, texture streaming"},
      "07-collision.json":{**common,"rules":{"building":"simplified collision mesh","road":"walkable/vehicle surface","stairs":"walkable collision","water":"non-walkable boundary"},"status":"rules only; meshes not generated"},
      "08-world-partition.json":{**common,"streaming":"World Partition","proposed_cell_size_m":256,"proposed_load_range_m":1024,"mobile_budget_mb":700,"desktop_budget_mb":4096,"status":"initial tuning proposal; profile on device"},
      "09-attribution.json":{**common,"sources":[{"name":"OpenStreetMap","url":"https://www.openstreetmap.org/copyright","license":"ODbL","credit":"© OpenStreetMap contributors","status":"planned; no data bundled yet"}],"third_party_assets":[],"commercial_license_review":"required"}
    }
    for filename, payload in docs.items(): write_json(folder,filename,payload)
    (folder/"README.md").write_text(
      f"# {district} içerik paketi\n\nBu klasör 10 JSON veri tanımı ve bu açıklamayı içerir. Yerleşimler başlangıç örnekleridir. "
      "Gerçek yol/bina geometrisi, yükseklik verisi, mesh, materyal ve iç mekân henüz içe aktarılmadı. "
      "Kaynak veriler doğrulanıp lisansları kaydedilmeden oyun varlığı olarak işaretlenmez.\n", encoding="utf-8")
# global index + provenance
(ROOT.parent/"README.md").write_text("# İstanbul içerik paketleri\n\n39 ilçe için 10'ar yapılandırılmış JSON dosyası üretildi. Bunlar içerik şemalarıdır; gerçek geometri veya 3D sanat varlığı değildir.\n",encoding="utf-8")
(ROOT.parent/"district-index.json").write_text(json.dumps({k:{"slug":slug(k),"locality_examples":v} for k,v in DISTRICTS.items()},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
count=sum(1 for p in ROOT.rglob("*") if p.is_file())
assert len(DISTRICTS)==39, len(DISTRICTS)
assert all(sum(1 for p in (ROOT/slug(k)).glob("*.json"))==10 for k in DISTRICTS)
out=Path("puyna-istanbul-39-district-content-packs.zip")
with zipfile.ZipFile(out,"w",zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in ROOT.parent.rglob("*"):
        if p.is_file(): z.write(p,p.relative_to(ROOT.parent.parent))
print(f"districts={len(DISTRICTS)} files={count+2} zip={out}")
