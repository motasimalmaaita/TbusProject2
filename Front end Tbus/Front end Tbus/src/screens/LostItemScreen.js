// src/screens/LostItemScreen.js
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

import DateTimePicker from "@react-native-community/datetimepicker";

import api from "../api/client";
import {
  getLostItemsByStudentId,
  pickId,
  reportLostItem,
} from "../api/lostItem.service";

import { sendNotificationToMany } from "../api/notification.service";
import { useLanguage } from "../contexts/LanguageContext";

const isAnnouncement = (desc) => String(desc || "").startsWith("ANNOUNCEMENT|");
const safeTrim = (v) => String(v ?? "").trim();

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}
function pickStudentIdFromUser(u) {
  return toInt(u?.studentId ?? u?.StudentId ?? 0);
}

export default function LostItemScreen() {
  const { language } = useLanguage();
  const t = (ar, en) => (language === "ar" ? ar : en);

  const [studentId, setStudentId] = useState("2");
  const [itemName, setItemName] = useState("");
  const [description, setDescription] = useState("");

  // ✅ Bus Number OR Driver Name
  const [busOrDriver, setBusOrDriver] = useState("");

  // ✅ بدل نصّ فقط: نخزن Date object
  const [lostDateTime, setLostDateTime] = useState(null);

  const [phone, setPhone] = useState("");

  const [loadingList, setLoadingList] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [myReports, setMyReports] = useState([]);

  // ✅ DateTimePicker UI state (mobile)
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // ===== Flash message =====
  const [flash, setFlash] = useState({ type: "", text: "" });
  const showMsg = (type, text) => {
    setFlash({ type, text });
    if (Platform.OS === "web") {
      try {
        window.alert(text);
      } catch {}
    }
    setTimeout(() => setFlash({ type: "", text: "" }), 2200);
  };

  // ✅ حاول يجيب studentId تلقائيًا من AsyncStorage (بدون ما نمنع إدخال يدوي)
  useEffect(() => {
    const loadUserFromStorage = async () => {
      try {
        const raw = await AsyncStorage.getItem("user");
        if (!raw) return;
        const u = JSON.parse(raw);
        const sid = pickStudentIdFromUser(u);
        if (sid) setStudentId(String(sid));
      } catch {
        // ignore
      }
    };
    loadUserFromStorage();
  }, []);

  /**
   * ✅ FIX 404:
   * - جرّبي دالتك getLostItemsByStudentId
   * - إذا 404 → استخدمي Swagger endpoint:
   *   GET /api/LostItem/Get:LostItemsByStudent?studentId=2
   */
  async function getLostItemsByStudent_SAFE(sid) {
    // 1) try existing service
    try {
      const res = await getLostItemsByStudentId(sid);
      return Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
    } catch (e) {
      const code = e?.response?.status;
      if (code && code !== 404) throw e; // أي خطأ غير 404 خليّه يطلع
      // 404 => fallback
    }

    // 2) fallback to swagger endpoint
    const res2 = await api.get("/api/LostItem/Get:LostItemsByStudent", {
      params: { studentId: sid },
    });
    const data2 = res2?.data;
    return Array.isArray(data2) ? data2 : Array.isArray(data2?.data) ? data2.data : [];
  }

  // ===== Load My Reports =====
  const loadMyReports = async () => {
    const id = toInt(studentId);
    if (!id) {
      setMyReports([]);
      setLoadingList(false);
      return;
    }

    setLoadingList(true);
    try {
      const data = await getLostItemsByStudent_SAFE(id);

      const arr = Array.isArray(data) ? data : [];
      const onlyReports = arr.filter(
        (x) => !isAnnouncement(x?.description ?? x?.Description)
      );

      onlyReports.sort((a, b) => {
        const da = new Date(
          a?.dateReported ?? a?.DateReported ?? a?.createdAt ?? a?.CreatedAt ?? 0
        ).getTime();
        const db = new Date(
          b?.dateReported ?? b?.DateReported ?? b?.createdAt ?? b?.CreatedAt ?? 0
        ).getTime();
        return (isNaN(db) ? 0 : db) - (isNaN(da) ? 0 : da);
      });

      setMyReports(onlyReports);
    } catch (e) {
      setMyReports([]);
      showMsg("error", t("فشل تحميل بلاغاتي", "Failed to load reports"));
      console.log("LOAD_MY_REPORTS_ERR:", e?.response?.status, e?.response?.data, e?.message);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadMyReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ===== Send Notification to Admins =====
  const notifyAdminsSafe = (info) => {
    const sid = Number(info?.studentId) || 0;
    const nm = safeTrim(info?.itemName);
    const bd = safeTrim(info?.busOrDriver);
    const ph = safeTrim(info?.phone);

    const title =
      language === "ar" ? "بلاغ مفقودات جديد 📌" : "New Lost Item Report 📌";

    const msg =
      language === "ar"
        ? `تم إرسال بلاغ مفقودات جديد.\nرقم الطالب: ${sid}\nالعنصر: ${nm || "-"}\nالباص/السائق: ${bd || "-"}\nهاتف: ${ph || "-"}`
        : `A new lost item report was submitted.\nStudent ID: ${sid}\nItem: ${nm || "-"}\nBus/Driver: ${bd || "-"}\nPhone: ${ph || "-"}`;

    // ✅ Fire-and-forget
    setTimeout(() => {
      sendNotificationToMany("Admin", {
        title,
        message: msg,
        type: "LostItemReported",
        receiverRole: "Admin",
        sentAt: new Date().toISOString(),
        isRead: false,
      }).catch((e) => console.log("ADMIN_NOTIF_ERR:", e?.message || e));
    }, 0);
  };

  const formatLostDT = (dt) => {
    if (!dt) return "";
    try {
      const d = dt instanceof Date ? dt : new Date(dt);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleString();
    } catch {
      return "";
    }
  };

  const onPickDate = (event, selectedDate) => {
    setShowDatePicker(false);
    if (event?.type === "dismissed") return;

    const d = selectedDate || new Date();
    const base = lostDateTime instanceof Date ? lostDateTime : new Date();
    const merged = new Date(d);
    merged.setHours(base.getHours() || 12);
    merged.setMinutes(base.getMinutes() || 0);
    merged.setSeconds(0);
    merged.setMilliseconds(0);
    setLostDateTime(merged);

    // بعد التاريخ نفتح الوقت
    setShowTimePicker(true);
  };

  const onPickTime = (event, selectedTime) => {
    setShowTimePicker(false);
    if (event?.type === "dismissed") return;

    const tsel = selectedTime || new Date();
    const base = lostDateTime instanceof Date ? new Date(lostDateTime) : new Date();
    base.setHours(tsel.getHours());
    base.setMinutes(tsel.getMinutes());
    base.setSeconds(0);
    base.setMilliseconds(0);
    setLostDateTime(base);
  };

  // ===== Submit Report =====
  const onSubmit = async () => {
    const sid = toInt(studentId);
    const nm = safeTrim(itemName);
    const ds = safeTrim(description);
    const bd = safeTrim(busOrDriver);
    const ph = safeTrim(phone);

    if (!sid || !nm || !ds || !ph) {
      Alert.alert(
        t("تنبيه", "Notice"),
        t("الرجاء تعبئة الحقول المطلوبة", "Please fill required fields")
      );
      return;
    }

    // ✅ Format description for admin parsing
    const formattedDesc =
      `Item:${nm} | ` +
      `Desc:${ds} | ` +
      `BusOrDriver:${bd} | ` +
      `Phone:${ph}`;

    // ✅ تاريخ + وقت (ISO)
    let dateReported = null;
    if (lostDateTime instanceof Date && !Number.isNaN(lostDateTime.getTime())) {
      dateReported = lostDateTime.toISOString();
    }

    const payload = {
      studentId: sid,
      description: formattedDesc,
      dateReported,
      status: "Reported",
    };

    setSubmitting(true);
    try {
      await reportLostItem(payload);

      showMsg("success", t("تم إرسال البلاغ ✅", "Report submitted ✅"));

      // 🔔 Send notification to Admin
      notifyAdminsSafe({
        studentId: sid,
        itemName: nm,
        busOrDriver: bd,
        phone: ph,
      });

      // Reset form
      setItemName("");
      setDescription("");
      setBusOrDriver("");
      setLostDateTime(null);
      setPhone("");

      await loadMyReports();
    } catch (e) {
      Alert.alert(t("فشل", "Failed"), e?.message || String(e));
    } finally {
      setSubmitting(false);
    }
  };

  const list = useMemo(() => myReports || [], [myReports]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
      <Text style={styles.title}>{t("الإبلاغ عن مفقودات", "Report Lost Item")}</Text>

      {flash.text ? (
        <View
          style={[
            styles.flash,
            flash.type === "success" ? styles.flashSuccess : styles.flashError,
          ]}
        >
          <Text style={styles.flashText}>{flash.text}</Text>
        </View>
      ) : null}

      <Text style={styles.label}>{t("Student ID *", "Student ID *")}</Text>
      <TextInput
        value={String(studentId)}
        onChangeText={setStudentId}
        style={styles.input}
        keyboardType="numeric"
      />

      <Text style={styles.label}>{t("اسم الشيء المفقود *", "Item name *")}</Text>
      <TextInput value={itemName} onChangeText={setItemName} style={styles.input} />

      <Text style={styles.label}>{t("الوصف *", "Description *")}</Text>
      <TextInput
        value={description}
        onChangeText={setDescription}
        style={[styles.input, styles.textArea]}
        multiline
      />

      <Text style={styles.label}>
        {t("رقم الباص أو اسم السائق", "Bus number or Driver name")}
      </Text>
      <TextInput value={busOrDriver} onChangeText={setBusOrDriver} style={styles.input} />

      {/* ✅ Date + Time Picker */}
      <Text style={styles.label}>{t("تاريخ ووقت الفقدان", "Lost date & time")}</Text>

      {Platform.OS === "web" ? (
        <TextInput
          value={lostDateTime ? formatLostDT(lostDateTime) : ""}
          onChangeText={(txt) => {
            const d = new Date(txt);
            if (!Number.isNaN(d.getTime())) setLostDateTime(d);
          }}
          style={styles.input}
          placeholder={t("مثال: 2026-01-19 10:30", "Example: 2026-01-19 10:30")}
          placeholderTextColor="#9ca3af"
        />
      ) : (
        <>
          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            style={[styles.input, styles.pickerBtn]}
          >
            <Text style={{ color: lostDateTime ? "#111" : "#6b7280", fontWeight: "800" }}>
              {lostDateTime
                ? formatLostDT(lostDateTime)
                : t("اختيار التاريخ والوقت", "Pick date & time")}
            </Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={lostDateTime instanceof Date ? lostDateTime : new Date()}
              mode="date"
              display="default"
              onChange={onPickDate}
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={lostDateTime instanceof Date ? lostDateTime : new Date()}
              mode="time"
              display="default"
              onChange={onPickTime}
            />
          )}
        </>
      )}

      <Text style={styles.label}>{t("رقم الهاتف *", "Phone *")}</Text>
      <TextInput value={phone} onChangeText={setPhone} style={styles.input} keyboardType="phone-pad" />

      <TouchableOpacity
        disabled={submitting}
        onPress={onSubmit}
        style={[styles.btn, submitting && { opacity: 0.6 }]}
      >
        {submitting ? (
          <ActivityIndicator />
        ) : (
          <Text style={styles.btnTxt}>{t("إرسال البلاغ", "Submit")}</Text>
        )}
      </TouchableOpacity>

      <View style={{ height: 18 }} />

      <Text style={styles.subTitle}>{t("بلاغاتي السابقة", "My previous reports")}</Text>

      {loadingList ? (
        <ActivityIndicator size="large" />
      ) : list.length === 0 ? (
        <Text style={styles.empty}>{t("لا يوجد بلاغات لديك حالياً", "No reports yet")}</Text>
      ) : (
        list.map((r, idx) => {
          const id = pickId(r) || idx;
          const status = r?.status ?? r?.Status ?? "—";
          const descText = String(r?.description ?? r?.Description ?? "");

          return (
            <View key={`lost-${id}-${idx}`} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>{t("بلاغ", "Report")}</Text>
                <Text style={styles.badge}>{status}</Text>
              </View>
              <Text style={styles.cardBody}>{descText}</Text>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#eef3fb", padding: 16 },
  title: { fontSize: 20, fontWeight: "900", marginBottom: 10, color: "#1d2b53" },
  subTitle: { fontSize: 16, fontWeight: "900", color: "#1d2b53", marginTop: 20 },
  label: { fontWeight: "700", marginTop: 10, marginBottom: 6, color: "#233" },

  flash: { marginBottom: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1 },
  flashSuccess: { backgroundColor: "#ecfdf5", borderColor: "#10b981" },
  flashError: { backgroundColor: "#fef2f2", borderColor: "#ef4444" },
  flashText: { fontWeight: "900", textAlign: "center" },

  input: { backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: "#dbe3f0" },
  textArea: { height: 100, textAlignVertical: "top" },

  pickerBtn: { justifyContent: "center", minHeight: 46 },

  btn: { backgroundColor: "#2f7df6", borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 14 },
  btnTxt: { color: "#fff", fontWeight: "900" },

  empty: { textAlign: "center", marginTop: 16, color: "#666" },

  card: { backgroundColor: "#fff", borderRadius: 14, padding: 14, marginTop: 10, borderWidth: 1, borderColor: "#dbe3f0" },
  cardTitle: { fontWeight: "900" },
  cardBody: { marginTop: 8, color: "#222", lineHeight: 20 },

  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: "#eef2ff", fontWeight: "800" },

  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
});
