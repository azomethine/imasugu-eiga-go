import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';

import { colors } from '../lib/theme';
import type { LatLng, Theater } from '../lib/types';

type Props = {
  origin: LatLng;
  radiusKm: number;
  theaters: Theater[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  /** Safari 版だけが使う（iPhone アプリ版はルート線を描かない） */
  onRoute?: (route: null) => void;
  /** 地図の下に重なっている上映情報パネルの高さ */
  bottomInset?: number;
};

export function ResultsMap({ origin, radiusKm, theaters, selectedId, onSelect, bottomInset = 0 }: Props) {
  const mapRef = useRef<MapView>(null);

  // 検索範囲の円がちょうど収まる表示範囲
  const initialRegion = useMemo(() => {
    const latDelta = (radiusKm * 2.2) / 111.32;
    return {
      ...origin,
      latitudeDelta: latDelta,
      longitudeDelta: latDelta / Math.cos((origin.latitude * Math.PI) / 180),
    };
  }, [origin, radiusKm]);

  // 映画館を選んだら、出発地とその映画館が両方入る表示範囲へ移動
  const target = theaters.find((x) => x.id === selectedId);
  const targetLat = target?.location.latitude;
  const targetLng = target?.location.longitude;
  useEffect(() => {
    if (targetLat === undefined || targetLng === undefined) return;
    mapRef.current?.fitToCoordinates([origin, { latitude: targetLat, longitude: targetLng }], {
      edgePadding: { top: 60, left: 40, right: 40, bottom: (bottomInset || 300) + 20 },
      animated: true,
    });
    // パネルの高さが変わるたびに動かし直さない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetLat, targetLng, origin]);

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={initialRegion}
      showsUserLocation
      onPress={(e) => {
        // マーカー以外の場所をタップしたら選択解除
        if (e.nativeEvent.action !== 'marker-press') onSelect(null);
      }}
    >
      <Circle
        center={origin}
        radius={radiusKm * 1000}
        strokeColor="rgba(255,90,78,0.6)"
        fillColor="rgba(255,90,78,0.08)"
      />
      {theaters.map((t) => (
        <Marker
          key={t.id}
          coordinate={t.location}
          title={t.name}
          pinColor={t.id === selectedId ? colors.soon : colors.accent}
          onPress={() => onSelect(t.id)}
        />
      ))}
    </MapView>
  );
}
