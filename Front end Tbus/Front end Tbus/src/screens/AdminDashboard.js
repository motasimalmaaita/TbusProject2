// src/screens/AdminDashboard.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

import CardButton from "../components/CardButton";
import LanguageSwitcher from "../components/LanguageSwitcher";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

// ✅ نستخدم الخدمات الموجودة (بدون ما نلمس ملفات ثانية)
import { getAllComplaints } from "../api/complaint.service";
import { getActivePolls } from "../api/poll.service";
import { getAllTrips } from "../api/trip.service";

// ✅ NEW Notifications
import { countUnread, getAllNotificationsAdmin } from "../api/notification.service";

const asArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.Data)) return res.Data;
  if (Array.isArray(res?.result)) return res.result;
  return [];
};

const normalizeStatus = (v) => String(v ?? "").trim().toLowerCase();

function showAlert(title, message) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

export default function AdminDashboard({ navigation, route }) {
  const { language, t } = useLanguage();
  const { width } = useWindowDimensions();

  // ✅ نقرأ user من route أو من AsyncStorage
  const [user, setUser] = useState(route?.params?.user || null);
  const userEmail =
    route?.params?.userEmail ||
    user?.email ||
    user?.Email ||
    "admin@just.edu.jo";

  const [showContactModal, setShowContactModal] = useState(false); // (كما هو)

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isWide = width >= 900;
  const cardWidth = isWide ? "23%" : "48%";
  const cardPadding = isWide ? 10 : 12;
  const numberSize = isWide ? 22 : 24;
  const labelSize = isWide ? 11 : 12;

  // ✅ stats من الدمج الحقيقي
  const [stats, setStats] = useState({
    totalReservations: 0,
    activeBuses: 0,
    todayPolls: 0,
    dailyPollYes: 0,
    dailyPollNo: 0,
    pendingComplaints: 0,
  });

  // ✅ NEW: badge unread
  const [unreadNoti, setUnreadNoti] = useState(0);

  const loadUserIfNeeded = useCallback(async () => {
    try {
      if (!user) {
        const raw = await AsyncStorage.getItem("user");
        if (raw) setUser(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
  }, [user]);

  const loadNotificationsBadge = useCallback(async () => {
    try {
      // للأدمن بنجيب كل إشعارات الأدمن ثم نحسب unread
      const all = await getAllNotificationsAdmin().catch(() => []);
      setUnreadNoti(countUnread(all));
    } catch {
      setUnreadNoti(0);
    }
  }, []);

  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);

      await loadUserIfNeeded();

      // ✅ نجيب البيانات بشكل آمن (أي endpoint يفشل ما بكسر الداش)
      const [tripsRes, complaintsRes, pollsRes] = await Promise.all([
        getAllTrips().catch(() => []),
        getAllComplaints().catch(() => []),
        getActivePolls().catch(() => []),
      ]);

      const trips = asArray(tripsRes);
      const complaints = asArray(complaintsRes);
      const polls = asArray(pollsRes);

      // ✅ Pending Complaints
      const pendingComplaints = complaints.filter((c) => {
        const s = normalizeStatus(c?.status ?? c?.Status);
        return s.includes("pending") || s.includes("open") || s === "new";
      }).length;

      // ✅ Today Polls
      const todayPolls = polls.length;

      // ✅ Daily Poll Yes/No
      let dailyPollYes = 0;
      let dailyPollNo = 0;

      const p0 = polls?.[0];
      dailyPollYes =
        Number(
          p0?.yesCount ??
            p0?.YesCount ??
            p0?.yes ??
            p0?.Yes ??
            p0?.dailyPollYes ??
            p0?.DailyPollYes ??
            0
        ) || 0;

      dailyPollNo =
        Number(
          p0?.noCount ??
            p0?.NoCount ??
            p0?.no ??
            p0?.No ??
            p0?.dailyPollNo ??
            p0?.DailyPollNo ??
            0
        ) || 0;

      // ✅ Active Buses fallback من trips
      const activeBusesFallback = (() => {
        const ids = new Set();
        for (const x of trips) {
          const id = x?.busId ?? x?.BusId;
          if (id != null && id !== "") ids.add(String(id));
        }
        return ids.size;
      })();

      setStats({
        totalReservations: 0, // لما تربطي reservations خليها من endpoint الحجوزات
        activeBuses: activeBusesFallback,
        todayPolls,
        dailyPollYes,
        dailyPollNo,
        pendingComplaints,
      });

      // ✅ حدّث badge للإشعارات بنفس الوقت
      await loadNotificationsBadge();
    } catch (e) {
      setError(e?.message || "Failed to load stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  // ✅ Polling خفيف للbadge كل 25 ثانية (اختياري) — لا يضر لو فشل
  useEffect(() => {
    const timer = setInterval(() => {
      loadNotificationsBadge();
    }, 25000);
    return () => clearInterval(timer);
  }, [loadNotificationsBadge]);

  const safeStats = useMemo(
    () =>
      stats ?? {
        totalReservations: 0,
        activeBuses: 0,
        todayPolls: 0,
        dailyPollYes: 0,
        dailyPollNo: 0,
        pendingComplaints: 0,
      },
    [stats]
  );

  const totalVotes =
    Number(safeStats.dailyPollYes || 0) + Number(safeStats.dailyPollNo || 0);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 10 }}>Loading...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={{ textAlign: "center", marginBottom: 12 }}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadStats}>
          <Text style={styles.retryText}>
            {language === "ar" ? "إعادة المحاولة" : "Retry"}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top bar */}
      <View style={styles.topButtons}>
        <View style={styles.topButtonContainer}>
          <LanguageSwitcher />
        </View>

        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          {/* ✅ NEW Notifications Button */}
          <TouchableOpacity
            style={styles.notiBtn}
            onPress={() =>
              navigation.navigate("Notifications", {
                user,
                role: "admin",
              })
            }
          >
            <Text style={styles.notiText}>🔔</Text>
            {unreadNoti > 0 && (
              <View style={styles.notiBadge}>
                <Text style={styles.notiBadgeText}>
                  {unreadNoti > 99 ? "99+" : String(unreadNoti)}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.refreshBtn} onPress={loadStats}>
            <Text style={styles.refreshText}>
              {language === "ar" ? "تحديث" : "Refresh"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.contactButton}
            onPress={() => {
              setShowContactModal(true);
              showAlert(
                language === "ar" ? "تواصل معنا" : "Contact",
                language === "ar"
                  ? "ميزة التواصل غير مفعلة حالياً."
                  : "Contact feature is not enabled yet."
              );
            }}
          >
            <Text style={styles.contactButtonText}>{t("contact")}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: 30 }}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{t("adminDashboard")}</Text>
          <Text style={styles.email}>{userEmail}</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsSection}>
          <Text style={styles.sectionTitle}>{t("quickStatistics")}</Text>

          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { width: cardWidth, padding: cardPadding }]}>
              <Text style={[styles.statNumber, { fontSize: numberSize }]}>
                {safeStats.totalReservations}
              </Text>
              <Text style={[styles.statLabel, { fontSize: labelSize }]}>
                {t("totalReservations")}
              </Text>
            </View>

            <View style={[styles.statCard, { width: cardWidth, padding: cardPadding }]}>
              <Text style={[styles.statNumber, { fontSize: numberSize }]}>
                {safeStats.activeBuses}
              </Text>
              <Text style={[styles.statLabel, { fontSize: labelSize }]}>
                {t("activeBuses")}
              </Text>
            </View>

            <View style={[styles.statCard, { width: cardWidth, padding: cardPadding }]}>
              <Text style={[styles.statNumber, { fontSize: numberSize }]}>
                {safeStats.todayPolls}
              </Text>
              <Text style={[styles.statLabel, { fontSize: labelSize }]}>
                {t("todayPolls")}
              </Text>
            </View>

            <View style={[styles.statCard, { width: cardWidth, padding: cardPadding }]}>
              <Text style={[styles.statNumber, { fontSize: numberSize }]}>
                {safeStats.pendingComplaints}
              </Text>
              <Text style={[styles.statLabel, { fontSize: labelSize }]}>
                {t("pendingComplaints")}
              </Text>
            </View>
          </View>

          <View style={styles.dailyPollStats}>
            <Text style={styles.dailyPollTitle}>{t("dailyPollTitle")}</Text>
            <View style={styles.dailyPollResults}>
              <View style={styles.dailyPollResult}>
                <Text style={styles.dailyPollLabel}>{t("yes")}</Text>
                <Text style={styles.dailyPollNumber}>{safeStats.dailyPollYes}</Text>
              </View>
              <View style={styles.dailyPollResult}>
                <Text style={styles.dailyPollLabel}>{t("no")}</Text>
                <Text style={styles.dailyPollNumber}>{safeStats.dailyPollNo}</Text>
              </View>
            </View>
            <Text style={styles.dailyPollTotal}>
              {t("totalVotes")}: {totalVotes}
            </Text>
          </View>
        </View>

        {/* Manage System */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t("manageSystem")}</Text>

          <CardButton
            title={t("manageReservations")}
            subtitle={t("manageReservationsSub")}
            onPress={() => navigation.navigate("ManageReservations")}
          />

          <CardButton
            title={t("manageBuses")}
            subtitle={t("manageBusesSub")}
            onPress={() => navigation.navigate("ManageBuses")}
          />

          <CardButton
            title={t("manageTrips")}
            subtitle={t("manageTripsSub")}
            icon="🗓️"
            onPress={() => navigation.navigate("ManageTrips")}
          />

          <CardButton
            title={t("createPoll")}
            subtitle={t("createPollSub")}
            onPress={() => navigation.navigate("CreatePoll")}
          />

          <CardButton
            title={language === "ar" ? "الشكاوي والاقتراحات" : "Complaints & Feedbacks"}
            subtitle={
              language === "ar"
                ? "إدارة شكاوي واقتراحات الطلاب"
                : "Manage student complaints & feedbacks"
            }
            icon="📝"
            onPress={() => navigation.navigate("AdminComplaintsAndSuggestions")}
          />

          <CardButton
            title={t("lostItemsAdmin")}
            subtitle={t("lostItemsAdminSub")}
            onPress={() => navigation.navigate("ManageLostItems")}
          />
        </View>
      </ScrollView>
    </View>
  );
}

