// src/screens/BusScheduleScreen.js
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useNavigation } from "@react-navigation/native";
import { getAllTrips, pickTripId } from "../api/trip.service";
import { getUserById } from "../api/user.service"; // ✅ NEW
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

const formatDateTime = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleString();
};

const norm = (s) => String(s || "").trim().toLowerCase();
const isScheduled = (s) => norm(s).includes("sched"); // Scheduled

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const normalizeTrip = (t) => {
  const tripId = pickTripId(t);
  return {
    tripId,
    scheduleTime: String(t?.scheduleTime ?? t?.ScheduleTime ?? ""),
    status: String(t?.status ?? t?.Status ?? ""),
    busId: toInt(t?.busId ?? t?.BusId ?? 0),
    driverId: toInt(t?.driverId ?? t?.DriverId ?? 0),

    // لو الباك اند رجّع اسماء مستقبلاً
    driverName: String(t?.driverName ?? t?.DriverName ?? ""),
    busNumber: String(t?.busNumber ?? t?.BusNumber ?? ""),
  };
};

export default function BusScheduleScreen() {
  const { language } = useLanguage();
  const navigation = useNavigation();

  const t = useMemo(() => {
    const ar = language === "ar";
    return {
      title: ar ? "جدول الرحلات" : "Trips Schedule",
      loading: ar ? "جاري التحميل..." : "Loading...",
      error: ar ? "حدث خطأ أثناء تحميل الرحلات" : "Failed to load trips",
      noTrips: ar ? "لا توجد رحلات مجدولة" : "No scheduled trips",
      retry: ar ? "إعادة المحاولة" : "Retry",

      time: ar ? "الوقت" : "Time",
      driver: ar ? "السائق" : "Driver",
      bus: ar ? "الباص" : "Bus",
      tapHint: ar ? "اضغطي على الرحلة لحجز مقعد" : "Tap a trip to reserve a seat",

      driverFallback: (id) => (ar ? `السائق رقم: ${id}` : `Driver #${id}`),
      busFallback: (id) => (ar ? `باص رقم: ${id}` : `Bus #${id}`),
      open: ar ? "احجز" : "Reserve",
    };
  }, [language]);

  const [trips, setTrips] = useState([]);
  const [driverNames, setDriverNames] = useState({}); // ✅ { [driverId]: "Driver One" }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAllTrips = async () => {
    try {
      setError("");
      setLoading(true);

      const data = await getAllTrips();
      const arr = Array.isArray(data) ? data.map(normalizeTrip) : [];
      setTrips(arr);

      // ✅ اجلب أسماء السائقين (مرة واحدة)
      const ids = Array.from(
        new Set(arr.map((x) => toInt(x.driverId)).filter((id) => id > 0))
      );

      if (ids.length === 0) {
        setDriverNames({});
      } else {
        // ✅ لا نخلي الشاشة توقف إذا واحد فشل
        const results = await Promise.all(
          ids.map(async (id) => {
            try {
              const u = await getUserById(id);
              const name = String(u?.name ?? u?.Name ?? "").trim();
              return [id, name || ""];
            } catch {
              return [id, ""];
            }
          })
        );

        const map = {};
        for (const [id, name] of results) {
          if (name) map[id] = name;
        }
        setDriverNames(map);
      }
    } catch (e) {
      setError(e?.message || t.error);
      setTrips([]);
      setDriverNames({});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllTrips();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scheduledTrips = useMemo(() => {
    let arr = trips.filter((x) => isScheduled(x.status));
    arr.sort((a, b) => new Date(a.scheduleTime) - new Date(b.scheduleTime));
    return arr;
  }, [trips]);

  const openSeatReservation = (trip) => {
    const driverId = toInt(trip.driverId);
    const driverName =
      String(trip.driverName ?? "").trim() ||
      String(driverNames?.[driverId] ?? "").trim();

    // ✅ مرّر اسم السائق للصفحة الثانية كمان
    navigation.navigate("SeatReservation", {
      selectedTrip: { ...trip, driverName },
    });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.title}>{t.title}</Text>
      <Text style={styles.subtitle}>{t.tapHint}</Text>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" />
          <Text style={styles.muted}>{t.loading}</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorTitle}>Error</Text>
          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity style={styles.retryBtn} onPress={loadAllTrips}>
            <Text style={styles.retryText}>{t.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : scheduledTrips.length === 0 ? (
        <Text style={styles.muted}>{t.noTrips}</Text>
      ) : (
        scheduledTrips.map((trip, idx) => {
          const busLabel = trip.busNumber?.trim()
            ? trip.busNumber
            : t.busFallback(trip.busId || "-");

          const dId = toInt(trip.driverId);
          const driverLabel =
            (trip.driverName?.trim() ? trip.driverName : "") ||
            (driverNames?.[dId] ? driverNames[dId] : "") ||
            t.driverFallback(dId || "-");

          return (
            <TouchableOpacity
              key={`${trip.tripId || idx}-${trip.scheduleTime}-${trip.busId}`}
              style={styles.card}
              onPress={() => openSeatReservation(trip)}
              activeOpacity={0.85}
            >
              <View style={styles.cardTopRow}>
                <Text style={styles.cardTitle}>{busLabel}</Text>
                <View style={styles.reservePill}>
                  <Text style={styles.reservePillText}>{t.open}</Text>
                </View>
              </View>

              <Text style={styles.cardLine}>
                🕒 {t.time}:{" "}
                <Text style={styles.cardBold}>
                  {formatDateTime(trip.scheduleTime)}
                </Text>
              </Text>

              <Text style={styles.cardLine}>
                👤 {t.driver}:{" "}
                <Text style={styles.cardBold}>{driverLabel}</Text>
              </Text>
            </TouchableOpacity>
          );
        })
      )}

      <View style={{ height: 18 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  title: {
    fontSize: 22,
    fontWeight: "900",
    marginBottom: 6,
    color: colors.text,
  },
  subtitle: { fontSize: 13, color: colors.muted, marginBottom: 12 },

  center: { alignItems: "center", padding: 16 },
  muted: { marginTop: 8, color: colors.muted },

  errorTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "crimson",
    marginBottom: 6,
  },
  errorText: { color: "crimson", textAlign: "center" },

  retryBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryText: { color: "#fff", fontWeight: "900" },

  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.muted,
  },

  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: { fontSize: 15, fontWeight: "900", color: colors.text },

  reservePill: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  reservePillText: { color: "#fff", fontWeight: "900", fontSize: 12 },

  cardLine: { marginTop: 8, fontSize: 13, color: colors.text },
  cardBold: { fontWeight: "900", color: colors.text },
});
