// src/screens/AdminComplaintsAndSuggestions.js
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
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

import { getAllComplaints, updateComplaintStatus } from "../api/complaint.service";
import { deleteFeedback, getAllFeedbacks } from "../api/feedback.service";

function showAlert(title, message) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function pickIdSmart(obj) {
  if (!obj || typeof obj !== "object") return 0;

  const direct =
    obj?.feedbackId ??
    obj?.FeedbackId ??
    obj?.complaintId ??
    obj?.ComplaintId ??
    obj?.id ??
    obj?.Id;

  const directN = toInt(direct);
  if (directN > 0) return directN;

  let best = 0;
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === "object") {
      const nested = pickIdSmart(v);
      if (nested > best) best = nested;
      continue;
    }
    const key = String(k || "").toLowerCase();
    if (!key.includes("id")) continue;
    const n = toInt(v);
    if (n > best) best = n;
  }
  return best;
}

// ✅ خاص للفيدباك فقط (لا نخلط complaintId)
function pickFeedbackIdSmart(obj) {
  if (!obj || typeof obj !== "object") return 0;

  const direct =
    obj?.feedbackId ??
    obj?.FeedbackId ??
    obj?.feedbackID ??
    obj?.FeedbackID ??
    obj?.feedBackId ??
    obj?.FeedBackId ??
    obj?.id ??
    obj?.Id;

  const directN = toInt(direct);
  if (directN > 0) return directN;

  let best = 0;

  // ✅ أولوية لأي key فيه كلمة feedback + id
  for (const [k, v] of Object.entries(obj)) {
    const key = String(k || "").toLowerCase();
    if (key.includes("feedback") && key.includes("id")) {
      const n = toInt(v);
      if (n > best) best = n;
    }
  }

  // ✅ بعدها نفتّش داخل nested objects (مثل { feedback: { feedbackId: 8 } })
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object") {
      const nested = pickFeedbackIdSmart(v);
      if (nested > best) best = nested;
    }
  }

  // ✅ كحل أخير: أي id عام (بس نتأكد مش complaintId)
  if (best === 0) {
    for (const [k, v] of Object.entries(obj)) {
      const key = String(k || "").toLowerCase();
      if (!key.includes("id")) continue;
      if (key.includes("complaint")) continue; // مهم
      const n = toInt(v);
      if (n > best) best = n;
    }
  }

  return best;
}

function normalizeComplaint(c) {
  return {
    id: pickIdSmart(c),
    studentId: toInt(c?.studentId ?? c?.StudentId),
    title: String(c?.title ?? c?.Title ?? ""),
    description: String(
      c?.description ??
        c?.Description ??
        c?.details ??
        c?.Details ??
        ""
    ),
    status: String(c?.status ?? c?.Status ?? "Pending"),
    createdAt: String(
      c?.createdAt ??
        c?.CreatedAt ??
        c?.date ??
        c?.Date ??
        ""
    ),
    raw: c,
  };
}

function normalizeFeedback(f) {
  const realId = pickFeedbackIdSmart(f);

  return {
    id: realId,
    studentId: toInt(f?.studentId ?? f?.StudentId),
    rating: toInt(f?.rating ?? f?.Rating),
    comment: String(f?.comment ?? f?.Comment ?? ""),
    raw: f,
  };
}

/**
 * ✅ Web helpers
 * لأن عندكم مسافات بالـ Swagger routes مثل:
 * /api/Feedbacks/Delete Feedback?id=10
 * لازم encodeURI عشان ما يصير 404 على الويب
 */
const API_BASE = "http://localhost:5155";

const asArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.data?.result)) return res.data.result;
  return [];
};

// ✅ NEW: اقرأ التوكن من token أو @token (حتى ما يطلع hasToken:false)
async function getTokenAny() {
  const t1 = await AsyncStorage.getItem("token").catch(() => null);
  if (t1) return t1;
  const t2 = await AsyncStorage.getItem("@token").catch(() => null);
  if (t2) return t2;
  return null;
}

