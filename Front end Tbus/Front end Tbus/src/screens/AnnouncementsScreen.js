// src/screens/AnnouncementsScreen.js
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  createFoundAnnouncement,
  getFoundAnnouncements,
  parseAnnouncementFromDescription,
  pickDate,
  pickId,
} from "../api/lostItem.service";

import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

// ✅ Notifications (Fire-and-forget)
import { notifyAllStudents } from "../api/notification.service";

let useAuthSafe = null;
try {
  // eslint-disable-next-line global-require
  useAuthSafe = require("../contexts/AuthContext")?.useAuth;
} catch (e) {
  useAuthSafe = null;
}

function showAlert(title, message) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

function asArray(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  return [];
}

function useRoleSafe() {
  const auth = useAuthSafe ? useAuthSafe() : null;
  const role =
    auth?.user?.role ||
    auth?.user?.Role ||
    auth?.role ||
    auth?.userRole ||
    "Student";
  return role;
}

function notifyStudentsSafe(language, annTitle) {
  const t = String(annTitle || "").trim();
  setTimeout(() => {
    notifyAllStudents({
      title: language === "ar" ? "إعلان جديد" : "New Announcement",
      message:
        language === "ar"
          ? `تم نشر إعلان جديد: ${t || "إعلان"}`
          : `A new announcement was published: ${t || "Announcement"}`,
      type: "Announcement",
    }).catch(() => {});
  }, 0);
}

