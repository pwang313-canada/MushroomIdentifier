// Root component (reconstructed 2026-11-03: the archived copy was 0 bytes).
// Imports './src/i18n' for its side effect: it initialises i18next with the
// inline en/zh translations. Without that import, useTranslation() returns
// raw keys (e.g. "home.camera") instead of text.
import './src/i18n';

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeScreen from './src/screens/HomeScreen';
import { CameraScreen } from './src/screens/CameraScreen';
import { MushroomListScreen } from './src/screens/MushroomListScreen';
import { MushroomDetailScreen } from './src/screens/MushroomDetailScreen';
import { SearchScreen } from './src/screens/SearchScreen';
import SaveIdentificationScreen from './src/screens/SaveIdentificationScreen';
import { MarkLocationScreen } from './src/screens/MarkLocationScreen';
import { FindingHistoryScreen } from './src/screens/FindingHistoryScreen';
import { AddFindingScreen } from './src/screens/AddFindingScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { MapScreen } from './src/screens/MapScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import SavedIdentificationsScreen from './src/screens/SavedIdentificationsScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Camera" component={CameraScreen} />
          <Stack.Screen name="MushroomList" component={MushroomListScreen} />
          <Stack.Screen name="MushroomDetail" component={MushroomDetailScreen} />
          <Stack.Screen name="Search" component={SearchScreen} />
          <Stack.Screen name="SaveIdentification" component={SaveIdentificationScreen} />
          <Stack.Screen name="MarkLocation" component={MarkLocationScreen} />
          {/*
            'History' is what HomeScreen's "Finding History" button navigates
            to (map icon + "View all discovered locations"), so it renders the
            map-based FindingHistoryScreen. The list-based HistoryScreen is
            also registered under its own name if you prefer it.
          */}
          <Stack.Screen name="History" component={FindingHistoryScreen} />
          <Stack.Screen name="FindingHistory" component={FindingHistoryScreen} />
          <Stack.Screen name="AddFinding" component={AddFindingScreen} />
          <Stack.Screen name="HistoryScreen" component={HistoryScreen} />
          <Stack.Screen name="Map" component={MapScreen} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
          <Stack.Screen name="SavedIdentifications" component={SavedIdentificationsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
