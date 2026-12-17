
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermission() {
  const { status: existingStatus } =
    await Notifications.getPermissionsAsync();

  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } =
      await Notifications.requestPermissionsAsync();

    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return false;
  }

 if (Platform.OS === 'android') {
  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Tutoring Reminders',
      importance: Notifications.AndroidImportance.HIGH,
    });
  } catch (error) {
    console.log('Notification channel warning:', error);
  }
}
  return true;
}

export async function scheduleTutorReminder(
  subject: string,
  day: string,
  startTime: string
) {
  try {
    const hasPermission =
      await requestNotificationPermission();

    if (!hasPermission) {
      return false;
    }

    const days: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };

    const targetDay = days[day];

    if (targetDay === undefined) {
      return false;
    }

    const [hours, minutes] = startTime.split(':').map(Number);

    if (
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes) ||
      hours < 0 ||
      hours > 23 ||
      minutes < 0 ||
      minutes > 59
    ) {
      return false;
    }

    const now = new Date();
    const sessionDate = new Date(now);

    const daysUntil =
      (targetDay - now.getDay() + 7) % 7;

    sessionDate.setDate(now.getDate() + daysUntil);
    sessionDate.setHours(hours, minutes, 0, 0);

    const reminderDate = new Date(
      sessionDate.getTime() - 15 * 60 * 1000
    );

    if (reminderDate <= now) {
      sessionDate.setDate(sessionDate.getDate() + 7);

      reminderDate.setTime(
        sessionDate.getTime() - 15 * 60 * 1000
      );
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'TutorHub Reminder 📚',
        body: `${subject} starts in 15 minutes!`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderDate,
      },
    });

    const scheduled =
      await Notifications.getAllScheduledNotificationsAsync();

    console.log('SCHEDULED REMINDERS:', scheduled);

    return true;
  } catch (error) {
    console.log('Notification scheduling error:', error);
    return false;
  }
}

export async function checkScheduledReminders() {
  const notifications =
    await Notifications.getAllScheduledNotificationsAsync();

  console.log('SCHEDULED REMINDERS:', notifications);

  return notifications;
}
