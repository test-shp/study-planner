// notifications.js
// Handles asking for notification permission, and scheduling a local
// notification for when a Pomodoro session ends — so you get alerted
// even if you've put the phone down or switched apps.

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// This tells the app how to behave when a notification arrives while
// the app is open (show an alert + play a sound).
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForNotifications() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Notification permission not granted — alerts will be skipped.');
    return;
  }

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
}

// Schedules a notification to fire after `secondsFromNow` seconds —
// used when you start a Pomodoro session, so it fires right when the
// timer would hit zero.
export async function scheduleSessionEndNotification(secondsFromNow) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Session complete',
        body: 'Time to take a break — nice work!',
      },
      trigger: { seconds: secondsFromNow },
    });
  } catch (err) {
    console.error('Failed to schedule notification', err);
  }
}
