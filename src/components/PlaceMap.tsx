import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import type { LatLng } from '../lib/types';

type Props = { center: LatLng; picked: LatLng | null; onPick: (p: LatLng) => void };

/** iPhone アプリ用：地図をタップして「そのときいる場所」を選ぶ（Web 版は PlaceMap.web.tsx） */
export function PlaceMap({ center, picked, onPick }: Props) {
  const mapRef = useRef<MapView>(null);
  const [initial] = useState({ ...center, latitudeDelta: 0.03, longitudeDelta: 0.03 });

  useEffect(() => {
    mapRef.current?.animateToRegion({ ...center, latitudeDelta: 0.03, longitudeDelta: 0.03 }, 400);
  }, [center]);

  return (
    <MapView
      ref={mapRef}
      style={StyleSheet.absoluteFill}
      initialRegion={initial}
      onPress={(e) => onPick(e.nativeEvent.coordinate)}
    >
      {picked && <Marker coordinate={picked} pinColor="green" />}
    </MapView>
  );
}
