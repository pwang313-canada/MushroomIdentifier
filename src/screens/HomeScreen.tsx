// src/screens/HomeScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, ScrollView, Platform } from 'react-native';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import { globalStyles } from '../styles/globalStyles';
import { MushroomService } from '../services/MushroomService';
import { Mushroom } from '../types';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const currentLanguage = i18n.language;
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationName, setLocationName] = useState<string>(t('home.fetchingLocation'));
  const [nearbyMushrooms, setNearbyMushrooms] = useState<Mushroom[]>([]);
  const [nearbyEdible, setNearbyEdible] = useState<Mushroom[]>([]);
  const [nearbyToxic, setNearbyToxic] = useState<Mushroom[]>([]);

  useEffect(() => {
    getLocationAndLoadMushrooms();
  }, []);

  const getLocationAndLoadMushrooms = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationName(t('home.locationDenied'));
        setLoading(false);
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setLocation({ lat: loc.coords.latitude, lon: loc.coords.longitude });

      try {
        const geocode = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        if (geocode.length > 0) {
          setLocationName(`${geocode[0].city || geocode[0].region || t('home.location')}`);
        }
      } catch {
        // Android's Geocoder can return an address with no country code,
        // which makes reverseGeocodeAsync throw. Position itself is fine,
        // so just keep the generic label and carry on.
        setLocationName(t('home.location'));
      }

      const nearby = await MushroomService.getNearbyMushrooms(loc.coords.latitude, loc.coords.longitude);
      setNearbyMushrooms(nearby);

      const edible = nearby.filter(m => m.type === 'edible');
      const toxic = nearby.filter(m => m.type === 'toxic');
      setNearbyEdible(edible);
      setNearbyToxic(toxic);

    } catch (error) {
      console.error('获取位置失败:', error);
      setLocationName(t('home.unableToGetLocation'));
    } finally {
      setLoading(false);
    }
  };

  const handleViewNearbyMushrooms = () => {
    if (nearbyMushrooms.length === 0) {
      Alert.alert(t('home.noMushroomsFound'), '');
      return;
    }
    navigation.navigate('MushroomList', {
      mushrooms: nearbyMushrooms,
      type: 'nearby',
    });
  };

  const handleViewEdibleMushrooms = () => {
    if (nearbyEdible.length === 0) {
      Alert.alert(t('home.noEdibleFound'), '');
      return;
    }
    navigation.navigate('MushroomList', {
      mushrooms: nearbyEdible,
      type: 'edible',
    });
  };

  const handleViewToxicMushrooms = () => {
    if (nearbyToxic.length === 0) {
      Alert.alert(t('home.noToxicFound'), '');
      return;
    }
    navigation.navigate('MushroomList', {
      mushrooms: nearbyToxic,
      type: 'toxic',
    });
  };

  return (
    <SafeAreaView style={globalStyles.container}>
      {/* ---------- Header band: app title left, language switch right ---------- */}
      <View style={styles.header}>
        <Text style={styles.appTitle}>{t('app.name')}</Text>
        <View style={styles.languageContainer}>
          <LanguageSwitcher />
        </View>
      </View>

      {/* ---------- Status card: current location + how many were found ---------- */}
      <View style={styles.locationCard}>
        <View style={styles.locationIconChip}>
          <Text style={styles.locationIcon}>📍</Text>
        </View>

        <View style={styles.locationInfo}>
          <Text style={styles.locationLabel}>{t('home.location')}</Text>
          <Text style={styles.locationName}>{locationName}</Text>
          {nearbyMushrooms.length > 0 && (
            <Text style={styles.nearbyCount}>
              {t('home.mushroomsFound', { count: nearbyMushrooms.length })}
            </Text>
          )}
        </View>

        <TouchableOpacity onPress={getLocationAndLoadMushrooms} style={styles.refreshButton}>
          <Text style={styles.refreshIcon}>🔄</Text>
        </TouchableOpacity>

        {loading && <ActivityIndicator size="small" style={styles.activityIndicator} />}
      </View>

      <ScrollView
        style={styles.menuScroll}
        contentContainerStyle={styles.menuContent}
        showsVerticalScrollIndicator={false}>
        {/* ---- Secondary actions: browse the mushrooms found nearby ---- */}
        <View style={styles.browseCard}>
          <TouchableOpacity
            style={styles.menuRow}
            onPress={handleViewEdibleMushrooms}
            disabled={loading}>
            <View style={[styles.rowChip, styles.edibleChip]}>
              <Text style={styles.menuIcon}>🍽️</Text>
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.menuTitle}>{t('home.edible')}</Text>
              <Text style={styles.menuDesc}>
                {nearbyEdible.length > 0
                  ? t('home.mushroomsFound', { count: nearbyEdible.length })
                  : t('home.noEdibleFound')}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.rowDivider} />

          <TouchableOpacity
            style={styles.menuRow}
            onPress={handleViewToxicMushrooms}
            disabled={loading}>
            <View style={[styles.rowChip, styles.toxicChip]}>
              <Text style={styles.menuIcon}>☠️</Text>
            </View>
            <View style={styles.menuInfo}>
              <Text style={styles.menuTitle}>{t('home.toxic')}</Text>
              <Text style={styles.menuDesc}>
                {nearbyToxic.length > 0
                  ? t('home.mushroomsFound', { count: nearbyToxic.length })
                  : t('home.noToxicFound')}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ---- Primary action: identify a mushroom with the camera ---- */}
        <TouchableOpacity
          style={[styles.menuButton, styles.cameraCard]}
          onPress={() => navigation.navigate('Camera')}>
          <View style={styles.primaryChip}>
            <Text style={styles.menuIcon}>📸</Text>
          </View>

          <View style={styles.menuInfo}>
            <Text style={styles.menuTitle}>{t('home.camera')}</Text>
            <Text style={styles.menuDesc}>
              {currentLanguage === 'zh' ? 'AI 智能识别蘑菇' : 'AI Smart Recognition'}
            </Text>
          </View>
        </TouchableOpacity>

          {/* ✅ NEW: Finding History Button */}
          <TouchableOpacity
            style={[styles.menuButton, styles.historyButton]}
            onPress={() => navigation.navigate('History')}>
            <Text style={styles.menuIcon}>🗺️</Text>
            <View style={styles.menuInfo}>
              <Text style={styles.menuTitle}>
                {currentLanguage === 'zh' ? '发现历史' : 'Finding History'}
              </Text>
              <Text style={styles.menuDesc}>
                {currentLanguage === 'zh' ? '查看所有发现地点' : 'View all discovered locations'}
              </Text>
            </View>
          </TouchableOpacity>

        {/* ---- Secondary action: search the catalogue by name ---- */}
        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.navigate('Search')}>
          <View style={[styles.rowChip, styles.searchChip]}>
            <Text style={styles.menuIcon}>🔍</Text>
          </View>
          <View style={styles.menuInfo}>
            <Text style={styles.menuTitle}>{t('home.search')}</Text>
            <Text style={styles.menuDesc}>
              {currentLanguage === 'zh' ? '按名称搜索' : 'Search by name'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* ---- Safety notice ---- */}
        <View style={[globalStyles.warningBox, styles.warningCard]}>
          <Text style={[globalStyles.warningText, styles.warningTitle]}>{t('home.warning')}</Text>
          <Text style={[globalStyles.warningSubtext, styles.warningBody]}>
            {t('home.warningText')}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Layout scale: 4 / 8 / 12 / 16 / 24 — screen gutter 16
