import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import type { LatLng } from '../lib/types';

type Props = { center: LatLng; picked: LatLng | null; onPick: (p: LatLng) => void };

// 地図タイルの取得元と著作権表示は ResultsMap.web.tsx と同じ（OpenStreetMap 公式タイルの利用規約に沿う）
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

const pinStyle: L.CircleMarkerOptions = {
  radius: 10,
  color: '#FFFFFF',
  weight: 3,
  fillColor: '#3DFF5C',
  fillOpacity: 1,
  interactive: false,
};

/** Web（Safari）用：地図をタップして「そのときいる場所」を選ぶ */
export function PlaceMap({ center, picked, onPick }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinRef = useRef<L.CircleMarker | null>(null);
  const onPickRef = useRef(onPick);
  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  // 地図本体（最初に開いたときの中心だけ使う）
  const centerRef = useRef(center);
  useEffect(() => {
    if (!boxRef.current) return;
    const map = L.map(boxRef.current, { zoomControl: false, attributionControl: false });
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);
    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control.attribution({ position: 'topleft' }).addTo(map);
    map.setView([centerRef.current.latitude, centerRef.current.longitude], 14);
    map.on('click', (e: L.LeafletMouseEvent) => onPickRef.current({ latitude: e.latlng.lat, longitude: e.latlng.lng }));
    mapRef.current = map;
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(boxRef.current);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      pinRef.current = null;
    };
  }, []);

  // 選んだ場所のピン
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!picked) {
      pinRef.current?.remove();
      pinRef.current = null;
      return;
    }
    const ll: L.LatLngTuple = [picked.latitude, picked.longitude];
    if (pinRef.current) pinRef.current.setLatLng(ll);
    else pinRef.current = L.circleMarker(ll, pinStyle).addTo(map);
  }, [picked]);

  // 「現在地」などで中心が変わったら、そこへ移動
  useEffect(() => {
    const map = mapRef.current;
    if (!map || center === centerRef.current) return;
    centerRef.current = center;
    map.flyTo([center.latitude, center.longitude], Math.max(map.getZoom(), 14), { duration: 0.4 });
  }, [center]);

  return (
    <View style={styles.box}>
      <div ref={boxRef} style={{ position: 'absolute', inset: 0, background: '#E5E3DF' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { ...StyleSheet.absoluteFill },
});
