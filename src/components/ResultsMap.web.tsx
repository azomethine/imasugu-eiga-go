import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { fetchWalkRoute, ROUTE_ATTRIBUTION, type WalkRoute } from '../lib/route';
import { colors } from '../lib/theme';
import type { LatLng, Theater } from '../lib/types';

type Props = {
  origin: LatLng;
  radiusKm: number;
  theaters: Theater[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** 選んだ映画館までの歩きルートが分かったとき（取れなかった・選択解除は null） */
  onRoute?: (route: WalkRoute | null) => void;
  /** 地図の下に重なっている上映情報パネルの高さ（ピンやルートがその下に隠れないようにする） */
  bottomInset?: number;
};

/**
 * 地図タイル（地図の画像）の取得元。
 * OpenStreetMap 公式タイルの利用規約 https://operations.osmfoundation.org/policies/tiles/ に沿って
 * - https の公式 URL を使う
 * - 地図の左上に著作権表示を常に出す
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
export function ResultsMap({ origin, radiusKm, theaters, selectedId, onSelect, onRoute, bottomInset = 0 }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef(new Map<string, L.CircleMarker>());
  const onSelectRef = useRef(onSelect);
  const onRouteRef = useRef(onRoute);
  const bottomInsetRef = useRef(bottomInset);
  useEffect(() => {
    onSelectRef.current = onSelect;
    onRouteRef.current = onRoute;
    bottomInsetRef.current = bottomInset;
  }, [onSelect, onRoute, bottomInset]);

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

  // 選ばれた映画館を目立たせる
  useEffect(() => {
    markersRef.current.forEach((m, id) => {
      const sel = id === selectedId;
      m.setStyle(theaterStyle(sel));
      if (sel) m.bringToFront();
    });
  }, [selectedId, theaters, origin, radiusKm]);

  // 出発地と選んだ映画館が両方入る表示範囲にし、歩きの最短ルートを描く
  // （上映一覧は 1 分ごとに作り直されるので、映画館の位置が変わったときだけ動かす）
  const target = theaters.find((x) => x.id === selectedId);
  const targetLat = target?.location.latitude;
  const targetLng = target?.location.longitude;
  useEffect(() => {
    const map = mapRef.current;
    onRouteRef.current?.(null);
    if (targetLat === undefined || targetLng === undefined || !map) return;

    // 下から出る上映情報のパネルと、上の著作権表示・ズームボタンを避ける
    const fit = (points: LatLng[]) => {
      const h = map.getSize().y;
      const top = 64;
      // パネルの高さが分からないときは地図の半分ほどと見なす。地図が狭すぎるときは少し重なってもよい
      const bottom = Math.min(bottomInsetRef.current || h * 0.5, h - top - 80) + 16;
      map.flyToBounds(L.latLngBounds(points.map(toLatLng)), {
        paddingTopLeft: [28, top],
        paddingBottomRight: [28, Math.max(16, Math.round(bottom))],
        maxZoom: 17,
        duration: 0.4,
      });
    };
    const dest: LatLng = { latitude: targetLat, longitude: targetLng };
    fit([origin, dest]);

    // ルートが届くまでは、出発地と映画館を点線の直線で結んでおく
    const straight = L.polyline([toLatLng(origin), toLatLng(dest)], {
      color: colors.soon,
      weight: 3,
      opacity: 0.7,
      dashArray: '6 8',
      interactive: false,
    }).addTo(map);
    let line: L.Polyline | null = null;

    const ctrl = new AbortController();
    fetchWalkRoute(origin, dest, ctrl.signal)
      .then((route) => {
        if (ctrl.signal.aborted) return;
        straight.remove();
        line = L.polyline(route.path.map(toLatLng), {
          color: '#1E88FF',
          weight: 5,
          opacity: 0.85,
          interactive: false,
          // ルートを出している間だけ、地図の左上に出どころを表示
          attribution: ROUTE_ATTRIBUTION,
        }).addTo(map);
        fit([origin, dest, ...route.path]);
        onRouteRef.current?.(route);
      })
      .catch(() => {
        // 取れなかったときは点線の直線のまま（「ルート」ボタンで外部の地図アプリも使える）
        if (!ctrl.signal.aborted) onRouteRef.current?.(null);
      });

    return () => {
      ctrl.abort();
      straight.remove();
      line?.remove();
    };
  }, [targetLat, targetLng, origin, radiusKm]);

  return (
    <View style={styles.box}>
      <div ref={boxRef} style={{ position: 'absolute', inset: 0, background: '#E5E3DF' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { ...StyleSheet.absoluteFill },
});