// Type scale:   24 title | 16 section header | 15 body (hierarchy by weight + colour)
const styles = {
  // ===== Navigation header band (SafeAreaView keeps it clear of notch / status bar) =====
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: '#fff',
    paddingTop: 24,
    paddingBottom: 16,
    paddingHorizontal: 16,
    minHeight: 72,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  appTitle: {
    fontSize: 24,
    fontWeight: 'bold' as const,
    color: '#2c3e50',
    flex: 1,
    paddingRight: 16,
  },
  languageContainer: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
  },

  // ===== Status card: where you are, what was found, refresh =====
  locationCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 16,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  locationIconChip: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
    marginRight: 16,
  },
  locationIcon: {
    fontSize: 22,
  },
  locationInfo: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 15,
    color: '#666',
    marginBottom: 4,
  },
  locationName: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#2c3e50',
  },
  nearbyCount: {
    fontSize: 15,
    color: '#4caf50',
    marginTop: 8,
  },
  refreshButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#f5f5f5',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
    marginLeft: 12,
  },
  refreshIcon: {
    fontSize: 22,
  },
  activityIndicator: {
    marginLeft: 12,
    flexShrink: 0,
  },

  // ===== Action list: cards separated by 16, everything left-aligned =====
  menuScroll: {
    flex: 1,
  },
  menuContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  menuButton: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    minHeight: 56,
    borderRadius: 12,
    backgroundColor: '#fff',
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 16,
    paddingRight: 16,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  browseCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
    }),
  },
  menuRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    minHeight: 56,
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 16,
    paddingRight: 16,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  rowChip: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
    marginRight: 16,
  },
  edibleChip: {
    backgroundColor: '#e8f5e9',
  },
  toxicChip: {
    backgroundColor: '#ffebee',
  },
  searchChip: {
    backgroundColor: '#fff3e0',
  },
  cameraCard: {
    minHeight: 72,
    paddingTop: 16,
    paddingBottom: 16,
    paddingLeft: 12,
    paddingRight: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#4caf50',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  primaryChip: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#4caf50',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
    marginRight: 16,
  },
  chevron: {
    width: 10,
    height: 10,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderStyle: 'solid' as const,
    borderColor: '#4caf50',
    marginLeft: 12,
    flexShrink: 0,
    transform: [{ rotate: '45deg' }],
  },
  menuIcon: {
    fontSize: 24,
  },
  menuInfo: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: 'bold' as const,
    color: '#2c3e50',
  },
  menuDesc: {
    fontSize: 15,
    color: '#666',
    marginTop: 4,
  },
  primaryDesc: {
    color: '#2c3e50',
  },

  // ===== Safety notice: global warningBox re-skinned onto the new scale =====
  warningCard: {
    margin: 0,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#ff9800',
  },
  warningTitle: {
    fontSize: 16,
    marginBottom: 8,
  },
  historyButton: {
    backgroundColor: '#f3e5f5', // light purple
  },
  searchButton: {
    backgroundColor: '#fff3e0',
  },
  warningBody: {
    fontSize: 15,
    lineHeight: 22,
  },
};