import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ReminderDetailScreen } from '../screens/ReminderDetailScreen';
import { ReminderFormScreen } from '../screens/ReminderFormScreen';
import { AmazonImportScreen } from '../screens/AmazonImportScreen';
import { EmailIntegrationScreen } from '../screens/EmailIntegrationScreen';
import { AppStackParamList } from './types';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator<AppStackParamList>();

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Dashboard"
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerShadowVisible: false,
          headerTitleStyle: { color: colors.text },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ReminderDetail" component={ReminderDetailScreen} options={{ title: 'Reminder Details' }} />
        <Stack.Screen name="ReminderForm" component={ReminderFormScreen} options={{ title: 'Reminder' }} />
        <Stack.Screen name="AmazonImport" component={AmazonImportScreen} options={{ title: 'Import Amazon Orders' }} />
        <Stack.Screen
          name="EmailIntegration"
          component={EmailIntegrationScreen}
          options={{ title: 'Email Integrations' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
