import notifee, {
  AndroidImportance,
  AuthorizationStatus,
} from '@notifee/react-native';

export async function showLocalNotification(
  title: string,
  body: string,
): Promise<string> {
  const settings = await notifee.requestPermission();
  if (settings.authorizationStatus < AuthorizationStatus.AUTHORIZED) {
    throw new Error(
      'Notification permission was not granted. You can enable it in Settings.',
    );
  }
  const channelId = await notifee.createChannel({
    id: 'general',
    name: 'General',
    importance: AndroidImportance.DEFAULT,
  });
  return notifee.displayNotification({
    title,
    body,
    android: {
      channelId,
      smallIcon: 'ic_notification',
      pressAction: { id: 'default' },
    },
  });
}
