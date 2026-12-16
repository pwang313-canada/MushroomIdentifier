// src/screens/SaveIdentificationScreen.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import DatabaseService from '../services/DatabaseService';

export default function SaveIdentificationScreen({ route, navigation }: any) {
  const { t, i18n } = useTranslation();
  const currentLanguage = i18n.language;
  const { scientificName, commonName, confidence, imageUri, latitude, longitude } = route.params ?? {};

  // markLocationV1: date + time are captured automatically when the save
  // form opens, and saved exactly as shown — the user never types them.
  const [foundAt] = useState(() => new Date());
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // markLocationV1: (0, 0) is the old "GPS failed" fallback from
  // CameraScreen, not a real find — treat it as "no location yet".
  const hasLocation =
    latitude != null &&
    longitude != null &&
    !(latitude === 0 && longitude === 0);

  const handleMarkOnMap = () => {
    navigation.navigate('MarkLocation', {
      latitude: hasLocation ? latitude : undefined,
      longitude: hasLocation ? longitude : undefined,
    });
  };

  const handleSave = async () => {
    // markLocationV1: never save a bogus (0, 0) or missing location —
    // send the user to the map instead.
    if (!hasLocation) {
      Alert.alert(
        currentLanguage === 'zh' ? '缺少位置' : 'Location missing',
        currentLanguage === 'zh'
          ? '请先在地图上标记发现地点'
          : 'Please mark the find location on the map first'
      );
      return;
    }
    setSaving(true);
    try {
      await DatabaseService.saveIdentification({
        name: commonName || scientificName,
        scientificName,
        latitude,
        longitude,
        timestamp: foundAt.toISOString(),
        imageUri,
        notes: notes.trim() || undefined,
      });
      Alert.alert(
        t('common.saved'),
        t('identification.savedSuccess'),
        [{ text: 'OK', onPress: () => navigation.navigate('Home') }]
      );
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert(t('common.error'), t('identification.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{t('identification.saveTitle')}</Text>
      <Image source={{ uri: imageUri }} style={styles.image} />
      <View style={styles.resultCard}>
        <Text style={styles.label}>{t('identification.commonName')}</Text>
        <Text style={styles.value}>{commonName || scientificName}</Text>
        <Text style={styles.label}>{t('identification.scientificName')}</Text>
        <Text style={styles.italic}>{scientificName}</Text>
        <Text style={styles.label}>{t('identification.confidence')}</Text>
        <Text style={styles.value}>{Math.round(confidence)}%</Text>
        {/* markLocationV1: date + time, filled in automatically */}
        <Text style={styles.label}>
          {currentLanguage === 'zh' ? '发现日期和时间（自动）' : 'Date & time (automatic)'}
        </Text>
        <Text style={styles.value}>{foundAt.toLocaleString()}</Text>
        <Text style={styles.label}>{t('identification.location')}</Text>
        <Text style={styles.value}>
          {hasLocation
            ? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
            : currentLanguage === 'zh'
              ? '尚未标记'
              : 'Not marked yet'}
        </Text>
      </View>
      {/* markLocationV1: open the map to mark (or re-mark) the find location */}
      <TouchableOpacity style={styles.markButton} onPress={handleMarkOnMap}>
        <Text style={styles.markButtonText}>
          {hasLocation
            ? currentLanguage === 'zh'
              ? '📍 在地图上更改位置'
              : '📍 Change location on map'
            : currentLanguage === 'zh'
              ? '📍 在地图上标记位置'
              : '📍 Mark location on map'}
        </Text>
      </TouchableOpacity>
      <Text style={styles.label}>{t('identification.notes')}</Text>
      <TextInput
        style={styles.notesInput}
        multiline
        placeholder={t('identification.notesPlaceholder')}
        value={notes}
        onChangeText={setNotes}
      />
      <TouchableOpacity
        style={[styles.saveButton, !hasLocation && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={saving || !hasLocation}
      >
        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>{t('common.save')}</Text>}
      </TouchableOpacity>
      {!hasLocation && (
        <Text style={styles.locationHint}>
          {currentLanguage === 'zh'
            ? '保存前请先标记位置，日期、时间和位置都会自动记录'
            : 'Mark the location first — date, time and location are recorded automatically'}
        </Text>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  image: { width: '100%', height: 200, borderRadius: 12, marginBottom: 20 },
  resultCard: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#666', marginTop: 10 },
  value: { fontSize: 16, color: '#333', marginTop: 4 },
  italic: { fontSize: 16, fontStyle: 'italic', color: '#333', marginTop: 4 },
  notesInput: { backgroundColor: '#fff', borderRadius: 12, padding: 12, fontSize: 16, minHeight: 100, textAlignVertical: 'top', marginBottom: 20 },
  saveButton: { backgroundColor: '#4caf50', padding: 16, borderRadius: 12, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  // markLocationV1
  markButton: { backgroundColor: '#e8f5e9', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 20 },
  markButtonText: { color: '#4caf50', fontSize: 16, fontWeight: '700' },
  saveButtonDisabled: { opacity: 0.5 },
  locationHint: { fontSize: 13, color: '#999', textAlign: 'center', marginTop: 12 },
});
