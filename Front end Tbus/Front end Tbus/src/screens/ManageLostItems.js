// src/screens/ManageLostItems.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  createFoundAnnouncement,
  deleteLostItem,
  getAllLostItems,
  getFoundAnnouncements,
  parseAnnouncementFromDescription,
  updateLostItemStatus,
} from "../api/lostItem.service";

import { useLanguage } from "../contexts/LanguageContext";

// ✅ إشعارات
import {
  sendNotificationToMany,
  sendNotificationToStudent,
} from "../api/notification.service";

const asArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

const pickId = (x) =>
  x?.itemId ??
  x?.ItemId ??
  x?.lostItemId ??
  x?.LostItemId ??
  x?.id ??
  x?.Id ??
  0;

const pickStudentId = (x) =>
  x?.studentId ?? x?.StudentId ?? x?.stuId ?? x?.StuId ?? 0;

const pickDesc = (x) => String(x?.description ?? x?.Description ?? "");
const pickStatus = (x) => String(x?.status ?? x?.Status ?? "").trim();

const pickDate = (x) =>
  x?.dateReported ??
  x?.DateReported ??
  x?.createdAt ??
  x?.CreatedAt ??
  x?.updatedAt ??
  x?.UpdatedAt ??
  "";

function parseStudentLostDesc(desc) {
  const s = String(desc || "");
  const get = (key) => {
    const idx = s.indexOf(`${key}:`);
    if (idx === -1) return "";
    const rest = s.slice(idx + key.length + 1);
    const end = rest.indexOf("|");
    return (end === -1 ? rest : rest.slice(0, end)).trim();
  };
  return {
    item: get("Item"),
    desc: get("Desc"),
    bus: get("Bus"),
    phone: get("Phone"),
  };
}

const formatDateTime = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleString();
};