/* styles بدون أي تغيير (أضفنا فقط styles للإشعارات) */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  retryBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  retryText: { color: "#fff", fontWeight: "700" },

  topButtons: {
    position: "absolute",
    top: 24,
    right: 16,
    left: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 10,
  },
  topButtonContainer: { flex: 1 },

  refreshBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  refreshText: { color: colors.primary, fontWeight: "700" },

  contactButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: colors.secondary,
    borderRadius: 8,
  },
  contactButtonText: { color: "#FFF", fontWeight: "600" },

  // ✅ NEW
  notiBtn: {
    width: 44,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    backgroundColor: "#fff",
  },
  notiText: { fontSize: 18 },
  notiBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: "#c24545",
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: "center",
  },
  notiBadgeText: { color: "#fff", fontWeight: "900", fontSize: 11 },

  scrollView: { flex: 1, marginTop: 78 },
  header: { paddingHorizontal: 16, paddingVertical: 10 },
  title: { fontSize: 24, fontWeight: "800", color: colors.text },
  email: { fontSize: 14, color: colors.primary },

  statsSection: { paddingHorizontal: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 12 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 72,
  },
  statNumber: { fontWeight: "800", color: colors.primary },
  statLabel: { color: colors.muted, textAlign: "center" },

  dailyPollStats: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  dailyPollTitle: { textAlign: "center", fontWeight: "700" },
  dailyPollResults: { flexDirection: "row", justifyContent: "space-around" },
  dailyPollResult: { alignItems: "center" },
  dailyPollLabel: { color: colors.muted },
  dailyPollNumber: { fontWeight: "700", color: colors.primary },
  dailyPollTotal: { textAlign: "center", marginTop: 6 },

  section: { paddingHorizontal: 16, paddingTop: 14 },
});
