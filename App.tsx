import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { ReturnRemindersProvider } from './src/context/ReturnRemindersContext';

export default function App() {
  return (
    <ReturnRemindersProvider>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <AppNavigator />
      </SafeAreaProvider>
    </ReturnRemindersProvider>
  );
}
