// src/screens/BusTrackingScreen.js
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { WebView } from "react-native-webview";

import { getAllBuses, getBusById } from "../api/bus.service";
import { getBusLocation } from "../api/tracking.service";
import { getAllTrips } from "../api/trip.service";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

// Google Maps API Key - يجب استبداله بمفتاحك الخاص
const GOOGLE_MAPS_API_KEY = "YOUR_GOOGLE_MAPS_API_KEY"; // ⚠️ استبدل هذا بمفتاحك

// ---------------------
// Helpers
// ---------------------
const asArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.items)) return res.items;
  if (Array.isArray(res?.Data)) return res.Data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.Result)) return res.Result;
  return [];
};

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const pickBusId = (b) =>
  toInt(b?.busId ?? b?.BusId ?? b?.id ?? b?.Id ?? b?.busID ?? b?.BusID ?? 0);

function uniq(arr) {
  return Array.from(new Set(arr.filter(Boolean)));
}

// تطبيع بيانات الباص حتى تكون ثابتة بالشاشة
function normalizeBus(x) {
  return {
    id: pickBusId(x),
    busNumber: String(x?.busNumber ?? x?.BusNumber ?? x?.bus_number ?? x?.Bus_Number ?? "").trim(),
    route: String(x?.route ?? x?.Route ?? "").trim(),
    currentLocation: String(x?.currentLocation ?? x?.CurrentLocation ?? "").trim(),
    capacity: x?.capacity ?? x?.Capacity ?? null,
    availableSeats: x?.availableSeats ?? x?.AvailableSeats ?? null,
  };
}

