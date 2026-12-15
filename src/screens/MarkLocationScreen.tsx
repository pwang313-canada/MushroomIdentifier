// src/screens/MarkLocationScreen.tsx
// markLocationV1: pick a mushroom find location on the map.
// Opens centered on the current pin (if any), otherwise on the phone's
// GPS position. Tap the map (or drag the pin) to move it, then Confirm
// sends the coordinates back to SaveIdentification — no typing needed.
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import MapView, { Marker, Region, MapPressEvent } from 'react-native-maps';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Pin {
  latitude: number;
  longitude: number;
}

// Fallback region when there is no pin yet and GPS is unavailable/denied.
const DEFAULT_REGION: Region = {
  latitude: 43.6532,
  longitude: -79.3832,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

const isValidCoord = (lat?: number, lon?: number): boolean => {
  if (lat == null || lon == null) return false;
  // (0, 0) is the old "GPS failed" fallback from CameraScreen, not a real find.
  if (lat === 0 && lon === 0) return false;
  return true;
};

export function MarkLocationScreen({ route, navigation }: any) {
  const { i18n } = useTranslation();
  const currentLanguage = i18n.language;

  const initialLat: number | undefined = route.params?.latitude;
  const initialLon: number | undefined = route.params?.longitude;
  const hasInitialPin = isValidCoord(initialLat, initialLon);

  const [pin, setPin] = useState<Pin | null>(
    hasInitialPin ? { latitude: initialLat as number, longitude: initialLon as number } : null
  );
  const [region, setRegion] = useState<Region>(
    hasInitialPin
      ? {
        latitude: initialLat as number,
        longitude: initialLon as number,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      }
      : DEFAULT_REGION
  );
  const [locating, setLocating] = useState(false);

  // No pin yet: center on the phone's GPS position automatically.
  useEffect(() => {
    if (hasInitialPin) return;
    useCurrentLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const useCurrentLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          currentLanguage === 'zh' ? '权限被拒绝' : 'Permission Denied',
          currentLanguage === 'zh'
            ? '无法获取您的位置，请在地图上点选发现地点'
            : 'Cannot get your location — tap the map to mark the find instead'
        );
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = loc.coords;
      setPin({ latitude, longitude });
      setRegion({
        latitude,
        longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      });
    } catch (error) {
      console.error('Error getting location:', error);
    } finally {
      setLocating(false);
    }
  };

  const handleMapPress = (e: MapPressEvent) => {
    setPin(e.nativeEvent.coordinate);
  };

  const handleConfirm = () => {
    if (!pin) return;
    // Merge back into SaveIdentification's params (other params preserved).
    navigation.navigate({
      name: 'SaveIdentification',
      params: { latitude: pin.latitude, longitude: pin.longitude },
      merge: true,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {currentLanguage === 'zh' ? '标记发现地点' : 'Mark Location'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <MapView
        style={styles.map}
        region={region}
        onRegionChangeComplete={setRegion}
        onPress={handleMapPress}
        showsUserLocation={true}
        showsMyLocationButton={false}
      >
        {pin && (
          <Marker
            coordinate={pin}
            draggable
            onDragEnd={(e) => setPin(e.nativeEvent.coordinate)}
            pinColor="#4caf50"
          />
        )}
      </MapView>

      <View style={styles.footer}>
        <Text style={styles.hint}>
          {currentLanguage === 'zh'
            ? '点按地图放置图钉，或拖动图钉调整位置'
            : 'Tap the map to place the pin, or drag the pin to adjust it'}
        </Text>
        <Text style={styles.coords}>
          {pin
            ? `${pin.latitude.toFixed(5)}, ${pin.longitude.toFixed(5)}`
            : currentLanguage === 'zh'
              ? '尚未标记位置'
              : 'No location marked yet'}
        </Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.button, styles.gpsButton]}
            onPress={useCurrentLocation}
            disabled={locating}
          >
            {locating ? (
              <ActivityIndicator color="#4caf50" />
            ) : (
              <Text style={styles.gpsButtonText}>
                {currentLanguage === 'zh' ? '📍 我的位置' : '📍 My Location'}
              </Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.confirmButton, !pin && styles.buttonDisabled]}
            onPress={handleConfirm}
            disabled={!pin}
          >
            <Text style={styles.confirmButtonText}>
              {currentLanguage === 'zh' ? '确认位置' : 'Confirm Location'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
  backButtonText: {
    fontSize: 28,
    color: '#4caf50',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  placeholder: {
    width: 40,
  },
  map: {
    flex: 1,
  },
  footer: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  hint: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 6,
  },
  coords: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  gpsButton: {
    backgroundColor: '#e8f5e9',
  },
  gpsButtonText: {
    color: '#4caf50',
    fontSize: 16,
    fontWeight: '700',
  },
  confirmButton: {
    backgroundColor: '#4caf50',
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
