// src/screens/NotificationsScreen.js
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

import {
  countUnread,
  getAllNotificationsAdmin,
  getUserNotifications,
  isRead,
  markNotificationAsRead,
  pickNotificationId,
} from "../api/notification.service";

function showAlert(title, message) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

const pickTitle = (n) =>
  String(n?.title ?? n?.Title ?? "").trim();

const pickMessage = (n) =>
  String(n?.message ?? n?.Message ?? n?.text ?? n?.Text ?? "").trim();

const pickCreatedAt = (n) =>
  String(
    n?.sentAt ??
      n?.SentAt ??
      n?.createdAt ??
      n?.CreatedAt ??
      n?.date ??
      n?.Date ??
      ""
  ).trim();

export default function NotificationsScreen({ route }) {
  const { language } = useLanguage();
  const t = (ar, en) => (language === "ar" ? ar : en);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [user, setUser] = useState(route?.params?.user || null);
  const [role, setRole] = useState(String(route?.params?.role || ""));
  const [list, setList] = useState([]);

  const userId = useMemo(() => {
    const u = user;
    const id =
      u?.id ??
      u?.Id ??
      u?.userId ??
      u?.UserId ??
      u?.studentId ?? // ✅ مهم للسواقر عندك
      u?.StudentId ??
      route?.params?.userId ??
      route?.params?.Id ??
      route?.params?.id ??
      0;
    return Number(id) || 0;
  }, [user, route]);

  const inferredRole = useMemo(() => {
    const r = String(role || "").toLowerCase();
    if (r) return r;
    const uRole = String(
      user?.role ?? user?.Role ?? user?.userRole ?? user?.UserRole ?? ""
    ).toLowerCase();
    return uRole;
  }, [role, user]);

  const loadFromStorageIfNeeded = useCallback(async () => {
    try {
      if (!user) {
        const raw = await AsyncStorage.getItem("user");
        if (raw) setUser(JSON.parse(raw));
      }
      if (!role) {
        const r = await AsyncStorage.getItem("role");
        if (r) setRole(r);
      }
    } catch {
      // ignore
    }
  }, [user, role]);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      await loadFromStorageIfNeeded();

      const r = String(
        (role || inferredRole || (await AsyncStorage.getItem("role")) || "")
      ).toLowerCase();

    
  // داخل load():
let data = [];
if (r === "admin") {
  data = await getAllNotificationsAdmin();
} else {
  data = await getUserNotifications(userId);
}


      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      showAlert(t("خطأ", "Error"), e.message);
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [userId, role, inferredRole, loadFromStorageIfNeeded]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const unreadCount = useMemo(() => countUnread(list), [list]);

  const onMarkAsRead = async (n) => {
    const id = pickNotificationId(n);
    if (!id) return;

    try {
      await markNotificationAsRead(id);
      setList((prev) =>
        prev.map((x) => {
          const xid = pickNotificationId(x);
          if (xid !== id) return x;
          return { ...x, isRead: true, IsRead: true, read: true, Read: true };
        })
      );
    } catch (e) {
      showAlert(t("خطأ", "Error"), e.message);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t("الإشعارات", "Notifications")}</Text>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {t("غير مقروء:", "Unread:")} {unreadCount}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={{ paddingTop: 30 }}>
          <ActivityIndicator size="large" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 14, paddingBottom: 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {list.length === 0 ? (
            <Text style={styles.empty}>
              {t("لا يوجد إشعارات حالياً", "No notifications yet")}
            </Text>
          ) : (
            list.map((n, idx) => {
              const id = pickNotificationId(n) || idx;
              const title = pickTitle(n);
              const msg = pickMessage(n);
              const date = pickCreatedAt(n);
              const read = isRead(n);

              return (
                <View
                  key={String(id) + String(idx)}
                  style={[styles.card, !read && styles.cardUnread]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.msg}>
                      {title ? `• ${title}` : t("إشعار", "Notification")}
                    </Text>
                    {!!msg && <Text style={styles.subMsg}>{msg}</Text>}
                    {!!date && <Text style={styles.date}>{date}</Text>}
                    <Text style={styles.state}>
                      {read ? t("مقروء", "Read") : t("غير مقروء", "Unread")}
                    </Text>
                  </View>

                  {!read && (
                    <TouchableOpacity style={styles.readBtn} onPress={() => onMarkAsRead(n)}>
                      <Text style={styles.readBtnText}>{t("تمييز كمقروء", "Mark read")}</Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f6fb" },
  header: {
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 18, fontWeight: "800", color: "#111" },
  badge: {
    backgroundColor: colors.primary ?? "#4a77c6",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: { color: "#fff", fontWeight: "800", fontSize: 12 },
  empty: { textAlign: "center", marginTop: 20, color: "#777" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#dbe4f0",
    padding: 12,
    marginBottom: 10,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  cardUnread: {
    borderColor: colors.primary ?? "#4a77c6",
  },
  msg: { fontWeight: "800", color: "#111" },
  subMsg: { marginTop: 6, color: "#333", fontSize: 13 },
  date: { marginTop: 6, color: "#666", fontSize: 12 },
  state: { marginTop: 6, color: "#2b5fb8", fontSize: 12, fontWeight: "700" },
  readBtn: {
    backgroundColor: "#2b5fb8",
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  readBtnText: { color: "#fff", fontWeight: "800", fontSize: 12 },
});
