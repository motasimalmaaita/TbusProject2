// src/services/localNotifications.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

// عرض الإشعار وهو مفتوح
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const KEY_PREFIX = "driver_trip_reminders";
const MINUTES_BEFORE = 15;

const pad2 = (n) => String(n).padStart(2, "0");
const dateKey = (d) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

const safeParse = (x) => {
  try {
    return JSON.parse(x);
  } catch {
    return null;
  }
};

export async function ensureNotificationPermission() {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

function buildTripDate(trip) {
  // trip.date = "YYYY-MM-DD" و trip.time = "HH:mm"
  const d = trip?.date;
  const t = (trip?.time || "00:00").slice(0, 5);
  if (!d) return null;

  const dt = new Date(`${d}T${t}:00`);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

async function saveScheduledIds(storageKey, ids) {
  await AsyncStorage.setItem(storageKey, JSON.stringify(ids || []));
}

async function loadScheduledIds(storageKey) {
  const raw = await AsyncStorage.getItem(storageKey);
  const parsed = safeParse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export async function cancelScheduledReminderIds(storageKey) {
  const ids = await loadScheduledIds(storageKey);
  for (const id of ids) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {}
  }
  await saveScheduledIds(storageKey, []);
}

export async function scheduleDriverTripReminders({
  driverId,
  trips,
  language = "ar",
}) {
  const ok = await ensureNotificationPermission();
  if (!ok) return { ok: false, reason: "permission_denied" };

  const now = new Date();
  const today = dateKey(now);

  const storageKey = `${KEY_PREFIX}:${driverId}:${today}`;

  // امسح القديم (عشان زر اليدوي يعمل refresh صح)
  await cancelScheduledReminderIds(storageKey);

  const list = Array.isArray(trips) ? trips : [];

  // فقط رحلات اليوم Not Started (ومش ملغاة)
  const todayTrips = list.filter((t) => {
    const tDate = t?.date || "";
    return (
      tDate === today &&
      t?.status === "Not Started" &&
      t?.status !== "Cancelled"
    );
  });

  const scheduledIds = [];

  for (const trip of todayTrips) {
    const tripDT = buildTripDate(trip);
    if (!tripDT) continue;

    const fireDate = new Date(tripDT.getTime() - MINUTES_BEFORE * 60 * 1000);

    // إذا وقت التذكير راح (صار بالماضي) ما بنجدول
    if (fireDate.getTime() <= now.getTime()) continue;

    const tripId = String(trip?.tripId || trip?.id || "");
    const route = trip?.route || trip?.busNumber || "";

    const title =
      language === "ar" ? "تذكير بالرحلة" : "Trip Reminder";
    const body =
      language === "ar"
        ? `بعد ${MINUTES_BEFORE} دقيقة رحلتك: ${route} (${trip?.time || ""})`
        : `In ${MINUTES_BEFORE} minutes: ${route} (${trip?.time || ""})`;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { tripId },
      },
      trigger: fireDate,
    });

    scheduledIds.push(id);
  }

  await saveScheduledIds(storageKey, scheduledIds);

  return { ok: true, count: scheduledIds.length };
}

// Auto مرة واحدة يوميًا
export async function autoScheduleOncePerDay({
  driverId,
  trips,
  language = "ar",
}) {
  const now = new Date();
  const today = dateKey(now);
  const markerKey = `${KEY_PREFIX}:AUTO:${driverId}:${today}`;

  const already = await AsyncStorage.getItem(markerKey);
  if (already === "1") {
    return { ok: true, skipped: true };
  }

  const res = await scheduleDriverTripReminders({ driverId, trips, language });

  // حتى لو ما في رحلات، نعتبره تم (عشان ما يعيد كل فتح)
  await AsyncStorage.setItem(markerKey, "1");

  return { ...res, skipped: false };
}
