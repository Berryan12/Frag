import * as Location from 'expo-location';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import * as Battery from 'expo-battery';
import * as Clipboard from 'expo-clipboard';

// Modul 5 - Library 1: Location / GPS Access
export const getReconLocation = async () => {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Permission lokasi ditolak oleh perangkat.');
  }

  const location = await Location.getCurrentPositionAsync({});
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  return location;
};

// Modul 5 - Library 2: Document Picker Access
export const pickIntelDocument = async () => {
  const result = await DocumentPicker.getDocumentAsync({
    multiple: false,
  });

  if (result.canceled) {
    return null;
  }

  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  return result.assets[0];
};

// Modul 5 - Library Tambahan 1 (Luar Location/Camera/DocPicker): Haptics
export const triggerTactileFeedback = async () => {
  await Haptics.selectionAsync();
};

// Modul 5 - Library Tambahan 2 (Luar Location/Camera/DocPicker): Battery Status
export const getDevicePowerStatus = async () => {
  const level = await Battery.getBatteryLevelAsync();
  const state = await Battery.getBatteryStateAsync();
  const lowPower = await Battery.isLowPowerModeEnabledAsync();

  const percentage = level >= 0 ? Math.round(level * 100) : null;
  let stateLabel = 'Unknown';
  if (state === Battery.BatteryState.CHARGING) stateLabel = 'Charging';
  else if (state === Battery.BatteryState.FULL) stateLabel = 'Full';
  else if (state === Battery.BatteryState.UNPLUGGED) stateLabel = 'Unplugged';

  return {
    percentage,
    stateLabel,
    lowPower,
  };
};

// Modul 5 - Library Tambahan 3 (Luar Location/Camera/DocPicker): Clipboard
export const copyTacticalText = async (text: string) => {
  await Clipboard.setStringAsync(text);
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};