export default function BusTrackingScreen() {
  const { language } = useLanguage();

  const [refreshing, setRefreshing] = useState(false);

  const [buses, setBuses] = useState([]);
  const [loadingBuses, setLoadingBuses] = useState(true);
  const [busesError, setBusesError] = useState("");

  const [selectedBusId, setSelectedBusId] = useState(null);
  const [busLocation, setBusLocation] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);

  // =========================
  // ✅ Load buses (student-safe)
  // - نحاول GetAllBuse (للأدمن)
  // - إذا 403/Forbidden: fallback من trips -> busIds -> GetBuseById
  // =========================
  const loadBuses = async () => {
    setLoadingBuses(true);
    setBusesError("");

    // 1) Try Admin endpoint
    try {
      const data = await getAllBuses();
      const list = asArray(data);

      const normalized = list
        .map(normalizeBus)
        .filter((x) => x.id);

      setBuses(normalized);
      setLoadingBuses(false);
      return;
    } catch (err) {
      const msg = String(err?.message || "");
      const looksForbidden =
        msg.includes("403") ||
        msg.toLowerCase().includes("forbidden") ||
        msg.includes("صلاحية");

      // لو مش 403 (يعني فشل عام) نعرض الرسالة وما نكمل fallback
      if (!looksForbidden) {
        setBusesError(
          language === "ar"
            ? `فشل تحميل الباصات: ${msg || "خطأ غير معروف"}`
            : `Failed to load buses: ${msg || "Unknown error"}`
        );
        setLoadingBuses(false);
        return;
      }
    }

    // 2) ✅ Student fallback: Trips -> BusIds -> GetBusById
    try {
      const tripsData = await getAllTrips();
      const trips = asArray(tripsData);

      // 🔥 مهم: استخراج busId من trips
      const busIds = uniq(
        trips.map((t) => toInt(t?.busId ?? t?.BusId ?? t?.busID ?? t?.BusID ?? 0))
      );

      if (!busIds.length) {
        setBuses([]);
        setLoadingBuses(false);
        return;
      }

      // جلب تفاصيل الباصات
      const details = await Promise.all(
        busIds.map(async (id) => {
          try {
            const b = await getBusById(id);
            // أحياناً يرجع {id:..} داخل data
            const obj = b?.data ?? b;
            return normalizeBus(obj);
          } catch {
            // لو فشل BusById نرجع أقل شيء ID
            return { id, busNumber: "", route: "", currentLocation: "", capacity: null, availableSeats: null };
          }
        })
      );

      setBuses(details.filter((x) => x?.id));
    } catch (err) {
      const msg = String(err?.message || "");
      setBusesError(
        language === "ar"
          ? `فشل تحميل الباصات (Fallback): ${msg || "خطأ غير معروف"}`
          : `Failed to load buses (Fallback): ${msg || "Unknown error"}`
      );
    } finally {
      setLoadingBuses(false);
    }
  };

  useEffect(() => {
    loadBuses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // =========================
  // ✅ Load bus location (busId)
  // =========================
  const loadBusLocation = async (busId) => {
    try {
      setLoadingLocation(true);
      const location = await getBusLocation(busId);
      setBusLocation(location);
    } catch (error) {
      console.error("Error loading bus location:", error);
      setBusLocation(null);
    } finally {
      setLoadingLocation(false);
    }
  };

  useEffect(() => {
    if (!selectedBusId) return;

    loadBusLocation(selectedBusId);
    const interval = setInterval(() => loadBusLocation(selectedBusId), 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBusId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBuses();
    if (selectedBusId) await loadBusLocation(selectedBusId);
    setTimeout(() => setRefreshing(false), 700);
  };

  const openInGoogleMaps = (lat, lng) => {
    const url = `https://www.google.com/maps?q=${lat},${lng}`;
    Linking.openURL(url).catch(() => {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar" ? "فشل فتح Google Maps" : "Failed to open Google Maps"
      );
    });
  };

  const formatCoordinates = (lat, lng) => {
    if (lat == null || lng == null) return "-";
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return "-";
    return `${nLat.toFixed(6)}, ${nLng.toFixed(6)}`;
  };

  const busTitle = (bus) => {
    const num = String(bus?.busNumber || "").trim();
    if (num) return num;
    return `Bus ${bus?.id}`;
  };

  const statusText = (lat, lng) => {
    const ok = Number.isFinite(Number(lat)) && Number.isFinite(Number(lng));
    return ok ? "On Route" : "Unknown";
  };

  const statusStyle = (s) => (s === "On Route" ? styles.statusActive : null);

  const renderBody = () => {
    if (loadingBuses) {
      return (
        <View style={{ padding: 24 }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={{ marginTop: 12, textAlign: "center", color: colors.muted }}>
            {language === "ar" ? "جاري تحميل الباصات..." : "Loading buses..."}
          </Text>
        </View>
      );
    }

    if (busesError) {
      return (
        <View style={{ padding: 24, alignItems: "center" }}>
          <Text style={{ color: colors.danger, fontWeight: "700", textAlign: "center" }}>
            {busesError}
          </Text>
          <TouchableOpacity style={[styles.trackButton, { marginTop: 14 }]} onPress={loadBuses}>
            <Text style={styles.trackButtonText}>
              {language === "ar" ? "إعادة المحاولة" : "Retry"}
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (!buses.length) {
      return (
        <View style={{ padding: 24, alignItems: "center" }}>
          <Text style={{ color: colors.muted, textAlign: "center" }}>
            {language === "ar" ? "لا يوجد باصات لعرضها حالياً." : "No buses to show right now."}
          </Text>
        </View>
      );
    }

    return buses.map((bus) => {
      const isSelected = selectedBusId === bus.id;

      const lat = isSelected ? busLocation?.latitude : null;
      const lng = isSelected ? busLocation?.longitude : null;

      const status = statusText(lat, lng);

      return (
        <TouchableOpacity
          key={bus.id}
          style={styles.busCard}
          onPress={() => setSelectedBusId(isSelected ? null : bus.id)}
        >
          <View style={styles.busHeader}>
            <View>
              <Text style={styles.busNumber}>{busTitle(bus)}</Text>
              <Text style={styles.route}>{bus.route || "-"}</Text>
            </View>

            <View style={[styles.statusBadge, statusStyle(status)]}>
              <Text style={styles.statusText}>{status}</Text>
            </View>
          </View>

          <View style={styles.busInfo}>
            <View style={styles.infoRow}>
              <Text style={styles.label}>
                {language === "ar" ? "📍 الموقع الحالي:" : "📍 Current Location:"}
              </Text>
              <Text style={styles.value}>
                {bus.currentLocation || (language === "ar" ? "غير محدد" : "N/A")}
              </Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.label}>
                {language === "ar" ? "🪑 المقاعد المتاحة:" : "🪑 Available Seats:"}
              </Text>
              <Text style={[styles.value, styles.eta]}>
                {bus.availableSeats ?? "-"}
              </Text>
            </View>

            {isSelected && (
              <View style={styles.infoRow}>
                <Text style={styles.label}>
                  {language === "ar" ? "📌 إحداثيات:" : "📌 Coordinates:"}
                </Text>
                <Text style={styles.value}>{formatCoordinates(lat, lng)}</Text>
              </View>
            )}
          </View>

          {isSelected && (
            <View style={styles.mapContainer}>
              {loadingLocation ? (
                <View style={styles.mapLoading}>
                  <ActivityIndicator size="large" color={colors.primary} />
                  <Text style={styles.loadingText}>
                    {language === "ar" ? "جاري تحميل الموقع..." : "Loading location..."}
                  </Text>
                </View>
              ) : (
                <>
                  {Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) ? (
                    <>
                      {GOOGLE_MAPS_API_KEY !== "YOUR_GOOGLE_MAPS_API_KEY" ? (
                        <View style={styles.mapWrapper}>
                          <WebView
                            source={{
                              html: `
                                <!DOCTYPE html>
                                <html>
                                  <head>
                                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                                    <style>body { margin: 0; padding: 0; }</style>
                                  </head>
                                  <body>
                                    <iframe
                                      width="100%"
                                      height="300"
                                      frameborder="0"
                                      style="border:0"
                                      src="https://www.google.com/maps/embed/v1/place?key=${GOOGLE_MAPS_API_KEY}&q=${lat},${lng}&zoom=15"
                                      allowfullscreen>
                                    </iframe>
                                  </body>
                                </html>
                              `,
                            }}
                            style={styles.map}
                            javaScriptEnabled
                            domStorageEnabled
                          />
                        </View>
                      ) : (
                        <View style={styles.mapPlaceholder}>
                          <Text style={styles.mapText}>🗺️ Google Maps</Text>
                          <Text style={styles.mapSubtext}>
                            {language === "ar" ? "الموقع الحالي:" : "Current Location:"}{" "}
                            {formatCoordinates(lat, lng)}
                          </Text>

                          <TouchableOpacity
                            style={styles.openMapsButton}
                            onPress={() => openInGoogleMaps(lat, lng)}
                          >
                            <Text style={styles.openMapsButtonText}>
                              {language === "ar" ? "فتح في Google Maps" : "Open in Google Maps"}
                            </Text>
                          </TouchableOpacity>

                          <Text style={styles.mapNote}>
                            {language === "ar"
                              ? "💡 لإضافة الخريطة التفاعلية، أضف Google Maps API Key"
                              : "💡 Add Google Maps API Key for interactive map"}
                          </Text>
                        </View>
                      )}
                    </>
                  ) : (
                    <View style={styles.mapPlaceholder}>
                      <Text style={styles.mapText}>
                        {language === "ar" ? "لا يوجد GPS حالياً" : "No GPS yet"}
                      </Text>
                      <Text style={styles.mapSubtext}>
                        {language === "ar"
                          ? "الإحداثيات رجعت null من السيرفر. هذا طبيعي إذا السائق ما بدأ يرسل موقع."
                          : "Server returned null coordinates. This is normal if driver hasn't started sending GPS."}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>
          )}

          <TouchableOpacity
            style={styles.trackButton}
            onPress={() => setSelectedBusId(isSelected ? null : bus.id)}
          >
            <Text style={styles.trackButtonText}>
              {isSelected
                ? language === "ar"
                  ? "إخفاء الخريطة"
                  : "Hide Map"
                : language === "ar"
                ? "عرض على الخريطة"
                : "Show on Map"}
            </Text>
          </TouchableOpacity>
        </TouchableOpacity>
      );
    });
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>{language === "ar" ? "تتبع الباص" : "Bus Tracking"}</Text>
        <Text style={styles.subtitle}>
          {language === "ar" ? "تتبع موقع الباص مباشرة" : "Track bus location in real-time"}
        </Text>
      </View>

      {renderBody()}

      <View style={styles.note}>
        <Text style={styles.noteText}>
          {language === "ar"
            ? "💡 ملاحظة: التتبع المباشر يتطلب تفعيل GPS عند السائق"
            : "💡 Note: Real-time tracking requires GPS enabled by the driver"}
        </Text>

        {GOOGLE_MAPS_API_KEY === "YOUR_GOOGLE_MAPS_API_KEY" && (
          <Text style={styles.apiKeyNote}>
            {language === "ar"
              ? "⚠️ يرجى إضافة Google Maps API Key في BusTrackingScreen.js"
              : "⚠️ Please add Google Maps API Key in BusTrackingScreen.js"}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 24, paddingBottom: 16 },
  title: { fontSize: 28, fontWeight: "800", color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: colors.muted },

  busCard: {
    backgroundColor: colors.card,
    marginHorizontal: 24,
    marginBottom: 16,
    borderRadius: 16,
    padding: 16,
    elevation: 2,
  },
  busHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  busNumber: { fontSize: 22, fontWeight: "700", color: colors.primary, marginBottom: 4 },
  route: { fontSize: 14, color: colors.muted },

  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.muted,
  },
  statusActive: { backgroundColor: colors.success },
  statusText: { color: "#FFF", fontSize: 12, fontWeight: "600" },

  busInfo: { marginTop: 8 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  label: { fontSize: 14, color: colors.muted },
  value: { fontSize: 14, color: colors.text, fontWeight: "500" },
  eta: { color: colors.primary, fontWeight: "700" },

  mapContainer: {
    marginTop: 16,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: colors.primary,
  },
  mapWrapper: { height: 300, width: "100%" },
  map: { flex: 1 },
  mapLoading: {
    height: 300,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
  loadingText: { marginTop: 12, fontSize: 14, color: colors.muted },
  mapPlaceholder: { padding: 20, backgroundColor: colors.background, alignItems: "center" },
  mapText: { fontSize: 18, fontWeight: "600", color: colors.primary, marginBottom: 8 },
  mapSubtext: { fontSize: 12, color: colors.muted, marginBottom: 12, textAlign: "center" },

  openMapsButton: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  openMapsButtonText: { color: "#FFF", fontWeight: "600", fontSize: 14 },
  mapNote: {
    marginTop: 12,
    fontSize: 10,
    color: colors.muted,
    fontStyle: "italic",
    textAlign: "center",
  },

  trackButton: {
    marginTop: 12,
    paddingVertical: 10,
    backgroundColor: colors.primary,
    borderRadius: 8,
    alignItems: "center",
  },
  trackButtonText: { color: "#FFF", fontWeight: "600", fontSize: 14 },

  note: { margin: 24, padding: 16, backgroundColor: colors.card, borderRadius: 12 },
  noteText: { fontSize: 14, color: colors.muted, textAlign: "center", marginBottom: 8 },
  apiKeyNote: { fontSize: 12, color: colors.danger, textAlign: "center", fontWeight: "600" },
});
