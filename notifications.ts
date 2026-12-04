import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { PersonalAlarm, Task } from '../types';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** Minutos de antelación con los que avisan las tareas con alarma. */
export const TASK_ALARM_MINUTES_BEFORE = 10;

export async function ensurePermission() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('alarmas', {
      name: 'Alarmas de tareas',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 400, 200, 400],
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

function shift(time: string, minutesBefore: number) {
  const [h, m] = time.split(':').map(Number);
  let total = h * 60 + m - minutesBefore;
  let dayShift = 0;
  if (total < 0) {
    total += 24 * 60;
    dayShift = -1;
  }
  return { hour: Math.floor(total / 60), minute: total % 60, dayShift };
}

/** Expo usa 1 = domingo ... 7 = sábado; nosotros 0 = lunes ... 6 = domingo. */
function toExpoWeekday(idx: number) {
  return ((idx + 1) % 7) + 1;
}

async function scheduleWeekly(title: string, body: string, days: number[], time: string, before: number, kind: string) {
  const { hour, minute, dayShift } = shift(time, before);
  for (const d of days) {
    const day = (d + dayShift + 7) % 7;
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { kind }, sound: 'default' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: toExpoWeekday(day),
        hour,
        minute,
        channelId: 'alarmas',
      },
    });
  }
}

/**
 * Vuelve a programar todas las alarmas de este móvil:
 * las de las tareas asignadas a mí que tienen alarma, y mis alarmas personales.
 */
export async function rescheduleAll(myTasks: Task[], personal: PersonalAlarm[]) {
  const ok = await ensurePermission();
  if (!ok) return false;
  await Notifications.cancelAllScheduledNotificationsAsync();

  for (const t of myTasks.filter((x) => x.alarm)) {
    const body = `Dentro de ${TASK_ALARM_MINUTES_BEFORE} minutos (${t.time})`;
    if (t.monthDay) {
      const { hour, minute } = shift(t.time, TASK_ALARM_MINUTES_BEFORE);
      try {
        await Notifications.scheduleNotificationAsync({
          content: { title: t.title, body, data: { kind: 'task' }, sound: 'default' },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
            day: t.monthDay,
            hour,
            minute,
            channelId: 'alarmas',
          },
        });
      } catch {
        // Si el móvil no admite alarmas mensuales, no bloqueamos el resto.
      }
    } else if (t.onceDate) {
      const [y, mo, d] = t.onceDate.split('-').map(Number);
      const [h, mi] = t.time.split(':').map(Number);
      const when = new Date(y, mo - 1, d, h, mi - TASK_ALARM_MINUTES_BEFORE);
      if (when.getTime() > Date.now()) {
        await Notifications.scheduleNotificationAsync({
          content: { title: t.title, body, data: { kind: 'task' }, sound: 'default' },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'alarmas' },
        });
      }
    } else {
      await scheduleWeekly(t.title, body, t.days, t.time, TASK_ALARM_MINUTES_BEFORE, 'task');
    }
  }

  for (const a of personal.filter((x) => x.on)) {
    await scheduleWeekly(a.title, `Son las ${a.time}`, a.days, a.time, 0, 'personal');
  }
  return true;
}
