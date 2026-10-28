// App.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { I18nextProvider } from 'react-i18next';
import HomeScreen from './src/screens/HomeScreen';
import { CameraScreen } from './src/screens/CameraScreen';
import { FindingHistoryScreen } from './src/screens/FindingHistoryScreen';
import { MushroomListScreen } from './src/screens/MushroomListScreen';
import { MushroomDetailScreen } from './src/screens/MushroomDetailScreen';
import { MapScreen } from './src/screens/MapScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import i18n from './src/i18n';
import SaveIdentificationScreen from './src/screens/SaveIdentificationScreen';
import SavedIdentificationsScreen from './src/screens/SavedIdentificationsScreen';
import { MarkLocationScreen } from './src/screens/MarkLocationScreen';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <SafeAreaProvider>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Home"
            screenOptions={{
              headerShown: false,
            }}
          >
            <Stack.Screen name="MarkLocation" component={MarkLocationScreen} />
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Camera" component={CameraScreen} />
            <Stack.Screen name="History" component={FindingHistoryScreen} />
            <Stack.Screen name="MushroomList" component={MushroomListScreen} />
            <Stack.Screen name="MushroomDetail" component={MushroomDetailScreen} />
            <Stack.Screen name="Map" component={MapScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="Search" component={SearchScreen} />
            <Stack.Screen name="SaveIdentification" component={SaveIdentificationScreen} />
            <Stack.Screen name="SavedIdentifications" component={SavedIdentificationsScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </I18nextProvider>
  );
}