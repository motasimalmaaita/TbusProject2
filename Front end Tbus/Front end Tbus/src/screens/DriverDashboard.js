// src/screens/DriverDashboard.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

// Trips API (موجود عندك)
import { editTrip, getAllTrips, pickTripId } from "../api/trip.service";

// LostItems API (مفترض موجود عندك)
import { getAllLostItems } from "../api/lostItem.service";

function showAlert(title, message) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

const normalizeStatus = (s) => String(s ?? "").trim().toLowerCase();

const pickScheduleTime = (x) =>
  x?.scheduleTime ??
  x?.ScheduleTime ??
  x?.tripTime ??
  x?.TripTime ??
  x?.time ??
  x?.Time ??
  "-";

const pickBusId = (x) =>
  x?.busId ??
  x?.BusId ??
  x?.busID ??
  x?.BusID ??
  x?.busNumber ??
  x?.BusNumber ??
  x?.busNo ??
  x?.BusNo ??
  "";

const pickDriverId = (x) =>
  x?.driverId ?? x?.DriverId ?? x?.driverID ?? x?.DriverID ?? "";

const pickLostId = (x) =>
  x?.itemId ??
  x?.ItemId ??
  x?.lostItemId ??
  x?.LostItemId ??
  x?.id ??
  x?.Id ??
  "";

const pickLostBus = (x) =>
  x?.busId ??
  x?.BusId ??
  x?.busNumber ??
  x?.BusNumber ??
  x?.busNo ??
  x?.BusNo ??
  x?.tripBusId ??
  x?.TripBusId ??
  "";

// لو البلاغ مخزن كنص Description مثل: "Bus:12 | Phone:..."
const parseBusFromDescription = (desc) => {
  const s = String(desc ?? "");
  const m =
    s.match(/bus\s*[:=]\s*(\d+)/i) ||
    s.match(/busid\s*[:=]\s*(\d+)/i) ||
    s.match(/باص\s*[:=]\s*(\d+)/i);
  return m?.[1] ?? "";
};

