// src/screens/SuggestionsScreen.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import PrimaryButton from "../components/PrimaryButton";
import colors from "../config/theme";
import { useAuth } from "../contexts/AuthContext";

import { getStudentComplaints, submitComplaint } from "../api/complaint.service";
import { getStudentFeedbacks, submitFeedback } from "../api/feedback.service";

// ✅ Notifications (Admin)
import * as notificationApi from "../api/notification.service";

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/**
 * ✅ UserId الحقيقي (Users.userId) — هذا اللي لازم يروح للـ Notifications
 */
function pickUserId(u) {
  return toInt(u?.userId ?? u?.UserId ?? u?.id ?? u?.Id ?? 0);
}

/**
 * ✅ StudentId (Students.studentId) — هذا اللي يروح للـ Complaint/Feedback
 */
function pickStudentId(u) {
  return toInt(u?.studentId ?? u?.StudentId ?? 0);
}

function pickStudentName(u) {
  return (
    u?.fullName ||
    u?.FullName ||
    u?.name ||
    u?.Name ||
    u?.username ||
    u?.Username ||
    ""
  );
}

export default function SuggestionsScreen() {
  const { user } = useAuth();

  const [type, setType] = useState("suggestion"); // suggestion | complaint
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);

  // ✅ IDs from AuthContext
  const studentIdFromCtx = useMemo(() => pickStudentId(user), [user]);
  const senderUserIdFromCtx = useMemo(() => pickUserId(user), [user]);
  const studentNameFromCtx = useMemo(() => pickStudentName(user), [user]);

  // ✅ IDs from AsyncStorage (الأوثق)
  const [studentId, setStudentId] = useState(studentIdFromCtx || 1);
  const [senderUserId, setSenderUserId] = useState(senderUserIdFromCtx || 0);
  const [studentName, setStudentName] = useState(studentNameFromCtx || "");

  useEffect(() => {
    const loadUserFromStorage = async () => {
      try {
        const raw = await AsyncStorage.getItem("user");
        if (!raw) return;

        const u = JSON.parse(raw);

        const sid = pickStudentId(u) || studentIdFromCtx || 1;
        const uid = pickUserId(u) || senderUserIdFromCtx || 0;
        const nm = pickStudentName(u) || studentNameFromCtx || "";

        setStudentId(sid);
        setSenderUserId(uid);
        setStudentName(nm);
      } catch {
        // ignore
      }
    };

    loadUserFromStorage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ قائمة الشكاوي
  const [complaints, setComplaints] = useState([]);
  const [complaintsLoading, setComplaintsLoading] = useState(false);
  const [complaintsError, setComplaintsError] = useState("");

  // ✅ قائمة الاقتراحات
  const [myFeedbacks, setMyFeedbacks] = useState([]);
  const [myFeedbacksLoading, setMyFeedbacksLoading] = useState(false);
  const [myFeedbacksError, setMyFeedbacksError] = useState("");

  const showAlert = (t, message) => {
    if (Platform.OS === "web") window.alert(`${t}\n\n${message}`);
    else Alert.alert(t, message);
  };

  /**
   * ✅ إشعار للأدمن Fire-and-forget
   * IMPORTANT: إذا senderUserId مش صحيح => لا نرسل حتى ما يصير 500 FK
   */
  const notifyAdminsSafe = ({ notifTitle, notifMessage, notifType }) => {
    setTimeout(() => {
      const uid = toInt(senderUserId);

      if (!uid || uid <= 0) {
        console.log("SKIP admin notification: senderUserId missing/invalid");
        return;
      }

      const payload = {
        title: notifTitle || "T-Bus",
        message: notifMessage || "",
        senderUserId: uid,
        type: notifType || "ComplaintSubmitted", // ✅ موجود عندكم ومضمون
        receiverRole: "Admin",
        sentAt: new Date().toISOString(),
        isRead: false,
      };

      // ✅ الأفضل عندك: SendNotificationToMany?Audience=Admin
      const fnMany =
        notificationApi?.sendNotificationToMany ||
        notificationApi?.sendToMany ||
        notificationApi?.SendNotificationToMany;

      if (typeof fnMany === "function") {
        fnMany("Admin", payload).catch(() => {});
        return;
      }

      // ✅ fallback: SendToRole(Admin)
      const fnRole =
        notificationApi?.notifyAllAdmins ||
        notificationApi?.sendToRole ||
        notificationApi?.notifyAdmins ||
        notificationApi?.notifyAllAdmins;

      if (typeof fnRole === "function") {
        try {
          // لو كان (role, payload)
          fnRole("Admin", payload).catch?.(() => {});
        } catch {
          // لو كان (payload) فقط
          fnRole(payload).catch?.(() => {});
        }
      }
    }, 0);
  };

  const loadComplaints = async () => {
    try {
      setComplaintsError("");
      setComplaintsLoading(true);
      const data = await getStudentComplaints(studentId);
      setComplaints(Array.isArray(data) ? data : []);
    } catch (e) {
      setComplaintsError(e?.message || "Failed to load complaints");
      setComplaints([]);
    } finally {
      setComplaintsLoading(false);
    }
  };

  const loadMyFeedbacks = async () => {
    try {
      setMyFeedbacksError("");
      setMyFeedbacksLoading(true);
      const data = await getStudentFeedbacks(studentId);
      setMyFeedbacks(Array.isArray(data) ? data : []);
    } catch (e) {
      setMyFeedbacksError(e?.message || "Failed to load feedbacks");
      setMyFeedbacks([]);
    } finally {
      setMyFeedbacksLoading(false);
    }
  };

  useEffect(() => {
    if (type === "complaint") loadComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, studentId]);

  useEffect(() => {
    if (type === "suggestion") loadMyFeedbacks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, studentId]);

  const handleSubmit = async () => {
    if (!title.trim() || !content.trim()) {
      showAlert("تنبيه", "الرجاء ملء جميع الحقول");
      return;
    }

    const who = studentName || `Student #${studentId}`;

    try {
      setLoading(true);

      // ===== Complaint =====
      if (type === "complaint") {
        await submitComplaint({
          studentId,
          title: title.trim(),
          description: content.trim(),
        });

        // ✅ إشعار للأدمن بعد النجاح
        notifyAdminsSafe({
          notifType: "ComplaintSubmitted",
          notifTitle: "New Complaint",
          notifMessage: `New complaint from ${who}: ${title.trim()}`,
        });

        showAlert("تم الإرسال", "تم إرسال شكواك بنجاح ✅");
        setTitle("");
        setContent("");
        await loadComplaints();
        return;
      }

      // ===== Suggestion (Feedback) =====
      const comment = `${title.trim()}\n${content.trim()}`;

      await submitFeedback({
        studentId,
        rating: 5,
        comment,
      });

      // ✅ إشعار للأدمن بعد النجاح
      notifyAdminsSafe({
        notifType: "ComplaintSubmitted", // ✅ safest enum موجود
        notifTitle: "New Suggestion",
        notifMessage: `New suggestion from ${who}: ${title.trim()}`,
      });

      showAlert("تم الإرسال", "تم إرسال اقتراحك بنجاح ✅");
      setTitle("");
      setContent("");
      await loadMyFeedbacks();
    } catch (e) {
      showAlert("خطأ", e?.message || "فشل الإرسال");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (v) => {
    try {
      if (!v) return "";
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleString();
    } catch {
      return "";
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={styles.header}>
        <Text style={styles.title}>الاقتراحات والشكاوى</Text>
        <Text style={styles.subtitle}>شاركنا رأيك لتحسين الخدمة</Text>
      </View>

      <View style={styles.typeSelector}>
        <TouchableOpacity
          style={[styles.typeButton, type === "suggestion" && styles.typeButtonActive]}
          onPress={() => setType("suggestion")}
          disabled={loading}
        >
          <Text style={[styles.typeButtonText, type === "suggestion" && styles.typeButtonTextActive]}>
            💡 اقتراح
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.typeButton, type === "complaint" && styles.typeButtonActive]}
          onPress={() => setType("complaint")}
          disabled={loading}
        >
          <Text style={[styles.typeButtonText, type === "complaint" && styles.typeButtonTextActive]}>
            ⚠️ شكوى
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {type === "suggestion" ? "عنوان الاقتراح" : "عنوان الشكوى"} *
          </Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            editable={!loading}
            placeholder={type === "suggestion" ? "مثال: تحسين المواعيد" : "مثال: تأخير الباص"}
            placeholderTextColor={colors.muted}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>
            {type === "suggestion" ? "تفاصيل الاقتراح" : "تفاصيل الشكوى"} *
          </Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={content}
            onChangeText={setContent}
            multiline
            editable={!loading}
            placeholder={type === "suggestion" ? "اكتب اقتراحك بالتفصيل..." : "اكتب شكواك بالتفصيل..."}
            placeholderTextColor={colors.muted}
          />
        </View>

        {loading ? (
          <View style={{ alignItems: "center", paddingVertical: 12 }}>
            <ActivityIndicator size="large" />
            <Text style={{ marginTop: 8, color: colors.muted }}>جاري الإرسال...</Text>
          </View>
        ) : (
          <PrimaryButton
            title={type === "suggestion" ? "إرسال الاقتراح" : "إرسال الشكوى"}
            onPress={handleSubmit}
          />
        )}
      </View>

      {/* ✅ قائمة الاقتراحات */}
      {type === "suggestion" && (
        <View style={styles.listBox}>
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>اقتراحاتي</Text>
            <TouchableOpacity onPress={loadMyFeedbacks} disabled={myFeedbacksLoading}>
              <Text style={styles.refreshText}>{myFeedbacksLoading ? "..." : "تحديث"}</Text>
            </TouchableOpacity>
          </View>

          {myFeedbacksLoading ? (
            <View style={{ alignItems: "center", paddingVertical: 12 }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 8, color: colors.muted }}>جاري تحميل الاقتراحات...</Text>
            </View>
          ) : myFeedbacksError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorTitle}>خطأ</Text>
              <Text style={styles.errorText}>{myFeedbacksError}</Text>
            </View>
          ) : myFeedbacks.length === 0 ? (
            <Text style={styles.emptyText}>ما في اقتراحات لحد الآن.</Text>
          ) : (
            myFeedbacks
              .slice()
              .reverse()
              .map((f, idx) => (
                <View
                  key={`fb-${f?.id ?? f?.Id ?? "x"}-${idx}`} // ✅ FIX unique key
                  style={styles.card}
                >
                  <View style={styles.row}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      اقتراح #{f?.id ?? f?.Id ?? idx + 1}
                    </Text>
                    <Text style={styles.badge}>⭐ {f?.rating ?? f?.Rating ?? "-"}</Text>
                  </View>

                  <Text style={styles.cardDesc}>{f?.comment ?? f?.Comment ?? "-"}</Text>

                  <Text style={styles.meta}>
                    #{f?.id ?? f?.Id ?? ""} •{" "}
                    {formatDate(f?.createdAt ?? f?.CreatedAt ?? f?.date ?? f?.created_on)}
                  </Text>
                </View>
              ))
          )}
        </View>
      )}

      {/* ✅ قائمة الشكاوي */}
      {type === "complaint" && (
        <View style={styles.listBox}>
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>شكاويي</Text>
            <TouchableOpacity onPress={loadComplaints} disabled={complaintsLoading}>
              <Text style={styles.refreshText}>{complaintsLoading ? "..." : "تحديث"}</Text>
            </TouchableOpacity>
          </View>

          {complaintsLoading ? (
            <View style={{ alignItems: "center", paddingVertical: 12 }}>
              <ActivityIndicator />
              <Text style={{ marginTop: 8, color: colors.muted }}>جاري تحميل الشكاوي...</Text>
            </View>
          ) : complaintsError ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorTitle}>خطأ</Text>
              <Text style={styles.errorText}>{complaintsError}</Text>
            </View>
          ) : complaints.length === 0 ? (
            <Text style={styles.emptyText}>ما في شكاوي لحد الآن.</Text>
          ) : (
            complaints
              .slice()
              .reverse()
              .map((c, idx) => (
                <View
                  key={`cp-${c?.id ?? c?.Id ?? "x"}-${idx}`} // ✅ FIX unique key
                  style={styles.card}
                >
                  <View style={styles.row}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {c?.title ?? c?.Title ?? "Complaint"}
                    </Text>
                    <Text style={styles.badge}>{c?.status ?? c?.Status ?? "Pending"}</Text>
                  </View>

                  <Text style={styles.cardDesc}>{c?.description ?? c?.Description ?? ""}</Text>

                  <Text style={styles.meta}>
                    #{c?.id ?? c?.Id ?? ""} • {formatDate(c?.createdAt ?? c?.CreatedAt)}
                  </Text>
                </View>
              ))
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  header: { padding: 24, paddingBottom: 16 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 14, color: colors.muted },

  typeSelector: {
    flexDirection: "row",
    paddingHorizontal: 24,
    marginBottom: 12,
    gap: 12,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.muted,
    backgroundColor: colors.card,
    alignItems: "center",
  },
  typeButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  typeButtonText: { fontSize: 15, fontWeight: "700", color: colors.text },
  typeButtonTextActive: { color: "#FFF" },

  form: { paddingHorizontal: 24, paddingBottom: 10 },
  inputGroup: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 6 },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  textArea: { height: 120, textAlignVertical: "top" },

  listBox: {
    marginTop: 6,
    marginHorizontal: 24,
    borderRadius: 16,
    padding: 12,
    backgroundColor: "#DCEAF7",
    borderWidth: 1,
    borderColor: "#cfe0f0",
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  listTitle: { fontSize: 16, fontWeight: "900", color: "#123" },
  refreshText: { fontSize: 13, fontWeight: "800", color: colors.primary },

  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#eef2f6",
  },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  cardTitle: { fontSize: 14, fontWeight: "800", flex: 1 },
  badge: {
    fontSize: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "#f4f4f4",
    overflow: "hidden",
  },
  cardDesc: { marginTop: 8, color: "#333" },
  meta: { marginTop: 8, fontSize: 12, color: "#777" },

  emptyText: { color: "#345", fontWeight: "700", paddingVertical: 6 },

  errorBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ffd2d2",
    backgroundColor: "#fff5f5",
  },
  errorTitle: { fontWeight: "900", marginBottom: 4 },
  errorText: { color: "#b00020" },
});
