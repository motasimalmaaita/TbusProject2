// src/screens/FeedbackScreen.js
import { useCallback, useMemo, useState } from "react";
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

import colors from "../config/theme";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";

import { submitComplaint } from "../api/complaint.service";
import { submitFeedback } from "../api/feedback.service";

// ✅ Admin notifications (safe)
import { notifyAllAdmins } from "../api/notification.service";

function showAlert(title, message) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function pickStudentId(u) {
  return toInt(u?.studentId ?? u?.StudentId ?? u?.id ?? u?.Id ?? u?.userId ?? u?.UserId ?? 0);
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

// ✅ fire-and-forget admin notification
function notifyAdminsSafe({ senderUserId, title, message, type }) {
  setTimeout(() => {
    notifyAllAdmins({
      title: title || "T-Bus",
      message: message || "",
      senderUserId: toInt(senderUserId) || 0,
      type: type || "General",
    }).catch(() => {});
  }, 0);
}

export default function FeedbackScreen() {
  const { language } = useLanguage();
  const { user } = useAuth();

  const studentId = useMemo(() => pickStudentId(user) || 1, [user]);
  const studentName = useMemo(() => pickStudentName(user), [user]);

  const t = useMemo(
    () => ({
      title: language === "ar" ? "إرسال ملاحظة / اقتراح / شكوى" : "Send Feedback / Suggestion / Complaint",
      feedback: language === "ar" ? "ملاحظة" : "Feedback",
      suggestion: language === "ar" ? "اقتراح" : "Suggestion",
      complaint: language === "ar" ? "شكوى" : "Complaint",
      placeholder: language === "ar" ? "اكتب رسالتك هنا..." : "Write your message here...",
      send: language === "ar" ? "إرسال" : "Send",
      sending: language === "ar" ? "جاري الإرسال..." : "Sending...",
      done: language === "ar" ? "تم" : "Done",
      sentOk: language === "ar" ? "تم إرسال رسالتك بنجاح ✅" : "Sent successfully ✅",
      error: language === "ar" ? "خطأ" : "Error",
      required: language === "ar" ? "الرجاء كتابة الرسالة" : "Please write a message",
    }),
    [language]
  );

  const [mode, setMode] = useState("Feedback"); // Feedback | Suggestion | Complaint
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const send = useCallback(async () => {
    const msg = (text || "").trim();
    if (!msg) {
      showAlert(t.error, t.required);
      return;
    }

    try {
      setLoading(true);

      // ✅ Complaint => complaint.service
      if (mode === "Complaint") {
        await submitComplaint({
          studentId,
          title: language === "ar" ? "شكوى" : "Complaint",
          description: msg,
        });

        notifyAdminsSafe({
          senderUserId: studentId,
          type: "Complaint",
          title: "New Complaint",
          message: `New complaint from ${studentName || `Student #${studentId}`}`,
        });

        showAlert(t.done, t.sentOk);
        setText("");
        setMode("Feedback");
        return;
      }

      // ✅ Feedback/Suggestion => feedback.service
      // (نفس جدول Feedback عندك)
      await submitFeedback({
        studentId,
        rating: 5,
        comment: msg,
      });

      notifyAdminsSafe({
        senderUserId: studentId,
        type: mode === "Suggestion" ? "Feedback" : "Feedback",
        title: mode === "Suggestion" ? "New Suggestion" : "New Feedback",
        message: `New ${mode.toLowerCase()} from ${studentName || `Student #${studentId}`}`,
      });

      showAlert(t.done, t.sentOk);
      setText("");
      setMode("Feedback");
    } catch (e) {
      showAlert(t.error, e?.message || String(e));
    } finally {
      setLoading(false);
    }
  }, [text, mode, t, language, studentId, studentName]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <Text style={styles.header}>{t.title}</Text>

      <View style={styles.typeRow}>
        <TouchableOpacity
          onPress={() => setMode("Feedback")}
          style={[styles.chip, mode === "Feedback" && styles.chipActive]}
          disabled={loading}
        >
          <Text style={[styles.chipText, mode === "Feedback" && styles.chipTextActive]}>
            {t.feedback}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setMode("Suggestion")}
          style={[styles.chip, mode === "Suggestion" && styles.chipActive]}
          disabled={loading}
        >
          <Text style={[styles.chipText, mode === "Suggestion" && styles.chipTextActive]}>
            {t.suggestion}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setMode("Complaint")}
          style={[styles.chip, mode === "Complaint" && styles.chipActive]}
          disabled={loading}
        >
          <Text style={[styles.chipText, mode === "Complaint" && styles.chipTextActive]}>
            {t.complaint}
          </Text>
        </TouchableOpacity>
      </View>

      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t.placeholder}
        placeholderTextColor="#999"
        style={[styles.input, { height: 140, textAlignVertical: "top" }]}
        multiline
        editable={!loading}
      />

      <TouchableOpacity
        onPress={send}
        disabled={loading}
        style={[styles.btn, loading && { opacity: 0.75 }]}
      >
        {loading ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <ActivityIndicator />
            <Text style={styles.btnText}>{t.sending}</Text>
          </View>
        ) : (
          <Text style={styles.btnText}>{t.send}</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors?.background || "#fff", padding: 16 },
  header: { fontSize: 22, fontWeight: "900", color: colors?.primary || "#111", marginBottom: 14 },

  typeRow: { flexDirection: "row", gap: 10, marginBottom: 12, flexWrap: "wrap" },

  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#fff",
  },
  chipActive: {
    backgroundColor: colors?.primary || "#2e7d32",
    borderColor: colors?.primary || "#2e7d32",
  },
  chipText: { color: "#333", fontWeight: "800" },
  chipTextActive: { color: "#fff" },

  input: {
    borderWidth: 1,
    borderColor: "#e7e7e7",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: colors?.text || "#111",
    backgroundColor: "#fff",
  },

  btn: {
    marginTop: 12,
    backgroundColor: colors?.primary || "#2e7d32",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
  },
  btnText: { color: "#fff", fontWeight: "900" },
});