async function webGetJson(path, token) {
  const url = encodeURI(`${API_BASE}${path}`);
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const r = await fetch(url, { headers });
  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status} ${r.statusText}\n${txt}`);
  }
  return await r.json();
}

async function webDeleteFeedback(id, token) {
  // ✅ مطابق Swagger: /api/Feedbacks/Delete Feedback?id=10
  const url = encodeURI(
    `${API_BASE}/api/Feedbacks/Delete Feedback?id=${id}`
  );
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const r = await fetch(url, {
    method: "DELETE",
    headers,
  });

  if (!r.ok) {
    const txt = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status} ${r.statusText}\n${txt}`);
  }

  try {
    return await r.json();
  } catch {
    return true;
  }
}

export default function AdminComplaintsAndSuggestions() {
  const { language } = useLanguage();

  const [activeTab, setActiveTab] = useState("feedbacks");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [complaints, setComplaints] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [search, setSearch] = useState("");

  const [busyFeedbackId, setBusyFeedbackId] = useState(null);
  const [busyComplaintId, setBusyComplaintId] = useState(null);

  const loadAll = async (silent = false) => {
    try {
      if (!silent) setLoading(true);

      let complaintsRes;
      let feedbacksRes;

      if (Platform.OS === "web") {
        // ✅ للويب: اقرأ التوكن من المفتاحين
        const token = await getTokenAny();

        // complaints (خليها من service زي ما هي)
        complaintsRes = await getAllComplaints();

        // ✅ Swagger: GET /api/Feedbacks/Get:AllFeedbacks
        const raw = await webGetJson("/api/Feedbacks/Get:AllFeedbacks", token);
        feedbacksRes = asArray(raw);
      } else {
        [complaintsRes, feedbacksRes] = await Promise.all([
          getAllComplaints(),
          getAllFeedbacks(),
        ]);
      }

      const cArr = asArray(complaintsRes).map(normalizeComplaint);
      const fArr = asArray(feedbacksRes).map(normalizeFeedback);

      setComplaints(cArr);
      setFeedbacks(fArr);
    } catch (e) {
      showAlert(language === "ar" ? "خطأ" : "Error", e?.message || "Failed");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await loadAll(true);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const filteredComplaints = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return complaints;
    return complaints.filter((c) =>
      `${c.id} ${c.studentId} ${c.title} ${c.description} ${c.status}`
        .toLowerCase()
        .includes(q)
    );
  }, [complaints, search]);

  const filteredFeedbacks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return feedbacks;
    return feedbacks.filter((f) =>
      `${f.id} ${f.studentId} ${f.rating} ${f.comment}`
        .toLowerCase()
        .includes(q)
    );
  }, [feedbacks, search]);

  const confirmDelete = (onYes) => {
    Alert.alert(
      language === "ar" ? "تأكيد الحذف" : "Confirm delete",
      language === "ar"
        ? "هل أنت متأكد أنك تريد حذف هذا الاقتراح؟"
        : "Are you sure you want to delete this feedback?",
      [
        { text: language === "ar" ? "إلغاء" : "Cancel", style: "cancel" },
        {
          text: language === "ar" ? "حذف" : "Delete",
          style: "destructive",
          onPress: onYes,
        },
      ],
      { cancelable: true }
    );
  };

  const handleDeleteFeedback = async (fid) => {
    const id = toInt(fid);
    if (!id) {
      showAlert(
        language === "ar" ? "تنبيه" : "Notice",
        language === "ar"
          ? "لا يمكن حذف العنصر لأن الـ ID غير صحيح (0)."
          : "Cannot delete because ID is invalid (0)."
      );
      return;
    }

    confirmDelete(async () => {
      try {
        setBusyFeedbackId(id);

        if (Platform.OS === "web") {
          const token = await getTokenAny();
          console.log("[DELETE feedback] id:", id, "hasToken:", !!token);
          await webDeleteFeedback(id, token);
        } else {
          await deleteFeedback(id);
        }

        // ✅ حذف فوري من الواجهة
        setFeedbacks((prev) => (prev || []).filter((x) => toInt(x.id) !== id));

        showAlert(
          language === "ar" ? "تم" : "Done",
          language === "ar" ? "تم حذف الاقتراح ✅" : "Feedback deleted ✅"
        );
      } catch (e) {
        showAlert(language === "ar" ? "خطأ" : "Error", e?.message || "Delete failed");
      } finally {
        setBusyFeedbackId(null);
      }
    });
  };

  const setComplaintStatus = async (cid, status) => {
    try {
      setBusyComplaintId(cid);
      await updateComplaintStatus({ complaintId: cid, status });
      showAlert(
        language === "ar" ? "تم" : "Done",
        language === "ar" ? "تم تحديث حالة الشكوى ✅" : "Status updated ✅"
      );
      await loadAll(true);
    } catch (e) {
      showAlert(language === "ar" ? "خطأ" : "Error", e?.message || "Update failed");
    } finally {
      setBusyComplaintId(null);
    }
  };

  const statusLabel = (st) => {
    const s = String(st || "").toLowerCase().trim();
    if (s === "reviewed") return language === "ar" ? "تحت المراجعة" : "Reviewed";
    if (s === "solved" || s === "resolved") return language === "ar" ? "تم الحل" : "Solved";
    return language === "ar" ? "معلقة" : "Pending";
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>
          {language === "ar" ? "الاقتراحات والشكاوي" : "Suggestions & Complaints"}
        </Text>
        <Text style={styles.subtitle}>
          {language === "ar"
            ? "إدارة الاقتراحات (حذف) + تحديث حالة الشكاوي"
            : "Manage feedbacks (delete) + update complaints status"}
        </Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "feedbacks" && styles.tabActive]}
          onPress={() => setActiveTab("feedbacks")}
        >
          <Text style={[styles.tabText, activeTab === "feedbacks" && styles.tabTextActive]}>
            {language === "ar" ? "اقتراحات" : "Feedbacks"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "complaints" && styles.tabActive]}
          onPress={() => setActiveTab("complaints")}
        >
          <Text style={[styles.tabText, activeTab === "complaints" && styles.tabTextActive]}>
            {language === "ar" ? "شكاوي" : "Complaints"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder={language === "ar" ? "بحث..." : "Search..."}
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={colors.muted}
        />
      </View>

      {loading && complaints.length === 0 && feedbacks.length === 0 ? (
        <View style={{ padding: 24, alignItems: "center" }}>
          <ActivityIndicator size="large" />
        </View>
      ) : null}

      <View style={styles.content}>
        {activeTab === "feedbacks" ? (
          filteredFeedbacks.length === 0 ? (
            <Text style={styles.emptyText}>{language === "ar" ? "لا توجد اقتراحات" : "No feedbacks"}</Text>
          ) : (
            filteredFeedbacks.map((f, idx) => {
              const canDelete = Number(f.id) > 0;
              const isBusy = busyFeedbackId === f.id;

              return (
                <View key={`${f.id}-${f.studentId}-${idx}`} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.cardTitle}>
                      {language === "ar" ? "اقتراح #" : "Feedback #"}
                      {Number(f.id) > 0 ? f.id : idx + 1}
                    </Text>

                    <TouchableOpacity
                      onPress={() => handleDeleteFeedback(f.id)}
                      disabled={!canDelete || isBusy}
                      style={[styles.dangerBtn, (!canDelete || isBusy) && { opacity: 0.5 }]}
                    >
                      <Text style={styles.dangerBtnText}>
                        {isBusy ? "..." : language === "ar" ? "حذف" : "Delete"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Row label="👤 StudentId:" value={String(f.studentId)} />
                  <Row label={language === "ar" ? "⭐ التقييم:" : "⭐ Rating:"} value={String(f.rating)} />
                  <Row label={language === "ar" ? "📝 التعليق:" : "📝 Comment:"} value={f.comment || "-"} />

                  {!canDelete ? (
                    <Text style={styles.note}>
                      {language === "ar"
                        ? "ملاحظة: لا يمكن الحذف لأن الـ ID غير ظاهر من الباك اند."
                        : "Note: Cannot delete because ID is missing."}
                    </Text>
                  ) : null}
                </View>
              );
            })
          )
        ) : filteredComplaints.length === 0 ? (
          <Text style={styles.emptyText}>{language === "ar" ? "لا توجد شكاوي" : "No complaints"}</Text>
        ) : (
          filteredComplaints.map((c, idx) => {
            const isBusy = busyComplaintId === c.id;
            return (
              <View key={`${c.id}-${c.studentId}-${idx}`} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>
                    {language === "ar" ? "شكوى #" : "Complaint #"}
                    {c.id}
                  </Text>

                  <View style={styles.statusPill}>
                    <Text style={styles.statusPillText}>{statusLabel(c.status)}</Text>
                  </View>
                </View>

                <Row label="👤 StudentId:" value={String(c.studentId)} />
                <Row label={language === "ar" ? "🧾 العنوان:" : "🧾 Title:"} value={c.title || "-"} />
                <Row label={language === "ar" ? "📝 الوصف:" : "📝 Description:"} value={c.description || "-"} />
                <Row label={language === "ar" ? "📌 الحالة:" : "📌 Status:"} value={c.status || "-"} />
                <Row label={language === "ar" ? "⏰ التاريخ:" : "⏰ Created:"} value={c.createdAt || "-"} />

                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    style={[styles.actionBtn, isBusy && { opacity: 0.6 }]}
                    disabled={isBusy}
                    onPress={() => setComplaintStatus(c.id, "Pending")}
                  >
                    <Text style={styles.actionBtnText}>{language === "ar" ? "معلقة" : "Pending"}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, isBusy && { opacity: 0.6 }]}
                    disabled={isBusy}
                    onPress={() => setComplaintStatus(c.id, "Reviewed")}
                  >
                    <Text style={styles.actionBtnText}>{language === "ar" ? "تحت المراجعة" : "Reviewed"}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.actionBtn, isBusy && { opacity: 0.6 }]}
                    disabled={isBusy}
                    onPress={() => setComplaintStatus(c.id, "Solved")}
                  >
                    <Text style={styles.actionBtnText}>{language === "ar" ? "تم الحل" : "Solved"}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  header: { padding: 24, paddingBottom: 10 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 13, color: colors.muted },

  tabs: { flexDirection: "row", paddingHorizontal: 24, marginBottom: 12, gap: 8 },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: colors.card,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  tabActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  tabText: { fontSize: 14, fontWeight: "700", color: colors.text },
  tabTextActive: { color: "#FFF" },

  searchContainer: { paddingHorizontal: 24, marginBottom: 10 },
  searchInput: {
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 16,
  },

  content: { paddingHorizontal: 24, paddingTop: 6 },
  emptyText: { paddingTop: 20, textAlign: "center", color: colors.muted, fontSize: 16 },

  card: { backgroundColor: colors.card, borderRadius: 12, padding: 16, marginBottom: 14, elevation: 2 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  cardTitle: { fontSize: 18, fontWeight: "800", color: colors.text },

  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8, gap: 10 },
  rowLabel: { fontSize: 13, color: colors.muted },
  rowValue: { fontSize: 13, fontWeight: "700", color: colors.text, flex: 1, textAlign: "right" },

  dangerBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#ffb4b4",
    backgroundColor: "#fff5f5",
  },
  dangerBtnText: { color: "#b00020", fontWeight: "900" },

  actionsRow: { flexDirection: "row", gap: 8, marginTop: 12, justifyContent: "flex-start", flexWrap: "wrap" },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#eef2ff",
    borderWidth: 1,
    borderColor: "#dbe4ff",
  },
  actionBtnText: { fontWeight: "900", color: "#1f2a44" },

  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "#f4f4f4",
    borderWidth: 1,
    borderColor: "#e6e6e6",
  },
  statusPillText: { fontWeight: "900", color: "#333", fontSize: 12 },

  note: { marginTop: 10, color: colors.muted, fontSize: 12, lineHeight: 16 },
});
