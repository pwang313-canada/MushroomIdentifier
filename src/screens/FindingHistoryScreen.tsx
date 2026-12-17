// src/screens/FindingHistoryScreen.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Text,
  Platform,
  Alert,
  TouchableOpacity,
  Modal,
  Image,
  ScrollView,
} from 'react-native';
import MapView, { Marker, Region, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import { globalStyles } from '../styles/globalStyles';
import DatabaseService, { Identification } from '../services/DatabaseService';
import { SafeAreaView } from 'react-native-safe-area-context';

export function FindingHistoryScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const currentLanguage = i18n.language;

  const [identifications, setIdentifications] = useState<Identification[]>([]);
  const [currentLocation, setCurrentLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [region, setRegion] = useState<Region | null>(null);

  // Modal state
  const [selectedItem, setSelectedItem] = useState<Identification | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Load saved identifications from database
  const loadIdentifications = async () => {
    try {
      const data = await DatabaseService.getAllIdentifications();
      const withLocation = data.filter(
        (item) => item.latitude && item.longitude
      );
      setIdentifications(withLocation);
      return withLocation;
    } catch (error) {
      console.error('Failed to load identifications:', error);
      Alert.alert(
        currentLanguage === 'zh' ? '加载失败' : 'Load Failed',
        currentLanguage === 'zh'
          ? '无法加载保存的发现记录'
          : 'Could not load saved identifications'
      );
      return [];
    }
  };

  // Get current location
  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          currentLanguage === 'zh' ? '位置权限未授予' : 'Location permission denied',
          currentLanguage === 'zh'
            ? '请在设置中允许位置权限以显示当前位置'
            : 'Please enable location permission to see your current position'
        );
        return null;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const coords = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      };
      setCurrentLocation(coords);
      return coords;
    } catch (error) {
      console.error('Location error:', error);
      return null;
    }
  };

  // Fit the viewport to every saved spot plus the current position, so all
  // markers are on screen at once. Deltas stay non-zero even for a single spot.
  const calculateRegion = (
    points: Identification[],
    current: { latitude: number; longitude: number } | null
  ): Region => {
    const allLats: number[] = [];
    const allLngs: number[] = [];

    points.forEach((p) => {
      allLats.push(p.latitude);
      allLngs.push(p.longitude);
    });
    if (current) {
      allLats.push(current.latitude);
      allLngs.push(current.longitude);
    }

    if (allLats.length === 0) {
      return {
        latitude: 40.7128,
        longitude: -74.006,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      };
    }

    const minLat = Math.min(...allLats);
    const maxLat = Math.max(...allLats);
    const minLng = Math.min(...allLngs);
    const maxLng = Math.max(...allLngs);

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLng + maxLng) / 2,
      latitudeDelta: Math.max((maxLat - minLat) * 1.2, 0.01),
      longitudeDelta: Math.max((maxLng - minLng) * 1.2, 0.01),
    };
  };

  // Re-read the database and re-fit the viewport. Used on mount and every time
  // this screen is re-focused (react-navigation re-focuses an existing stack
  // entry instead of re-mounting it, so a spot saved after the first visit
  // would otherwise never appear).
  const refresh = async () => {
    const points = await loadIdentifications();
    const current = await getCurrentLocation();
    if (points.length > 0 || current) {
      setRegion(calculateRegion(points, current));
    }
  };

  // Show modal with details when marker is pressed
  const handleMarkerPress = (item: Identification) => {
    setSelectedItem(item);
    setModalVisible(true);
  };

  // Second place a spot can be added: record a find at the current location
  // without running AI identification. GPS is passed through when available;
  // otherwise AddFindingScreen asks the user to tap the map.
  const handleAddFinding = () => {
    navigation.navigate('AddFinding', {
      latitude: currentLocation?.latitude,
      longitude: currentLocation?.longitude,
    });
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await refresh();
      setLoading(false);
    };
    init();

    // react-navigation keeps this screen mounted when the user leaves it, so
    // coming back re-focuses it rather than re-mounting it. Only reload after
    // an actual blur, which is when a new spot could have been saved.
    let blurred = false;
    const onBlur = () => {
      blurred = true;
    };
    const onFocus = () => {
      if (!blurred) return;
      blurred = false;
      refresh();
    };
    navigation.addListener('blur', onBlur);
    navigation.addListener('focus', onFocus);
    return () => {
      navigation.removeListener('blur', onBlur);
      navigation.removeListener('focus', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={globalStyles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4caf50" />
          <Text style={styles.loadingText}>
            {currentLanguage === 'zh' ? '加载地图...' : 'Loading map...'}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={globalStyles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {currentLanguage === 'zh' ? '发现历史' : 'Finding History'}
        </Text>
      </View>

      {region && (
        <MapView
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          style={styles.map}
          region={region}
        >
          {currentLocation && (
            <Marker
              coordinate={currentLocation}
              title={currentLanguage === 'zh' ? '我的位置' : 'My Location'}
              pinColor="#2196f3"
            />
          )}
          {identifications.map((item) => (
            <Marker
              key={item.id?.toString() || item.timestamp}
              coordinate={{
                latitude: item.latitude,
                longitude: item.longitude,
              }}
              title={item.name || item.scientificName}
              description={new Date(item.timestamp).toLocaleDateString()}
              onPress={() => handleMarkerPress(item)}
              pinColor="#4caf50"
            />
          ))}
        </MapView>
      )}

      {!region && (
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>
            {currentLanguage === 'zh'
              ? '暂无保存的发现记录'
              : 'No saved identifications yet'}
          </Text>
          <Text style={styles.hintText}>
            {currentLanguage === 'zh'
              ? '拍照识别后，保存蘑菇记录'
              : 'Take a photo, identify, and save the mushroom record'}
          </Text>
          <TouchableOpacity
            style={styles.goToCameraButton}
            onPress={() => navigation.navigate('Camera')}
          >
            <Text style={styles.goToCameraButtonText}>
              {currentLanguage === 'zh' ? '📷 去拍照' : '📷 Take Photo'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Overlay action bar: record a find at the current location without
          running AI identification. Sits above the stats pill. */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.addFindingButton}
          onPress={handleAddFinding}
        >
          <Text style={styles.addFindingButtonText}>
            {currentLanguage === 'zh' ? '📍 记录发现地点' : '📍 Record Find Here'}
          </Text>
        </TouchableOpacity>
      </View>

      {identifications.length > 0 && (
        <View style={styles.statsBar}>
          <Text style={styles.statsText}>
            🍄 {identifications.length}{' '}
            {currentLanguage === 'zh' ? '个发现记录' : 'discoveries'}
          </Text>
        </View>
      )}

      {/* Modal for details */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {selectedItem?.imageUri && (
                <Image source={{ uri: selectedItem.imageUri }} style={styles.modalImage} />
              )}
              <Text style={styles.modalTitle}>
                {selectedItem?.name || selectedItem?.scientificName || 'Unknown'}
              </Text>
              <Text style={styles.modalSubtitle}>
                {currentLanguage === 'zh' ? '学名: ' : 'Scientific: '}
                {selectedItem?.scientificName || '—'}
              </Text>
              <Text style={styles.modalText}>
                📅 {currentLanguage === 'zh' ? '发现时间: ' : 'Found: '}
                {selectedItem?.timestamp
                  ? new Date(selectedItem.timestamp).toLocaleString()
                  : '—'}
              </Text>
              <Text style={styles.modalText}>
                📝 {currentLanguage === 'zh' ? '备注: ' : 'Notes: '}
                {selectedItem?.notes || (currentLanguage === 'zh' ? '无备注' : 'No notes')}
              </Text>
            </ScrollView>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeButtonText}>
                {currentLanguage === 'zh' ? '关闭' : 'Close'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noDataText: {
    fontSize: 18,
    color: '#2c3e50',
    marginBottom: 8,
  },
  hintText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 24,
  },
  goToCameraButton: {
    backgroundColor: '#4caf50',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  goToCameraButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionBar: {
    position: 'absolute',
    // Clear of the Android system navigation bar, which overlays the window.
    bottom: 100,
    left: 20,
    right: 20,
    alignItems: 'center',
  },
  addFindingButton: {
    backgroundColor: 'rgba(33, 150, 243, 0.92)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
  },
  addFindingButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  statsBar: {
    position: 'absolute',
    // Raised above the Android system navigation bar, which overlays the window.
    bottom: 60,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
  },
  statsText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    maxHeight: '80%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  modalImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
    resizeMode: 'cover',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    marginBottom: 12,
  },
  modalText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    lineHeight: 20,
  },
  closeButton: {
    backgroundColor: '#4caf50',
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    marginTop: 16,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});