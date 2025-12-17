import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppStackScreenProps } from '../navigation/types';
import { ReturnReminderDraft, ReturnReminder } from '../types/returnReminder';
import { colors } from '../theme/colors';
import { useReturnRemindersContext } from '../context/ReturnRemindersContext';

export const ReminderFormScreen: React.FC<AppStackScreenProps<'ReminderForm'>> = ({ navigation, route }) => {
  const { reminders, createReminder, updateReminder } = useReturnRemindersContext();

  const existingReminder = useMemo<ReturnReminder | undefined>(() => {
    if (route.params.mode === 'edit') {
      const { reminderId } = route.params;
      return reminders.find((item) => item.id === reminderId);
    }
    return undefined;
  }, [reminders, route.params]);

  const [draft, setDraft] = useState<ReturnReminderDraft>(() =>
    existingReminder
      ? {
          id: existingReminder.id,
          itemName: existingReminder.itemName,
          retailer: existingReminder.retailer,
          orderNumber: existingReminder.orderNumber,
          purchaseDate: existingReminder.purchaseDate,
          returnDeadline: existingReminder.returnDeadline,
          trackingNumber: existingReminder.trackingNumber,
          qrCodeData: existingReminder.qrCodeData,
          shippingLabelUrl: existingReminder.shippingLabelUrl,
          notes: existingReminder.notes,
          status: existingReminder.status,
        }
      : {
          itemName: '',
          retailer: 'Amazon',
          orderNumber: undefined,
          purchaseDate: new Date().toISOString(),
          returnDeadline: new Date().toISOString(),
          trackingNumber: undefined,
          qrCodeData: undefined,
          shippingLabelUrl: undefined,
          notes: undefined,
        },
  );

  useEffect(() => {
    if (route.params.mode === 'edit' && !existingReminder) {
      Alert.alert('Reminder unavailable', 'We could not find this reminder.');
      navigation.goBack();
    }
  }, [existingReminder, navigation, route.params.mode]);

  const handleSubmit = async () => {
    if (!draft.itemName.trim()) {
      Alert.alert('Add item name', 'Please provide the item you want to return.');
      return;
    }

    if (!draft.returnDeadline) {
      Alert.alert('Add deadline', 'Please enter a return deadline.');
      return;
    }

    if (route.params.mode === 'edit') {
      await updateReminder(draft);
    } else {
      await createReminder(draft);
    }

    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>{route.params.mode === 'edit' ? 'Update reminder' : 'New reminder'}</Text>
        <InputField
          label="Item name"
          value={draft.itemName}
          placeholder="Amazon Echo Dot"
          onChangeText={(value) => setDraft((prev) => ({ ...prev, itemName: value }))}
        />
        <InputField
          label="Retailer"
          value={draft.retailer}
          placeholder="Amazon"
          onChangeText={(value) => setDraft((prev) => ({ ...prev, retailer: value }))}
        />
        <InputField
          label="Order number"
          value={draft.orderNumber ?? ''}
          placeholder="113-1234567-123456"
          onChangeText={(value) => setDraft((prev) => ({ ...prev, orderNumber: value || undefined }))}
        />
        <InputField
          label="Purchase date"
          value={draft.purchaseDate}
          placeholder="2025-12-01"
          onChangeText={(value) => setDraft((prev) => ({ ...prev, purchaseDate: value }))}
        />
        <InputField
          label="Return deadline"
          value={draft.returnDeadline}
          placeholder="2026-01-15"
          onChangeText={(value) => setDraft((prev) => ({ ...prev, returnDeadline: value }))}
        />
        <InputField
          label="Tracking number"
          value={draft.trackingNumber ?? ''}
          placeholder="1Z 999 AA1 01 2345 6784"
          onChangeText={(value) => setDraft((prev) => ({ ...prev, trackingNumber: value || undefined }))}
        />
        <InputField
          label="Shipping label URL"
          value={draft.shippingLabelUrl ?? ''}
          placeholder="https://..."
          onChangeText={(value) => setDraft((prev) => ({ ...prev, shippingLabelUrl: value || undefined }))}
        />
        <InputField
          label="QR code reference"
          value={draft.qrCodeData ?? ''}
          placeholder="QR-ABC123"
          onChangeText={(value) => setDraft((prev) => ({ ...prev, qrCodeData: value || undefined }))}
        />
        <InputField
          label="Notes"
          value={draft.notes ?? ''}
          placeholder="Drop off at UPS before work"
          multiline
          onChangeText={(value) => setDraft((prev) => ({ ...prev, notes: value || undefined }))}
        />

        <Pressable style={styles.submitContainer} onPress={handleSubmit}>
          <Text style={styles.submit}>{route.params.mode === 'edit' ? 'Save changes' : 'Create reminder'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

interface InputFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
}

const InputField: React.FC<InputFieldProps> = ({ label, value, onChangeText, placeholder, multiline }) => {
  return (
    <View style={styles.inputContainer}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, multiline ? styles.multiline : null]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        multiline={multiline}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: 20,
    gap: 16,
  },
  heading: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  multiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  submitContainer: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
  },
  submit: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 16,
  },
});