async function getStoredUser() {
  try {
    const raw = await AsyncStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function DriverDashboard({ navigation }) {
  const { language } = useLanguage();
  const t = (ar, en) => (language === "ar" ? ar : en);

  const [tab, setTab] = useState("trips"); // trips | lost
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [me, setMe] = useState(null);
  const [driverId, setDriverId] = useState(null);

  const [trips, setTrips] = useState([]);
  const [lostItems, setLostItems] = useState([]);

  const [startingTripKey, setStartingTripKey] = useState(""); // لمنع تكرار الضغط

  // ===== Load driver info (id) =====
  useEffect(() => {
    (async () => {
      const u = await getStoredUser();
      setMe(u);

      const id =
        u?.driverId ??
        u?.DriverId ??
        u?.id ??
        u?.Id ??
        u?.userId ??
        u?.UserId ??
        null;

      // لو ما عرفناه من user، نتركه null (بس غالباً عندك)
      setDriverId(id != null ? String(id) : null);
    })();
  }, []);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);

      const allTrips = await getAllTrips();
      const listTrips = Array.isArray(allTrips) ? allTrips : [];

      setTrips(listTrips);

      // lost items
      let allLost = [];
      try {
        const li = await getAllLostItems();
        allLost = Array.isArray(li) ? li : Array.isArray(li?.data) ? li.data : [];
      } catch (e) {
        // إذا endpoint غير جاهز، ما نكسر الشاشة
        allLost = [];
      }
      setLostItems(allLost);
    } catch (e) {
      showAlert(t("خطأ", "Error"), e.message);
    } finally {
      setLoading(false);
    }
  }, [language]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await loadAll();
    } finally {
      setRefreshing(false);
    }
  }, [loadAll]);

  // ===== Filter driver trips =====
  const myTrips = useMemo(() => {
    if (!driverId) return [];
    return (trips || []).filter((x) => String(pickDriverId(x)) === String(driverId));
  }, [trips, driverId]);

  const myBusIds = useMemo(() => {
    const set = new Set();
    for (const tr of myTrips) {
      const b = String(pickBusId(tr) ?? "").trim();
      if (b) set.add(b);
    }
    return set;
  }, [myTrips]);

  // ===== Stats =====
  const stats = useMemo(() => {
    let scheduled = 0,
      running = 0,
      completed = 0,
      cancelled = 0;

    for (const x of myTrips) {
      const s = normalizeStatus(x?.status ?? x?.Status);
      if (s.includes("cancel")) cancelled++;
      else if (s.includes("complete") || s === "done") completed++;
      else if (s.includes("run") || s.includes("progress") || s.includes("execut")) running++;
      else scheduled++;
    }

    return {
      total: myTrips.length,
      scheduled,
      running,
      completed,
      cancelled,
    };
  }, [myTrips]);

  // ===== Lost items: only related to driver's buses =====
  const myLostItems = useMemo(() => {
    if (!myBusIds || myBusIds.size === 0) return [];
    return (lostItems || []).filter((x) => {
      const bus =
        String(pickLostBus(x) ?? "").trim() ||
        parseBusFromDescription(x?.description ?? x?.Description);
      if (!bus) return false;
      return myBusIds.has(String(bus));
    });
  }, [lostItems, myBusIds]);

  // ===== GPS + Start Trip =====
  const requestGpsAndGetLocation = async () => {
    // Web fallback
    if (Platform.OS === "web") {
      return await new Promise((resolve, reject) => {
        if (!navigator?.geolocation) return reject(new Error("Geolocation not supported"));
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve(pos?.coords),
          (err) => reject(err),
          { enableHighAccuracy: true, timeout: 15000 }
        );
      });
    }

    // Expo (recommended)
    try {
      const Location = require("expo-location");
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        throw new Error(
          t("تم رفض صلاحية الموقع", "Location permission denied")
        );
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      return pos?.coords;
    } catch (e) {
      // إذا expo-location مش مركب
      throw new Error(
        t(
          "ميزة GPS غير جاهزة. ثبّتي expo-location أو فعّلي geolocation.",
          "GPS not ready. Install expo-location or enable geolocation."
        )
      );
    }
  };

  const startTrip = async (trip) => {
    const tripId = pickTripId(trip);
    const busId = pickBusId(trip);

    const key = `${tripId}-${busId}`;
    if (startingTripKey === key) return;

    try {
      setStartingTripKey(key);

      // 1) GPS
      const coords = await requestGpsAndGetLocation();

      // 2) Update status (لو الـ API بدعم)
      // نحافظ على نفس payload الحالي بدون ما نخرب
      const payload = {
        ...trip,
        id: tripId, // دعم قديم
        tripId: tripId,
        busId: String(busId ?? trip?.busId ?? trip?.BusId ?? ""),
        driverId: String(driverId ?? trip?.driverId ?? trip?.DriverId ?? ""),
        tripTime: String(pickScheduleTime(trip) ?? ""),
        status: "InProgress", // جرّبي: "Running" إذا الباك متوقعها
      };

      try {
        await editTrip(payload);
      } catch (e) {
        // إذا ما في endpoint للتعديل/الستاتس، على الأقل GPS جاهز
      }

      showAlert(
        t("تم", "Done"),
        t(
          `بدأت الرحلة ✅\nالموقع: ${coords?.latitude?.toFixed?.(6) ?? ""}, ${coords?.longitude?.toFixed?.(6) ?? ""}`,
          `Trip started ✅\nLocation: ${coords?.latitude ?? ""}, ${coords?.longitude ?? ""}`
        )
      );

      await loadAll();
    } catch (e) {
      showAlert(t("خطأ", "Error"), e.message || String(e));
    } finally {
      setStartingTripKey("");
    }
  };

  const HeaderTabs = () => (
    <View style={styles.tabsRow}>
      <TouchableOpacity
        onPress={() => setTab("trips")}
        style={[styles.tabBtn, tab === "trips" && styles.tabBtnActive]}
      >
        <Text style={[styles.tabText, tab === "trips" && styles.tabTextActive]}>
          {t("الرحلات", "Trips")}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => setTab("lost")}
        style={[styles.tabBtn, tab === "lost" && styles.tabBtnActive]}
      >
        <Text style={[styles.tabText, tab === "lost" && styles.tabTextActive]}>
          {t("بلاغات المفقودات", "Lost Reports")}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator />
        <Text style={{ marginTop: 8, color: "#666" }}>{t("جاري التحميل...", "Loading...")}</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.headerRow}>
        <Text style={styles.title}>{t("لوحة تحكم السائق", "Driver Dashboard")}</Text>
        <Text style={styles.subTitle}>
          {t("عرض الرحلات وبلاغات المفقودات", "Trips & lost reports")}
        </Text>
      </View>

      <HeaderTabs />

      {/* ===== Stats (مختصر) ===== */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.total}</Text>
          <Text style={styles.statLabel}>{t("إجمالي", "Total")}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.scheduled}</Text>
          <Text style={styles.statLabel}>{t("مجدولة", "Scheduled")}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.running}</Text>
          <Text style={styles.statLabel}>{t("قيد التنفيذ", "Running")}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNum}>{stats.completed}</Text>
          <Text style={styles.statLabel}>{t("مكتملة", "Completed")}</Text>
        </View>
      </View>

      {/* ===== TAB: Trips ===== */}
      {tab === "trips" && (
        <>
          {driverId ? (
            myTrips.length === 0 ? (
              <Text style={styles.emptyText}>
                {t("لا يوجد رحلات للسائق حالياً", "No trips for this driver")}
              </Text>
            ) : (
              myTrips.map((tr, idx) => {
                const id = pickTripId(tr);
                const time = pickScheduleTime(tr);
                const status = tr?.status ?? tr?.Status ?? "-";
                const busId = pickBusId(tr) || "-";

                const s = normalizeStatus(status);
                const canStart =
                  !s.includes("cancel") && !s.includes("complete") && !s.includes("done");

                const key = `${id || idx}-${busId}-${String(time || "")}`;

                return (
                  <View key={key} style={styles.card}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardTitle}>
                        {t("رحلة", "Trip")} #{id || "-"}
                      </Text>

                      <Text style={styles.meta}>
                        {t("رقم الباص:", "Bus:")} {String(busId)}
                      </Text>

                      <Text style={styles.meta}>
                        {t("الوقت:", "Time:")} {String(time)}
                      </Text>

                      <Text style={styles.meta}>
                        {t("الحالة:", "Status:")} {String(status)}
                      </Text>
                    </View>

                    <View style={styles.rightCol}>
                      <TouchableOpacity
                        style={[
                          styles.startBtn,
                          !canStart && { opacity: 0.5 },
                          startingTripKey === `${id}-${busId}` && { opacity: 0.7 },
                        ]}
                        disabled={!canStart || startingTripKey === `${id}-${busId}`}
                        onPress={() => startTrip(tr)}
                      >
                        <Text style={styles.startBtnText}>
                          {startingTripKey === `${id}-${busId}`
                            ? t("جاري البدء...", "Starting...")
                            : t("بدء الرحلة", "Start")}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )
          ) : (
            <Text style={styles.emptyText}>
              {t(
                "لم يتم العثور على DriverId في بيانات الحساب. تأكدي أن login يرجّع driverId.",
                "DriverId missing in user data. Ensure login returns driverId."
              )}
            </Text>
          )}
        </>
      )}

      {/* ===== TAB: Lost Reports ===== */}
      {tab === "lost" && (
        <>
          {myBusIds.size === 0 ? (
            <Text style={styles.emptyText}>
              {t(
                "لا يمكن فلترة بلاغات المفقودات لأن BusId غير واضح من رحلات السائق.",
                "Can't filter lost reports because busId isn't available from driver trips."
              )}
            </Text>
          ) : myLostItems.length === 0 ? (
            <Text style={styles.emptyText}>
              {t("لا يوجد بلاغات مفقودات تخص باصاتك", "No lost reports for your buses")}
            </Text>
          ) : (
            myLostItems.map((x, idx) => {
              const id = pickLostId(x) || idx;
              const itemName = x?.itemName ?? x?.ItemName ?? x?.name ?? x?.Name ?? "-";
              const desc = x?.description ?? x?.Description ?? "";
              const bus =
                String(pickLostBus(x) ?? "").trim() ||
                parseBusFromDescription(desc) ||
                "-";
              const date = x?.lostDate ?? x?.LostDate ?? x?.date ?? x?.Date ?? "";

              return (
                <View key={String(id)} style={styles.card}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>
                      {t("بلاغ", "Report")} #{String(id)}
                    </Text>
                    <Text style={styles.meta}>
                      {t("رقم الباص:", "Bus:")} {String(bus)}
                    </Text>
                    <Text style={styles.meta}>
                      {t("الشيء:", "Item:")} {String(itemName)}
                    </Text>
                    {!!date && (
                      <Text style={styles.meta}>
                        {t("التاريخ:", "Date:")} {String(date)}
                      </Text>
                    )}
                    {!!desc && (
                      <Text style={[styles.meta, { marginTop: 6 }]}>
                        {t("الوصف:", "Desc:")} {String(desc)}
                      </Text>
                    )}
                  </View>

                  {/* قراءة فقط - بدون أزرار */}
                </View>
              );
            })
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f6fb" },
  content: { padding: 14, paddingBottom: 40 },

  headerRow: { marginBottom: 10, alignItems: "flex-end" },
  title: { fontSize: 20, fontWeight: "800", color: "#111" },
  subTitle: { marginTop: 4, color: "#666", fontSize: 12 },

  tabsRow: { flexDirection: "row", gap: 10, marginVertical: 10 },
  tabBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dbe4f0",
    alignItems: "center",
  },
  tabBtnActive: {
    backgroundColor: colors.primary ?? "#4a77c6",
    borderColor: colors.primary ?? "#4a77c6",
  },
  tabText: { color: "#222", fontWeight: "800" },
  tabTextActive: { color: "#fff" },

  statsRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#dbe4f0",
    paddingVertical: 12,
    alignItems: "center",
  },
  statNum: { fontSize: 18, fontWeight: "900", color: "#2b5fb8" },
  statLabel: { marginTop: 2, color: "#666", fontSize: 12 },

  emptyText: { textAlign: "center", marginTop: 20, color: "#777" },

  card: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#dbe4f0",
    padding: 12,
    marginBottom: 10,
  },
  cardTitle: { fontWeight: "900", color: "#111", marginBottom: 6 },
  meta: { color: "#444", fontSize: 12, marginBottom: 2, textAlign: "right" },

  rightCol: { justifyContent: "center" },

  startBtn: {
    backgroundColor: "#16a34a", // أخضر
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
    minWidth: 120,
  },
  startBtnText: { color: "#fff", fontWeight: "900" },
});
