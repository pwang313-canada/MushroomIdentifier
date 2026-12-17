// src/screens/AddFindingScreen.tsx
// Second place a spot can be added: record a mushroom found at the current
// location straight from Finding History, without running AI identification.
// Location and date/time are captured automatically, the photo is optional,
// and the name/notes are typed. Saving writes the same `identifications`
// row the map reads, so the new spot appears when this screen closes.
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import MapView, { Marker, Region, MapPressEvent } from 'react-native-maps';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useTranslation } from 'react-i18next';
import DatabaseService from '../services/DatabaseService';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Pin {
  latitude: number;
  longitude: number;
}

// Fallback region when GPS is unavailable/denied: the user taps the map instead.
const DEFAULT_REGION: Region = {
  latitude: 43.6532,
  longitude: -79.3832,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

export function AddFindingScreen({ route, navigation }: any) {
  const { i18n } = useTranslation();
  const currentLanguage = i18n.language;

  const initialLat: number | undefined = route.params?.latitude;
  const initialLon: number | undefined = route.params?.longitude;
  const hasInitialPin = initialLat != null && initialLon != null;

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
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);

  const zh = currentLanguage === 'zh';

  // Pin the find at the phone's GPS position automatically.
  const useCurrentLocation = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          zh ? '权限被拒绝' : 'Permission Denied',
          zh
            ? '无法获取您的位置,请在地图上点选发现地点'
            : 'Cannot get your location — tap the map to mark the find instead'
        );
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const next: Pin = {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      };
      setPin(next);
      setRegion({
        latitude: next.latitude,
        longitude: next.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      });
    } catch (error) {
      console.error('Error getting location:', error);
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    if (hasInitialPin) return;
    useCurrentLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMapPress = (e: MapPressEvent) => {
    setPin(e.nativeEvent.coordinate);
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        zh ? '权限要求' : 'Permission Required',
        zh ? '需要相机权限才能拍照' : 'Camera permission is required to take a photo'
      );
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0].uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  // Pick a photo taken earlier, for a find being recorded after the fact.
  const pickPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        zh ? '权限要求' : 'Permission Required',
        zh ? '需要相册权限才能选择图片' : 'Gallery permission is required to select a photo'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0].uri) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    if (!pin) {
      Alert.alert(
        zh ? '缺少位置' : 'Location missing',
        zh ? '请先在地图上标记发现地点' : 'Please mark the find location on the map first'
      );
      return;
    }

    setSaving(true);
    const label = name.trim() || (zh ? '未知' : 'Unknown');
    try {
      await DatabaseService.saveIdentification({
        name: label,
        scientificName: label,
        latitude: pin.latitude,
        longitude: pin.longitude,
        timestamp: new Date().toISOString(),
        // imageUri is NOT NULL in the schema; "" means "no photo".
        imageUri: photoUri || '',
        notes: notes.trim() || undefined,
      });
      Alert.alert(
        zh ? '已保存' : 'Saved',
        zh ? '发现记录已保存,地图已更新' : 'Finding saved — it now appears on the map',
        [{ text: 'OK', onPress: () => navigation.navigate('History') }]
      );
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert(zh ? '错误' : 'Error', zh ? '保存失败' : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{zh ? '记录发现地点' : 'Add Finding'}</Text>
        <View style={styles.placeholder} />
      </View>

      <MapView
        style={styles.map}
        region={region}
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

      <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
        <Text style={styles.hint}>
          {zh
            ? '点按地图放置图钉,或拖动图钉调整位置'
            : 'Tap the map to place the pin, or drag the pin to adjust it'}
        </Text>
        <Text style={styles.coords}>
          {pin
            ? `${pin.latitude.toFixed(5)}, ${pin.longitude.toFixed(5)}`
            : zh
              ? '尚未标记位置'
              : 'No location marked yet'}
        </Text>

        <View style={styles.buttonRow}>
          <TouchableOpacity style={[styles.button, styles.galleryButton]} onPress={pickPhoto}>
            <Text style={styles.galleryButtonText}>
              {zh ? '🖼️ 从相册选择' : '🖼️ Select from Gallery'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.button, styles.photoButton]} onPress={takePhoto}>
            <Text style={styles.photoButtonText}>
              {zh ? '📷 拍照(可选)' : '📷 Take Photo (optional)'}
            </Text>
          </TouchableOpacity>
        </View>

        {photoUri && <Image source={{ uri: photoUri }} style={styles.photo} />}

        <Text style={styles.label}>{zh ? '蘑菇名称(可选)' : 'Mushroom name (optional)'}</Text>
        <TextInput
          style={styles.input}
          placeholder={zh ? '例如: 场蘑菇…' : 'e.g. Field Mushroom...'}
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>{zh ? '备注' : 'Notes'}</Text>
        <TextInput
          style={[styles.input, styles.notesInput]}
          multiline
          placeholder={zh ? '添加备注…' : 'Add notes...'}
          value={notes}
          onChangeText={setNotes}
        />

        <TouchableOpacity
          style={[styles.saveButton, !pin && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={saving || !pin}
        >
          {saving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveButtonText}>{zh ? '保存记录' : 'Save Record'}</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footnote}>
          {zh
            ? '日期、时间和位置都会自动记录,照片和备注都是可选'
            : 'Date, time and location are recorded automatically — photo and notes are optional'}
        </Text>
      </ScrollView>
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
    height: 200,
  },
  form: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  formContent: {
    // Keeps the Save button clear of the Android system navigation bar.
    paddingBottom: 80,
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
    marginBottom: 16,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  galleryButton: {
    backgroundColor: '#e8f5e9',
  },
  galleryButtonText: {
    color: '#4caf50',
    fontSize: 16,
    fontWeight: '700',
  },
  photoButton: {
    backgroundColor: '#e3f2fd',
  },
  photoButtonText: {
    color: '#2196f3',
    fontSize: 16,
    fontWeight: '700',
  },
  photo: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 16,
    resizeMode: 'cover',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
    textAlignVertical: 'top',
  },
  notesInput: {
    minHeight: 100,
  },
  saveButton: {
    backgroundColor: '#4caf50',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  footnote: {
    fontSize: 13,
    color: '#999',
    textAlign: 'center',
    marginTop: 12,
  },
});
