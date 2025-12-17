import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';

export type AppStackParamList = {
  Dashboard: undefined;
  ReminderDetail: { reminderId: string };
  ReminderForm: { mode: 'create' } | { mode: 'edit'; reminderId: string };
  AmazonImport: undefined;
  EmailIntegration: undefined;
};

export type AppStackScreenProps<T extends keyof AppStackParamList> = NativeStackScreenProps<AppStackParamList, T>;

export type AppStackNavigationProp<T extends keyof AppStackParamList> = NativeStackNavigationProp<AppStackParamList, T>;
