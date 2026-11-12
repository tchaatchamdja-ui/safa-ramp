// Boîte de confirmation native (Alert) ; repli sur window.confirm pour l'aperçu web
import { Alert, Platform } from 'react-native';

export function confirm(title: string, message: string, okLabel: string, onOk: () => void, destructive = false) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(message ? `${title}\n\n${message}` : title)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: okLabel, style: destructive ? 'destructive' : 'default', onPress: onOk }
  ]);
}
