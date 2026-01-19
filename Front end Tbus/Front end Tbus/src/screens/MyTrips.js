// src/screens/MyTrips.js
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { getDriverTrips } from "../api/driver.service";
import colors from "../config/theme";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";

const pad2 = (n) => String(n).padStart(2, "0");
const toDateKey = (val) => {
  if (!val) return "";
  try {
    const d = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  } catch {
    return "";
  }
};

export default function MyTrips({ navigation }) {
  const { language } = useLanguage();
  const { user } = useAuth();

  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("today");

  useEffect(() => {
    loadTrips();
  }, []);

  const loadTrips = async () => {
    try {
      setLoading(true);
      const driverId = user?.driverId ?? user?.id ?? "1";
      const allTrips = await getDriverTrips(driverId);
      setTrips(Array.isArray(allTrips) ? allTrips : []);
    } catch (error) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar" ? "فشل تحميل الرحلات" : "Failed to load trips"
      );
    } finally {
      setLoading(false);
    }
  };

  const todayKey = toDateKey(new Date());

  const filteredTrips = useMemo(() => {
    const list = Array.isArray(trips) ? trips : [];

    // ✅ فرز بسيط حسب التاريخ والوقت لو متوفر
    const sorted = [...list].sort((a, b) => {
      const da = new Date(
        `${a.date || ""}T${(a.time || "00:00").slice(0, 5)}`
      );
      const db = new Date(
        `${b.date || ""}T${(b.time || "00:00").slice(0, 5)}`
      );
      const ta = Number.isNaN(da.getTime()) ? 0 : da.getTime();
      const tb = Number.isNaN(db.getTime()) ? 0 : db.getTime();
      return ta - tb;
    });

    if (activeTab === "today") {
      return sorted.filter((t) => (t.date || "") === todayKey);
    }

    if (activeTab === "upcoming") {
      return sorted.filter((t) => {
        const d = t.date || "";
        // أي تاريخ بعد اليوم = upcoming
        if (d && d > todayKey) return true;
        // اليوم لكن لم تبدأ = تعتبر ضمن القادمة/اليوم (حسب تصميمك)
        return d === todayKey && t.status === "Not Started";
      });
    }

    if (activeTab === "past") {
      return sorted.filter((t) => {
        const d = t.date || "";
        // أي تاريخ قبل اليوم = past
        if (d && d < todayKey) return true;
        // أو status مكتملة حتى لو اليوم
        return d === todayKey && t.status === "Completed";
      });
    }

    return sorted;
  }, [trips, activeTab, todayKey]);

  const getStatusColor = (status) => {
    switch (status) {
      case "In Progress":
        return colors.primary;
      case "Completed":
        return colors.success;
      case "Cancelled":
        return colors.danger; // ✅ جديد
      case "Not Started":
      default:
        return colors.muted;
    }
  };

  const formatDate = (dateString) => {
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return dateString || "-";
    return d.toLocaleDateString(language === "ar" ? "ar-SA" : "en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <View style={styles.container}>
      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "today" && styles.tabActive]}
          onPress={() => setActiveTab("today")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "today" && styles.tabTextActive,
            ]}
          >
            {language === "ar" ? "اليوم" : "Today"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "upcoming" && styles.tabActive]}
          onPress={() => setActiveTab("upcoming")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "upcoming" && styles.tabTextActive,
            ]}
          >
            {language === "ar" ? "القادمة" : "Upcoming"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "past" && styles.tabActive]}
          onPress={() => setActiveTab("past")}
        >
          <Text
            style={[
              styles.tabText,
              activeTab === "past" && styles.tabTextActive,
            ]}
          >
            {language === "ar" ? "السابقة" : "Past"}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <ScrollView style={styles.scrollView}>
          {filteredTrips.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {language === "ar" ? "لا توجد رحلات" : "No trips found"}
              </Text>
            </View>
          ) : (
            filteredTrips.map((trip) => (
              <TouchableOpacity
                key={trip.tripId || trip.id}
                style={styles.tripCard}
                onPress={() =>
                  navigation.navigate("TripDetails", {
                    tripId: trip.tripId || trip.id,
                  })
                }
              >
                <View style={styles.tripHeader}>
                  <View>
                    <Text style={styles.tripRoute}>
                      {trip.route || trip.busNumber || "-"}
                    </Text>
                    <Text style={styles.tripDate}>{formatDate(trip.date)}</Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(trip.status) },
                    ]}
                  >
                    <Text style={styles.statusText}>
                      {trip.status === "In Progress"
                        ? language === "ar"
                          ? "قيد التنفيذ"
                          : "In Progress"
                        : trip.status === "Completed"
                        ? language === "ar"
                          ? "مكتملة"
                          : "Completed"
                        : trip.status === "Cancelled"
                        ? language === "ar"
                          ? "ملغاة"
                          : "Cancelled"
                        : language === "ar"
                        ? "لم تبدأ"
                        : "Not Started"}
                    </Text>
                  </View>
                </View>

                <View style={styles.tripDetails}>
                  <Text style={styles.tripTime}>
                    🕐 {trip.time || "--:--"} | 🚌 {trip.busNumber || "-"}
                  </Text>

                  <Text style={styles.tripId}>
                    {language === "ar" ? "رقم الرحلة:" : "Trip ID:"}{" "}
                    {trip.tripId || trip.id}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.card,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  tabActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  tabText: { fontSize: 14, fontWeight: "600", color: colors.text },
  tabTextActive: { color: "#FFF" },
  scrollView: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  emptyContainer: { padding: 40, alignItems: "center" },
  emptyText: { fontSize: 16, color: colors.muted },
  tripCard: {
    backgroundColor: colors.card,
    marginHorizontal: 24,
    marginTop: 12,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
  },
  tripHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  tripRoute: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 4,
  },
  tripDate: { fontSize: 14, color: colors.muted },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  statusText: { fontSize: 12, fontWeight: "600", color: "#FFF" },
  tripDetails: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  tripTime: { fontSize: 14, color: colors.text, marginBottom: 4 },
  tripId: { fontSize: 12, color: colors.muted },
});
