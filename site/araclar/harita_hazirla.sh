#!/bin/sh
# Natural Earth (kamu malı) sınırlarından site haritalarını üretir.
# Kullanım: sh harita_hazirla.sh <natural-earth-klasörü> <mapshaper-kurulu-klasör>
set -e
NE=$1; MS=$2/node_modules/.bin/mapshaper; CIK=$(cd "$(dirname "$0")/../public/geo" && pwd)
$MS "$NE"/ne_50m_admin_0_countries/*.shp -filter 'ADM0_A3!="ATA"' -each 'id=ADM0_A3' -filter-fields id \
  -simplify visvalingam weighted 22% keep-shapes -clean -o "$CIK/dunya.json" format=topojson quantization=20000 id-field=id
for U in $(python3 -c "import json;print(*sorted({s['iso'] for s in json.load(open('$CIK/../../src/veri.json'))['sehirler']}))"); do
  F='true'; H=1200
  case $U in
    TUR) H=900;;
    USA) F='this.centroidX>-126&&this.centroidX<-65&&this.centroidY>24&&this.centroidY<50'; H=4000;;
    CAN) H=9000;; AUS) F='this.centroidY>-45&&this.centroidX>110&&this.centroidX<155'; H=5000;; BRA) H=5000;; CHN|IND) H=4000;;
    IDN|MEX|ARG|SAU|ETH|ZAF|EGY|COL|PER|CHL|KAZ|DZA|UKR) H=3000;;
    RUS) F='this.centroidX>19&&this.centroidX<175'; H=6000;;
    ECU) F='this.centroidX>-82'; H=1500;;
    FRA) F='this.centroidX>-6&&this.centroidX<10&&this.centroidY>41'; H=2000;; ESP) F='this.centroidX>-10&&this.centroidY>35.5'; H=2000;;
    PRT) F='this.centroidX>-10';; NLD) F='this.centroidX>0'; H=600;; NOR) F='this.centroidY<72'; H=2500;; NZL) F='this.centroidX>165&&this.centroidY>-48&&this.centroidY<-34'; H=2000;;
    SGP|HKG|MLT) H=60;; QAT|ARE|ISR|BEL|TWN|DNK) H=500;;
    LUX|BHR|KWT|SVN|EST|LVA|LTU|SVK|ARM|RWA|CRI|DOM|CYP|ALB|MDA|BIH) H=400;;
  esac
  $MS "$NE"/ne_10m_admin_1_states_provinces/*.shp -filter "adm0_a3==\"$U\"" -filter "$F" \
    -each 'id=iso_3166_2,ad=name_tr||name' -filter-fields id,ad -rename-layers il -simplify interval=$H keep-shapes -clean \
    -o "$CIK/$U.json" format=topojson quantization=8000 2>&1 | grep -i error || true
done
