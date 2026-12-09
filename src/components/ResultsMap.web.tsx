import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '../lib/theme';
import type { LatLng, Theater } from '../lib/types';

type Props = {
  origin: LatLng;
  radiusKm: number;
  theaters: Theater[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

/**
 * 地図タイル（地図の画像）の取得元。
 * OpenStreetMap 公式タイルの利用規約 https://operations.osmfoundation.org/policies/tiles/ に沿って
 * - https の公式 URL を使う
 * - 地図の右下に著作権表示を常に出す
 * - 先読み・オフライン保存はしない（Leaflet の標準動作のまま）
 * 利用が増えたら、ここを別のタイル提供元に差し替える。
 */
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

const toLatLng = (p: LatLng): L.LatLngTuple => [p.latitude, p.longitude];

const theaterStyle = (selected: boolean): L.CircleMarkerOptions => ({
  radius: selected ? 11 : 8,
  color: '#FFFFFF',
  weight: 2,
  fillColor: selected ? colors.soon : colors.accent,
  fillOpacity: 1,
});

/** Web（Safari）用の地図。iPhone アプリでは ResultsMap.tsx（react-native-maps）が使われる */
export function ResultsMap({ origin, radiusKm, theaters, selectedId, onSelect }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef(new Map<string, L.CircleMarker>());
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // 地図本体を作る（検索範囲の円がちょうど収まる表示範囲）
  useEffect(() => {
    if (!boxRef.current) return;
    const markers = markersRef.current;
    const map = L.map(boxRef.current, { zoomControl: false, attributionControl: false });
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);
    L.control.zoom({ position: 'topright' }).addTo(map);
    // 著作権表示は上映情報のパネルに隠れないよう左上に常に出す
    L.control.attribution({ position: 'topleft' }).addTo(map);
    // 何もない場所をタップしたら選択解除
    map.on('click', () => onSelectRef.current(null));

    // 地図の表示位置を先に決めてから、円やピンを載せる
    map.fitBounds(L.latLng(toLatLng(origin)).toBounds(radiusKm * 2000), { padding: [8, 8] });
    L.circle(toLatLng(origin), {
      radius: radiusKm * 1000,
      color: 'rgba(255,90,78,0.6)',
      weight: 2,
      fillColor: 'rgba(255,90,78,0.08)',
      fillOpacity: 1,
      interactive: false,
    }).addTo(map);

    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    // 画面の大きさが変わったら地図を描き直す
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(boxRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      markers.clear();
    };
  }, [origin, radiusKm]);

  // 現在地（青い点）。位置情報が使えるときだけ表示
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !('geolocation' in navigator)) return;
    let dot: L.CircleMarker | null = null;
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const ll: L.LatLngTuple = [pos.coords.latitude, pos.coords.longitude];
        if (dot) dot.setLatLng(ll);
        else
          dot = L.circleMarker(ll, {
            radius: 7,
            color: '#FFFFFF',
            weight: 2,
            fillColor: '#1E88FF',
            fillOpacity: 1,
            interactive: false,
          })
            .addTo(map)
            .bringToBack();
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 30_000 },
    );
    return () => {
      navigator.geolocation.clearWatch(id);
      dot?.remove();
    };
  }, [origin, radiusKm]);

  // 映画館のピン
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    markersRef.current.clear();
    theaters.forEach((t) => {
      const m = L.circleMarker(toLatLng(t.location), theaterStyle(false))
        .bindTooltip(t.name, { direction: 'top', offset: [0, -8] })
        .on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          onSelectRef.current(t.id);
        })
        .addTo(layer);
      markersRef.current.set(t.id, m);
    });
  }, [theaters, origin, radiusKm]);

  // 選ばれた映画館を目立たせて、そこへ移動
  useEffect(() => {
    markersRef.current.forEach((m, id) => {
      const sel = id === selectedId;
      m.setStyle(theaterStyle(sel));
      if (sel) m.bringToFront();
    });
    const t = theaters.find((x) => x.id === selectedId);
    const map = mapRef.current;
    if (t && map) {
      // 下から出る上映情報のパネルに隠れないよう、ピンが画面の上寄りに来る位置へ移動
      const zoom = Math.max(map.getZoom(), 15);
      const pt = map.project(toLatLng(t.location), zoom).add([0, map.getSize().y * 0.22]);
      map.flyTo(map.unproject(pt, zoom), zoom, { duration: 0.4 });
    }
  }, [selectedId, theaters, origin, radiusKm]);

  return (
    <View style={styles.box}>
      <div ref={boxRef} style={{ position: 'absolute', inset: 0, background: '#E5E3DF' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { ...StyleSheet.absoluteFill },
});