export default function AnnouncementsScreen() {
  const { language } = useLanguage();
  const role = useRoleSafe();
  const isAdmin = String(role).toLowerCase() === "admin";

  const t = useMemo(
    () => ({
      title: language === "ar" ? "الإعلانات" : "Announcements",
      search: language === "ar" ? "ابحث..." : "Search...",
      empty: language === "ar" ? "لا يوجد إعلانات" : "No announcements",
      publishTitle: language === "ar" ? "نشر إعلان جديد" : "Publish New Announcement",
      annTitle: language === "ar" ? "عنوان الإعلان" : "Announcement title",
      annMsg: language === "ar" ? "نص الإعلان" : "Announcement message",
      publish: language === "ar" ? "نشر" : "Publish",
      publishing: language === "ar" ? "جاري النشر..." : "Publishing...",
      success: language === "ar" ? "تم" : "Done",
      published: language === "ar" ? "تم نشر الإعلان بنجاح" : "Announcement published successfully",
      error: language === "ar" ? "خطأ" : "Error",
    }),
    [language]
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [announcements, setAnnouncements] = useState([]);
  const [search, setSearch] = useState("");

  // ✅ Admin publish form
  const [newTitle, setNewTitle] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [publishing, setPublishing] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getFoundAnnouncements();
      const arr = asArray(res);

      const normalized = arr
        .map((x) => {
          const id =
            pickId?.(x) ??
            x?.id ??
            x?.Id ??
            x?.announcementId ??
            x?.AnnouncementId;

          const description =
            x?.description ?? x?.Description ?? x?.details ?? x?.Details ?? "";

          const parsed = parseAnnouncementFromDescription
            ? parseAnnouncementFromDescription(description)
            : null;

          const title = parsed?.title ?? x?.title ?? x?.Title ?? "";
          const message =
            parsed?.message ?? x?.message ?? x?.Message ?? description ?? "";

          const date =
            pickDate?.(x) ??
            parsed?.date ??
            x?.date ??
            x?.Date ??
            x?.createdAt ??
            x?.CreatedAt ??
            "";

          return {
            _raw: x,
            id: id ?? String(Math.random()),
            title,
            message,
            date,
          };
        })
        .filter(Boolean);

      setAnnouncements(normalized);
    } catch (e) {
      showAlert(t.error, e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }, [t.error]);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  const filtered = useMemo(() => {
    const q = (search || "").trim().toLowerCase();
    if (!q) return announcements;
    return announcements.filter((a) => {
      const s = `${a?.title || ""} ${a?.message || ""}`.toLowerCase();
      return s.includes(q);
    });
  }, [announcements, search]);

  const publishAnnouncement = useCallback(async () => {
    const title = (newTitle || "").trim();
    const message = (newMessage || "").trim();
    if (!title || !message) return;

    if (!createFoundAnnouncement) {
      showAlert(
        t.error,
        language === "ar"
          ? "دالة إنشاء الإعلان غير موجودة في lostItem.service.js (createFoundAnnouncement)."
          : "createFoundAnnouncement is missing in lostItem.service.js."
      );
      return;
    }

    try {
      setPublishing(true);

      const description = `Title: ${title}\nMessage: ${message}\nDate: ${new Date().toISOString()}`;
      await createFoundAnnouncement({ description });

      showAlert(t.success, t.published);

      // ✅ إشعار لكل الطلاب
      notifyStudentsSafe(language, title);

      setNewTitle("");
      setNewMessage("");

      await load();
    } catch (e) {
      showAlert(t.error, e?.message || String(e));
    } finally {
      setPublishing(false);
    }
  }, [newTitle, newMessage, load, t, language]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 24 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <Text style={styles.header}>{t.title}</Text>

      {isAdmin && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.publishTitle}</Text>

          <TextInput
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder={t.annTitle}
            placeholderTextColor="#999"
            style={styles.input}
          />
          <TextInput
            value={newMessage}
            onChangeText={setNewMessage}
            placeholder={t.annMsg}
            placeholderTextColor="#999"
            style={[styles.input, { height: 90, textAlignVertical: "top" }]}
            multiline
          />

          <TouchableOpacity
            style={[styles.btn, publishing && { opacity: 0.7 }]}
            disabled={publishing}
            onPress={publishAnnouncement}
          >
            <Text style={styles.btnText}>{publishing ? t.publishing : t.publish}</Text>
          </TouchableOpacity>
        </View>
      )}

      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder={t.search}
        placeholderTextColor="#999"
        style={[styles.input, { marginTop: 10 }]}
      />

      {loading ? (
        <View style={{ paddingTop: 24 }}>
          <ActivityIndicator size="large" />
        </View>
      ) : filtered.length === 0 ? (
        <Text style={styles.empty}>{t.empty}</Text>
      ) : (
        filtered.map((a) => (
          <View key={String(a.id)} style={styles.announcement}>
            <Text style={styles.annTitle}>{a.title || "-"}</Text>
            <Text style={styles.annMessage}>{a.message || "-"}</Text>
            {!!a.date && <Text style={styles.annDate}>{String(a.date)}</Text>}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors?.background || "#fff", padding: 16 },
  header: { fontSize: 22, fontWeight: "800", color: colors?.primary || "#111" },

  card: {
    marginTop: 12,
    borderRadius: 14,
    padding: 12,
    backgroundColor: colors?.card || "#f7f7f7",
    borderWidth: 1,
    borderColor: "#eee",
  },
  cardTitle: { fontSize: 16, fontWeight: "800", marginBottom: 10, color: colors?.text || "#111" },

  input: {
    borderWidth: 1,
    borderColor: "#e7e7e7",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    color: colors?.text || "#111",
    backgroundColor: "#fff",
  },

  btn: {
    backgroundColor: colors?.primary || "#2e7d32",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "800" },

  announcement: {
    marginTop: 10,
    padding: 12,
    borderRadius: 14,
    backgroundColor: colors?.card || "#f7f7f7",
    borderWidth: 1,
    borderColor: "#eee",
  },
  annTitle: { fontSize: 16, fontWeight: "900", color: colors?.text || "#111" },
  annMessage: { marginTop: 6, fontSize: 14, color: colors?.text || "#222" },
  annDate: { marginTop: 8, fontSize: 12, color: "#777" },

  empty: { marginTop: 18, color: "#777" },
});
