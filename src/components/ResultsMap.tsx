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
};

export function ResultsMap({ origin, radiusKm, theaters, selectedId, onSelect }: Props) {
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

  // リストから映画館を選んで来たときは、その映画館へ移動
  useEffect(() => {
    const t = theaters.find((x) => x.id === selectedId);
    if (t) {
      mapRef.current?.animateToRegion(
        { ...t.location, latitudeDelta: 0.03, longitudeDelta: 0.03 },
        400,
      );
    }
  }, [selectedId, theaters]);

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