export default function ManageLostItems() {
  const { language } = useLanguage();
  const t = (ar, en) => (language === "ar" ? ar : en);

  const [tab, setTab] = useState("reports"); // reports | announcements

  // ===== Reports state =====
  const [lostItems, setLostItems] = useState([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [searchReports, setSearchReports] = useState("");

  // ===== Announcements state =====
  const [annLoading, setAnnLoading] = useState(true);
  const [annSaving, setAnnSaving] = useState(false);
  const [annDeletingId, setAnnDeletingId] = useState(null);
  const [annSearch, setAnnSearch] = useState("");
  const [annList, setAnnList] = useState([]);

  // form
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [busNumber, setBusNumber] = useState("");
  const [time, setTime] = useState("");

  // ✅ رسالة داخل الصفحة بدل Alert (مفيد على الويب)
  const [annNotice, setAnnNotice] = useState({ type: "", text: "" });
  const showNotice = (type, text) => {
    setAnnNotice({ type, text });
    setTimeout(() => setAnnNotice({ type: "", text: "" }), 3500);
  };

  // ✅ admin user info (عشان senderUserId)
  const [adminUserId, setAdminUserId] = useState(0);

  useEffect(() => {
    const loadAdmin = async () => {
      try {
        const rawUser = await AsyncStorage.getItem("user");
        if (rawUser) {
          const u = JSON.parse(rawUser);
          const id =
            u?.id ??
            u?.Id ??
            u?.userId ??
            u?.UserId ??
            u?.adminId ??
            u?.AdminId ??
            0;
          setAdminUserId(Number(id) || 0);
        }
      } catch {
        // ignore
      }
    };
    loadAdmin();
  }, []);

  // =========================
  // Fetch Reports
  // =========================
  const fetchLostItems = async () => {
    try {
      setLoadingReports(true);
      const res = await getAllLostItems();
      const arr = asArray(res);

      // نستبعد الإعلانات
      const onlyStudentReports = arr.filter(
        (x) => !pickDesc(x).startsWith("ANNOUNCEMENT|")
      );
      setLostItems(onlyStudentReports);
    } catch (e) {
      console.log("FETCH LOST ITEMS ERROR:", e?.message || e);
    } finally {
      setLoadingReports(false);
    }
  };

  // =========================
  // Fetch Announcements
  // =========================
  const fetchAnnouncements = async () => {
    try {
      setAnnLoading(true);
      const data = await getFoundAnnouncements();
      // بعض الخدمات ترجع {data: []}
      const arr = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      setAnnList(arr);
    } catch (e) {
      console.log("FETCH ANNOUNCEMENTS ERROR:", e?.message || e);
    } finally {
      setAnnLoading(false);
    }
  };

  useEffect(() => {
    fetchLostItems();
    fetchAnnouncements();
  }, []);

  // =========================
  // Reports filtering
  // =========================
  const filteredReports = useMemo(() => {
    const q = searchReports.trim().toLowerCase();
    if (!q) return lostItems;

    return lostItems.filter((it) => {
      const id = String(pickId(it));
      const sid = String(pickStudentId(it));
      const status = pickStatus(it).toLowerCase();
      const desc = pickDesc(it).toLowerCase();
      return (
        id.includes(q) ||
        sid.includes(q) ||
        status.includes(q) ||
        desc.includes(q)
      );
    });
  }, [lostItems, searchReports]);

  // =========================
  // Announcements filtering
  // =========================
  const filteredAnnouncements = useMemo(() => {
    const q = annSearch.trim().toLowerCase();
    if (!q) return annList;

    return annList.filter((x) => {
      const id = String(pickId(x));
      const raw = pickDesc(x);
      const parsed = parseAnnouncementFromDescription(raw) || {};
      const all = `${id} ${parsed.title || ""} ${parsed.message || ""} ${
        parsed.busNumber || parsed.bus || ""
      } ${parsed.time || ""}`.toLowerCase();
      return all.includes(q);
    });
  }, [annList, annSearch]);

  // =========================
  // ✅ إرسال إشعار للطالب عند تحديث حالة البلاغ (Fire-and-forget)
  // =========================
  const notifyStudentStatusUpdated = async (item, newStatus) => {
    try {
      const studentId = Number(pickStudentId(item)) || 0;
      if (!studentId) return;

      const parsed = parseStudentLostDesc(pickDesc(item));
      const itemName = parsed?.item ? ` (${parsed.item})` : "";
      const title =
        language === "ar" ? "تحديث بلاغ المفقودات" : "Lost item status updated";
      const msg =
        language === "ar"
          ? `تم تحديث حالة بلاغك إلى: ${newStatus}${itemName}`
          : `Your report status was updated to: ${newStatus}${itemName}`;

      // ✅ لا توقف اليوزر إذا فشل الإشعار
      await sendNotificationToStudent(studentId, {
        title,
        message: msg,
        adminId: adminUserId || 0,
        senderUserId: adminUserId || 0,
        receiverRole: "student",
        type: "LostItemStatusUpdated",
        sentAt: new Date().toISOString(),
        isRead: false,
      });
    } catch (e) {
      console.log("NOTIFY STUDENT ERROR:", e?.message || e);
    }
  };

  // =========================
  // Update status for report
  // =========================
  const setStatus = async (item, newStatus) => {
    const itemId = pickId(item);
    if (!itemId) return;

    try {
      setSavingId(itemId);

      await updateLostItemStatus(itemId, newStatus);

      setLostItems((prev) =>
        prev.map((x) =>
          String(pickId(x)) === String(itemId) ? { ...x, status: newStatus } : x
        )
      );

      // ✅ إشعار للطالب نفسه فقط (Fire-and-forget)
      notifyStudentStatusUpdated(item, newStatus);
    } catch (e) {
      console.log("UPDATE STATUS ERROR:", e?.message || e);
      showNotice(
        "error",
        e?.message || t("فشل تحديث الحالة", "Failed to update status")
      );
    } finally {
      setSavingId(null);
    }
  };

  // =========================
  // ✅ إرسال إشعار لكل الطلاب عند نشر إعلان
  // =========================
  const notifyAllStudentsNewAnnouncement = async (ttl, msg) => {
    try {
      await sendNotificationToMany("students", {
        title: ttl || "New Announcement",
        message: msg || "",
        adminId: adminUserId || 0,
        senderUserId: adminUserId || 0,
        receiverRole: "student",
        type: "NewAnnouncement",
        sentAt: new Date().toISOString(),
        isRead: false,
      });
    } catch (e) {
      console.log("NOTIFY MANY ERROR:", e?.message || e);
    }
  };

  // =========================
  // Create Announcement
  // =========================
  const handleCreateAnnouncement = async () => {
    setAnnNotice({ type: "", text: "" });

    const ttl = String(title || "").trim();
    const msg = String(message || "").trim();

    if (!ttl || !msg) {
      showNotice(
        "error",
        t("الرجاء تعبئة عنوان ومحتوى الإعلان", "Please fill title and message")
      );
      return;
    }

    try {
      setAnnSaving(true);

      await createFoundAnnouncement({
        title: ttl,
        message: msg,
        busNumber: String(busNumber || "").trim(),
        time: String(time || "").trim(),
      });

      showNotice("success", t("تم نشر الإعلان ✅", "Announcement published ✅"));

      // ✅ إشعار لكل الطلاب (Fire-and-forget)
      notifyAllStudentsNewAnnouncement(
        language === "ar" ? "إعلان جديد" : "New Announcement",
        `${ttl} - ${msg}`
      );

      setTitle("");
      setMessage("");
      setBusNumber("");
      setTime("");

      await fetchAnnouncements();
    } catch (e) {
      console.log("CREATE ANN ERROR:", e?.message || e);
      showNotice(
        "error",
        (e?.message || "").toString() || t("فشل نشر الإعلان", "Publish failed")
      );
    } finally {
      setAnnSaving(false);
    }
  };

  // =========================
  // Delete Announcement (حذف فعلي + Refresh)
  // =========================
  const handleDeleteAnnouncement = async (item) => {
    const id = pickId(item);
    if (!id) return;

    try {
      setAnnDeletingId(id);

      // ✅ حذف من السيرفر
      await deleteLostItem(id);

      // ✅ تحديث محلي سريع
      setAnnList((prev) => prev.filter((x) => String(pickId(x)) !== String(id)));

      // ✅ تأكيد من السيرفر
      await fetchAnnouncements();

      showNotice("success", t("تم حذف الإعلان ✅", "Announcement deleted ✅"));
    } catch (e) {
      console.log("DELETE ANN ERROR:", e?.message || e);

      // ✅ لو كان انحذف مسبقًا: احذفيه من الواجهة واعملي Refresh
      const msg = String(e?.message || "");
      if (msg.includes("404")) {
        setAnnList((prev) => prev.filter((x) => String(pickId(x)) !== String(id)));
        await fetchAnnouncements();
        showNotice("success", t("تم حذف الإعلان ✅", "Announcement deleted ✅"));
      } else {
        showNotice("error", e?.message || t("فشل الحذف", "Delete failed"));
      }
    } finally {
      setAnnDeletingId(null);
    }
  };

  const isLoading = tab === "reports" ? loadingReports : annLoading;

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>{t("جاري التحميل...", "Loading...")}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{t("إدارة المفقودات", "Manage Lost Items")}</Text>

      <Text style={styles.subTitle}>
        {t(
          "إدارة بلاغات الطلاب + نشر إعلانات عن الأشياء التي تم العثور عليها",
          "Manage student reports + publish found-item announcements"
        )}
      </Text>

      {/* Tabs */}
      <View style={styles.chipsRow}>
        <TouchableOpacity
          onPress={() => setTab("reports")}
          style={[styles.chip, tab === "reports" && styles.chipActive]}
        >
          <Text style={[styles.chipText, tab === "reports" && styles.chipTextActive]}>
            {t("بلاغات الطلاب", "Student Reports")}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setTab("announcements")}
          style={[styles.chip, tab === "announcements" && styles.chipActive]}
        >
          <Text
            style={[
              styles.chipText,
              tab === "announcements" && styles.chipTextActive,
            ]}
          >
            {t("إعلانات الأدمن", "Admin Announcements")}
          </Text>
        </TouchableOpacity>
      </View>

      {/* REPORTS */}
      {tab === "reports" ? (
        <>
          <TextInput
            value={searchReports}
            onChangeText={setSearchReports}
            placeholder={t(
              "ابحث بالوصف/الحالة/رقم الطالب...",
              "Search by desc/status/studentId..."
            )}
            style={styles.search}
            placeholderTextColor="#9ca3af"
          />

          {filteredReports.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>{t("لا توجد نتائج", "No results")}</Text>
            </View>
          ) : (
            filteredReports.map((item, index) => {
              const itemId = pickId(item);
              const status = pickStatus(item) || "Reported";
              const sid = pickStudentId(item);
              const date = pickDate(item);
              const rawDesc = pickDesc(item);
              const parsed = parseStudentLostDesc(rawDesc);

              const cardTitle =
                parsed.item || t(`بلاغ #${index + 1}`, `Report #${index + 1}`);
              const busy = savingId === itemId;

              return (
                <View key={String(itemId || index)} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>{String(cardTitle)}</Text>
                    <View style={[styles.badge, styles.badgeGray]}>
                      <Text style={styles.badgeText}>{status}</Text>
                    </View>
                  </View>

                  <Text style={styles.metaText}>
                    {t("👤 رقم الطالب: ", "👤 StudentId: ")}
                    <Text style={styles.metaValue}>{String(sid || "-")}</Text>
                  </Text>

                  {!!parsed.bus && (
                    <Text style={styles.metaText}>
                      {t("🚌 الباص: ", "🚌 Bus: ")}
                      <Text style={styles.metaValue}>{parsed.bus}</Text>
                    </Text>
                  )}

                  {!!parsed.phone && (
                    <Text style={styles.metaText}>
                      {t("📞 الهاتف: ", "📞 Phone: ")}
                      <Text style={styles.metaValue}>{parsed.phone}</Text>
                    </Text>
                  )}

                  {!!parsed.desc && <Text style={styles.desc}>{parsed.desc}</Text>}

                  <Text style={styles.metaText}>
                    {t("📅 التاريخ: ", "📅 Date: ")}
                    <Text style={styles.metaValue}>{date ? String(date) : "-"}</Text>
                  </Text>

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      disabled={busy}
                      onPress={() => setStatus(item, "Found")}
                      style={[styles.actionBtn, styles.btnGreen, busy && { opacity: 0.6 }]}
                    >
                      {busy ? (
                        <ActivityIndicator />
                      ) : (
                        <Text style={styles.actionText}>{t("وُجد", "Found")}</Text>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      disabled={busy}
                      onPress={() => setStatus(item, "NotFound")}
                      style={[styles.actionBtn, styles.btnGray, busy && { opacity: 0.6 }]}
                    >
                      <Text style={styles.actionText}>{t("لم يُوجد", "Not Found")}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      disabled={busy}
                      onPress={() => setStatus(item, "Returned")}
                      style={[styles.actionBtn, styles.btnBlue, busy && { opacity: 0.6 }]}
                    >
                      <Text style={styles.actionText}>{t("تم تسليمه", "Returned")}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </>
      ) : (
        /* ANNOUNCEMENTS */
        <>
          <View style={styles.createBox}>
            <Text style={styles.createTitle}>
              {t("نشر إعلان عن مفقود تم العثور عليه", "Publish Found Item Announcement")}
            </Text>

            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={t("عنوان الإعلان *", "Title *")}
              style={styles.input}
              placeholderTextColor="#9ca3af"
              textAlign={language === "ar" ? "right" : "left"}
            />

            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder={t("محتوى الإعلان *", "Message *")}
              style={[styles.input, { height: 90 }]}
              placeholderTextColor="#9ca3af"
              multiline
              textAlignVertical="top"
              textAlign={language === "ar" ? "right" : "left"}
            />

            <View style={styles.twoCol}>
              <TextInput
                value={busNumber}
                onChangeText={setBusNumber}
                placeholder={t("رقم الباص (اختياري)", "Bus number (optional)")}
                style={[styles.input, { flex: 1 }]}
                placeholderTextColor="#9ca3af"
                textAlign={language === "ar" ? "right" : "left"}
              />
              <TextInput
                value={time}
                onChangeText={setTime}
                placeholder={t("الوقت (اختياري)", "Time (optional)")}
                style={[styles.input, { flex: 1 }]}
                placeholderTextColor="#9ca3af"
                textAlign={language === "ar" ? "right" : "left"}
              />
            </View>

            <TouchableOpacity
              onPress={handleCreateAnnouncement}
              disabled={annSaving}
              style={[styles.publishBtn, annSaving && { opacity: 0.7 }]}
            >
              {annSaving ? (
                <ActivityIndicator />
              ) : (
                <Text style={styles.publishText}>{t("نشر الإعلان", "Publish")}</Text>
              )}
            </TouchableOpacity>

            {/* ✅ الرسالة بدل Alert */}
            {annNotice.text ? (
              <View
                style={[
                  styles.notice,
                  annNotice.type === "success" ? styles.noticeOk : styles.noticeBad,
                ]}
              >
                <Text style={styles.noticeText}>{annNotice.text}</Text>
              </View>
            ) : null}
          </View>

          <TextInput
            value={annSearch}
            onChangeText={setAnnSearch}
            placeholder={t("ابحث بعنوان/محتوى/باص...", "Search title/message/bus...")}
            style={styles.search}
            placeholderTextColor="#9ca3af"
          />

          {filteredAnnouncements.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>{t("لا توجد إعلانات", "No announcements")}</Text>
            </View>
          ) : (
            filteredAnnouncements.map((x, idx) => {
              const id = pickId(x);
              const date = pickDate(x);
              const parsed = parseAnnouncementFromDescription(pickDesc(x)) || {};
              const deleting = annDeletingId === id;

              return (
                <View key={String(id || idx)} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>
                      {parsed.title || t(`إعلان #${idx + 1}`, `Announcement #${idx + 1}`)}
                    </Text>

                    <View style={[styles.badge, styles.badgeBlue]}>
                      <Text style={styles.badgeText}>{t("إعلان", "Announcement")}</Text>
                    </View>
                  </View>

                  {!!parsed.message && <Text style={styles.desc}>{parsed.message}</Text>}

                  {!!(parsed.busNumber || parsed.bus) && (
                    <Text style={styles.metaText}>
                      {t("🚌 الباص: ", "🚌 Bus: ")}
                      <Text style={styles.metaValue}>{parsed.busNumber || parsed.bus}</Text>
                    </Text>
                  )}

                  {!!parsed.time && (
                    <Text style={styles.metaText}>
                      {t("⏰ الوقت: ", "⏰ Time: ")}
                      <Text style={styles.metaValue}>{parsed.time}</Text>
                    </Text>
                  )}

                  <Text style={styles.metaText}>
                    {t("📅 تاريخ النشر: ", "📅 Published: ")}
                    <Text style={styles.metaValue}>{formatDateTime(date)}</Text>
                  </Text>

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      onPress={() => handleDeleteAnnouncement(x)}
                      disabled={deleting}
                      style={[styles.actionBtn, styles.btnDanger, deleting && { opacity: 0.7 }]}
                    >
                      {deleting ? (
                        <ActivityIndicator />
                      ) : (
                        <Text style={styles.actionText}>{t("حذف", "Delete")}</Text>
                      )}
                    </TouchableOpacity>
                  </View>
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
  container: { padding: 16, paddingBottom: 30, backgroundColor: "#f6f7fb" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    backgroundColor: "#f6f7fb",
  },
  loadingText: { marginTop: 10, color: "#374151" },

  title: { fontSize: 20, fontWeight: "700", textAlign: "right", color: "#1f2a44" },
  subTitle: { marginTop: 6, marginBottom: 14, textAlign: "right", color: "#6b7280" },

  chipsRow: { flexDirection: "row", gap: 10, marginBottom: 14 },
  chip: {
    flex: 1,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: "center",
  },
  chipActive: { backgroundColor: "#3b82f6", borderColor: "#3b82f6" },
  chipText: { fontWeight: "900", color: "#1f2a44" },
  chipTextActive: { color: "#fff" },

  search: {
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 14,
    textAlign: "right",
    color: "#111827",
  },

  emptyBox: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  emptyText: { textAlign: "center", color: "#6b7280" },

  card: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 12,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#1f2a44",
    flex: 1,
    textAlign: "left",
  },

  badge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  badgeGray: { backgroundColor: "#9ca3af" },
  badgeBlue: { backgroundColor: "#3b82f6" },
  badgeText: { color: "#fff", fontWeight: "900", fontSize: 12 },

  desc: { marginTop: 8, color: "#374151", lineHeight: 20, textAlign: "right" },
  metaText: { marginTop: 8, color: "#6b7280", textAlign: "right" },
  metaValue: { color: "#111827", fontWeight: "800" },

  actionsRow: { flexDirection: "row", gap: 10, marginTop: 12 },
  actionBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: "center" },
  btnGreen: { backgroundColor: "#22c55e" },
  btnGray: { backgroundColor: "#6b7280" },
  btnBlue: { backgroundColor: "#3b82f6" },
  btnDanger: { backgroundColor: "#ef4444" },
  actionText: { color: "#fff", fontWeight: "900" },

  createBox: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 14,
  },
  createTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#1f2a44",
    textAlign: "right",
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 10,
    color: "#111827",
  },
  twoCol: { flexDirection: "row", gap: 10 },

  publishBtn: {
    backgroundColor: "#22c55e",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  publishText: { color: "#fff", fontWeight: "900" },

  notice: {
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  noticeOk: { backgroundColor: "#ecfdf5", borderColor: "#10b981" },
  noticeBad: { backgroundColor: "#fef2f2", borderColor: "#ef4444" },
  noticeText: { textAlign: "right", fontWeight: "800", color: "#111827" },
});
