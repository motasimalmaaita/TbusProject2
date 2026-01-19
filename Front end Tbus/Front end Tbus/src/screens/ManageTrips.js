// src/screens/ManageTrips.js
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

import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

import {
  cancelTrip,
  createTrip,
  editTrip,
  getAllTrips,
  pickTripId,
} from "../api/trip.service";

// ✅ إشعارات (In-App)
import { notifyAllStudents, notifyUser } from "../api/notification.service";

// ✅ للموبايل فقط
import DateTimePicker from "@react-native-community/datetimepicker";

function showAlert(title, message) {
  if (Platform.OS === "web") window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

const normalizeStatus = (s) => String(s ?? "").trim().toLowerCase();

// ✅ التقط الوقت من أي شكل (خصوصًا scheduleTime)
const pickScheduleTime = (x) =>
  x?.scheduleTime ??
  x?.ScheduleTime ??
  x?.tripTime ??
  x?.TripTime ??
  x?.time ??
  x?.Time ??
  "-";

/** ✅ تحويل Date إلى yyyy-mm-ddTHH:MM (مناسب لـ datetime-local) */
const pad2 = (n) => String(n).padStart(2, "0");
const dateToLocalInput = (d) => {
  if (!(d instanceof Date) || isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = pad2(d.getMonth() + 1);
  const dd = pad2(d.getDate());
  const hh = pad2(d.getHours());
  const mi = pad2(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
};

/** ✅ تحويل قيمة datetime-local إلى Date (Local) */
const localInputToDate = (s) => {
  const v = String(s ?? "").trim();
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  return d;
};

/** ✅ قيود مواعيد الرحلات */
const BUSINESS_START_HOUR = 7; // 07:00
const BUSINESS_END_HOUR = 16; // 16:00 (4PM)
const FRIDAY = 5; // 0 Sun ... 5 Fri ... 6 Sat

// ===========================
// ✅ Helpers آمنة
// ===========================
const toInt = (x) => {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
};

// ✅ مفتاح مقارنة وقت الرحلة بالدقيقة "YYYY-MM-DDTHH:MM"
const toMinuteKey = (value) => {
  if (value == null) return "";
  const d = value instanceof Date ? value : new Date(String(value));
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(
    d.getDate()
  )}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

// ✅ بصمة للرحلة حتى لو id=0 (للتعديل)
const tripFingerprint = (trip) => {
  const bus = toInt(trip?.busId ?? trip?.BusId);
  const drv = toInt(trip?.driverId ?? trip?.DriverId);
  const timeKey = toMinuteKey(pickScheduleTime(trip));
  const status = String(trip?.status ?? trip?.Status ?? "").trim().toLowerCase();
  return `${bus}|${drv}|${timeKey}|${status}`;
};

export default function ManageTrips() {
  const { language } = useLanguage();
  const t = (ar, en) => (language === "ar" ? ar : en);

  const [tab, setTab] = useState("list"); // list | form
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [trips, setTrips] = useState([]);
  const [search, setSearch] = useState("");

  // form
  const emptyForm = {
    id: 0,
    tripId: 0,
    busId: "",
    driverId: "",
    startPoint: "",
    destination: "",
    tripTime: "",
    status: "Scheduled",
    notes: "",
    price: "",
  };

  const [form, setForm] = useState(emptyForm);

  // ✅ نحتفظ ببصمة الرحلة الأصلية عند فتح edit (حتى لو id=0)
  const [editingFp, setEditingFp] = useState("");

  // ✅ pickers للموبايل
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const formDate = useMemo(
    () => localInputToDate(form.tripTime),
    [form.tripTime]
  );

  const loadTrips = async () => {
    try {
      setLoading(true);
      const data = await getAllTrips();
      setTrips(Array.isArray(data) ? data : []);
    } catch (e) {
      showAlert(t("خطأ", "Error"), e?.message || "Failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrips();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return trips;

    return trips.filter((x) => {
      const id = String(pickTripId(x));
      const status = String(x?.status ?? x?.Status ?? "").toLowerCase();
      const time = String(pickScheduleTime(x)).toLowerCase();

      const busId = String(x?.busId ?? x?.BusId ?? "").toLowerCase();
      const driverId = String(x?.driverId ?? x?.DriverId ?? "").toLowerCase();

      const start = String(x?.startPoint ?? x?.StartPoint ?? "").toLowerCase();
      const dest = String(x?.destination ?? x?.Destination ?? "").toLowerCase();

      return (
        id.includes(q) ||
        start.includes(q) ||
        dest.includes(q) ||
        status.includes(q) ||
        time.includes(q) ||
        busId.includes(q) ||
        driverId.includes(q)
      );
    });
  }, [trips, search]);

  const stats = useMemo(() => {
    let total = trips.length;
    let scheduled = 0;
    let cancelled = 0;

    for (const x of trips) {
      const s = normalizeStatus(x?.status ?? x?.Status);
      if (s.includes("cancel")) cancelled++;
      else if (s.includes("sched") || s === "scheduled") scheduled++;
    }
    return { total, scheduled, cancelled };
  }, [trips]);

  const openCreate = () => {
    setForm(emptyForm);
    setEditingFp("");
    setTab("form");
  };

  const openEdit = (trip) => {
    setEditingFp(tripFingerprint(trip));

    setForm({
      ...emptyForm,
      tripId: pickTripId(trip),
      busId: String(trip?.busId ?? trip?.BusId ?? ""),
      driverId: String(trip?.driverId ?? trip?.DriverId ?? ""),
      tripTime: String(pickScheduleTime(trip) ?? ""),
      status: String(trip?.status ?? trip?.Status ?? "Scheduled"),
      startPoint: String(trip?.startPoint ?? trip?.StartPoint ?? ""),
      destination: String(trip?.destination ?? trip?.Destination ?? ""),
    });

    setTab("form");
  };

  /** ✅ تحقّق قيود الوقت والتاريخ */
  const validateTripDateTime = () => {
    const dt = localInputToDate(form.tripTime);
    if (!dt) throw new Error(t("الوقت مطلوب", "Trip date/time is required"));

    const now = new Date(Date.now() - 30 * 1000);

    if (dt.getTime() < now.getTime()) {
      throw new Error(
        t(
          "ممنوع إنشاء رحلة بتاريخ/وقت قديم. اختاري موعدًا مستقبليًا.",
          "You can't create a trip in the past. Choose a future date/time."
        )
      );
    }

    if (dt.getDay() === FRIDAY) {
      throw new Error(
        t(
          "ممنوع إنشاء رحلة يوم الجمعة. اختاري يومًا آخر.",
          "Trips are not allowed on Friday. Choose another day."
        )
      );
    }

    const minutes = dt.getHours() * 60 + dt.getMinutes();
    const startMin = BUSINESS_START_HOUR * 60;
    const endMin = BUSINESS_END_HOUR * 60;

    if (minutes < startMin || minutes > endMin) {
      throw new Error(
        t(
          "مواعيد الرحلات من 7:00 صباحًا إلى 4:00 عصرًا فقط.",
          "Trips are allowed only between 7:00 AM and 4:00 PM."
        )
      );
    }
  };

  /** ✅ ممنوع نفس الباص بنفس الوقت */
  const validateNoBusOverlap = () => {
    const bus = toInt(form.busId);
    if (!bus) return;

    const dt = localInputToDate(form.tripTime);
    const timeKey = toMinuteKey(dt);
    if (!timeKey) return;

    const isEditMode = tab === "form" && !!editingFp;

    const conflict = (trips || []).some((x) => {
      const xBus = toInt(x?.busId ?? x?.BusId);
      if (xBus !== bus) return false;

      const xTimeKey = toMinuteKey(pickScheduleTime(x));
      if (xTimeKey !== timeKey) return false;

      const currentId = toInt(form.tripId);
      const otherId = toInt(pickTripId(x));

      if (isEditMode) {
        if (currentId && otherId && currentId === otherId) return false;
        const otherFp = tripFingerprint(x);
        if (editingFp && otherFp === editingFp) return false;
      }

      return true;
    });

    if (conflict) {
      throw new Error(
        t(
          "ممنوع إنشاء رحلتين لنفس الباص بنفس الوقت. غيّري الوقت أو اختاري باص آخر.",
          "You can't create two trips for the same bus at the same time. Change time or choose another bus."
        )
      );
    }
  };

  const validate = () => {
    if (!String(form.busId).trim() || !String(form.driverId).trim()) {
      throw new Error(
        t("BusId و DriverId مطلوبين", "BusId and DriverId are required")
      );
    }
    if (!String(form.tripTime).trim()) {
      throw new Error(t("الوقت مطلوب", "Time is required"));
    }

    validateTripDateTime();
    validateNoBusOverlap();
  };

  const fireNotificationsAfterCreate = async ({ driverId, busId, tripTime }) => {
    // ✅ إشعار للطلاب كلهم
    notifyAllStudents({
      type: "NewTrip",
      title: "New Trip Available",
      message: "A new trip has been added. You can now make reservations.",
      senderUserId: 0,
      receiverRole: "Student",
    }).catch((e) => console.log("notifyAllStudents(NewTrip) failed:", e?.message || e));

    // ✅ إشعار للسائق نفسه (رحلة جديدة مخصصة له)
    const drv = toInt(driverId);
    if (drv) {
      notifyUser(drv, {
        type: "NewTrip",
        title: "New Trip Assigned",
        message: `A new trip has been assigned to you (Bus: ${busId || "-"} / Time: ${tripTime || "-"})`,
        senderUserId: 0,
        receiverRole: "Driver",
      }).catch((e) => console.log("notifyUser(Driver NewTrip) failed:", e?.message || e));
    }
  };

  const onSave = async () => {
    try {
      setSaving(true);

      validate();

      const isEdit = !!editingFp;

      if (isEdit) {
        await editTrip({ ...form, id: form.tripId });
      } else {
        await createTrip(form);

        // ✅ بعد نجاح الإنشاء فقط
        fireNotificationsAfterCreate({
          driverId: form.driverId,
          busId: form.busId,
          tripTime: form.tripTime,
        });
      }

      showAlert(
        t("تم", "Done"),
        isEdit
          ? t("تم تعديل الرحلة", "Trip updated")
          : t("تم إنشاء الرحلة", "Trip created")
      );

      setTab("list");
      setForm(emptyForm);
      setEditingFp("");
      await loadTrips();
    } catch (e) {
      showAlert(t("خطأ", "Error"), e?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const onCancelTrip = async (trip) => {
    const id = pickTripId(trip);
    if (!id)
      return showAlert(
        t("خطأ", "Error"),
        t("رقم الرحلة غير موجود", "TripId missing")
      );

    const ok =
      Platform.OS === "web"
        ? window.confirm(t("هل تريد إلغاء هذه الرحلة؟", "Cancel this trip?"))
        : await new Promise((resolve) => {
            Alert.alert(
              t("تأكيد", "Confirm"),
              t("هل تريد إلغاء هذه الرحلة؟", "Cancel this trip?"),
              [
                { text: t("لا", "No"), style: "cancel", onPress: () => resolve(false) },
                { text: t("نعم", "Yes"), onPress: () => resolve(true) },
              ]
            );
          });

    if (!ok) return;

    try {
      setSaving(true);
      await cancelTrip(id);
      showAlert(t("تم", "Done"), t("تم إلغاء الرحلة", "Trip cancelled"));
      await loadTrips();
    } catch (e) {
      showAlert(t("خطأ", "Error"), e?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const HeaderTabs = () => (
    <View style={styles.tabsRow}>
      <TouchableOpacity
        onPress={() => setTab("list")}
        style={[styles.tabBtn, tab === "list" && styles.tabBtnActive]}
      >
        <Text style={[styles.tabText, tab === "list" && styles.tabTextActive]}>
          {t("عرض الرحلات", "Trips List")}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => setTab("form")}
        style={[styles.tabBtn, tab === "form" && styles.tabBtnActive]}
      >
        <Text style={[styles.tabText, tab === "form" && styles.tabTextActive]}>
          {t("إنشاء/تعديل", "Create/Edit")}
        </Text>
      </TouchableOpacity>
    </View>
  );

  // ✅ للموبايل: اختيار تاريخ
  const onPickDate = (event, selected) => {
    setShowDatePicker(false);
    if (!selected) return;

    const cur = formDate ?? new Date();
    const d = new Date(cur);
    d.setFullYear(selected.getFullYear(), selected.getMonth(), selected.getDate());

    if (d.getDay() === FRIDAY) {
      showAlert(
        t("تنبيه", "Notice"),
        t("ممنوع اختيار يوم الجمعة للرحلات.", "Friday is not allowed for trips.")
      );
      return;
    }

    setForm((p) => ({ ...p, tripTime: dateToLocalInput(d) }));
  };

  // ✅ للموبايل: اختيار وقت
  const onPickTime = (event, selected) => {
    setShowTimePicker(false);
    if (!selected) return;

    const cur = formDate ?? new Date();
    const d = new Date(cur);
    d.setHours(selected.getHours(), selected.getMinutes(), 0, 0);

    const minutes = d.getHours() * 60 + d.getMinutes();
    const startMin = BUSINESS_START_HOUR * 60;
    const endMin = BUSINESS_END_HOUR * 60;

    if (minutes < startMin || minutes > endMin) {
      showAlert(
        t("تنبيه", "Notice"),
        t(
          "مواعيد الرحلات من 7:00 صباحًا إلى 4:00 عصرًا فقط.",
          "Trips are allowed only between 7:00 AM and 4:00 PM."
        )
      );
      return;
    }

    setForm((p) => ({ ...p, tripTime: dateToLocalInput(d) }));
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>{t("إدارة الرحلات", "Manage Trips")}</Text>
        <Text style={styles.subTitle}>
          {t("إنشاء الرحلات، تعديلها، وإلغائها", "Create, edit, and cancel trips")}
        </Text>
      </View>

      <HeaderTabs />

      {tab === "list" && (
        <>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("بحث...", "Search...")}
            style={styles.search}
          />

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{stats.total}</Text>
              <Text style={styles.statLabel}>{t("إجمالي", "Total")}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{stats.scheduled}</Text>
              <Text style={styles.statLabel}>{t("Scheduled", "Scheduled")}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{stats.cancelled}</Text>
              <Text style={styles.statLabel}>{t("Cancelled", "Cancelled")}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={openCreate}>
            <Text style={styles.primaryBtnText}>
              {t("+ إنشاء رحلة جديدة", "+ Create new trip")}
            </Text>
          </TouchableOpacity>

          {loading ? (
            <ActivityIndicator style={{ marginTop: 20 }} />
          ) : filtered.length === 0 ? (
            <Text style={styles.emptyText}>
              {t("لا يوجد رحلات لعرضها", "No trips to show")}
            </Text>
          ) : (
            filtered.map((x, idx) => {
              const id = pickTripId(x);
              const time = pickScheduleTime(x);
              const status = x?.status ?? x?.Status ?? "-";

              const busId = x?.busId ?? x?.BusId ?? "-";
              const driverId = x?.driverId ?? x?.DriverId ?? "-";

              const start = x?.startPoint ?? x?.StartPoint ?? "-";
              const dest = x?.destination ?? x?.Destination ?? "-";

              const key =
                `${toInt(busId)}|${toInt(driverId)}|${toMinuteKey(time)}|` +
                String(id || idx);

              return (
                <View key={key} style={styles.tripCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tripTitle}>
                      #{id || "-"} — {start} → {dest}
                    </Text>

                    <Text style={styles.tripMeta}>
                      {t("الوقت:", "Time:")} {String(time)}
                    </Text>

                    <Text style={styles.tripMeta}>
                      {t("رقم الباص:", "Bus ID:")} {String(busId)}
                    </Text>

                    <Text style={styles.tripMeta}>
                      {t("رقم السائق:", "Driver ID:")} {String(driverId)}
                    </Text>

                    <Text style={styles.tripMeta}>
                      {t("الحالة:", "Status:")} {String(status)}
                    </Text>
                  </View>

                  <View style={styles.actionsCol}>
                    <TouchableOpacity
                      style={[styles.smallBtn, styles.editBtn]}
                      onPress={() => openEdit(x)}
                      disabled={saving}
                    >
                      <Text style={styles.smallBtnText}>{t("تعديل", "Edit")}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.smallBtn, styles.cancelBtn]}
                      onPress={() => onCancelTrip(x)}
                      disabled={saving}
                    >
                      <Text style={styles.smallBtnText}>{t("إلغاء", "Cancel")}</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </>
      )}

      {tab === "form" && (
        <View style={styles.formBox}>
          <Text style={styles.formTitle}>
            {editingFp ? t("تعديل رحلة", "Edit Trip") : t("إنشاء رحلة جديدة", "Create Trip")}
          </Text>

          <TextInput
            value={String(form.busId)}
            onChangeText={(v) => setForm((p) => ({ ...p, busId: v }))}
            placeholder="BusId"
            keyboardType="numeric"
            style={styles.input}
          />

          <TextInput
            value={String(form.driverId)}
            onChangeText={(v) => setForm((p) => ({ ...p, driverId: v }))}
            placeholder="DriverId"
            keyboardType="numeric"
            style={styles.input}
          />

          {Platform.OS === "web" ? (
            <View style={styles.webDateBox}>
              <Text style={styles.webLabel}>{t("تاريخ ووقت الرحلة", "Trip date & time")}</Text>

              <input
                type="datetime-local"
                value={String(form.tripTime || "")}
                onChange={(e) => setForm((p) => ({ ...p, tripTime: e.target.value }))}
                style={{
                  width: "100%",
                  padding: 12,
                  borderRadius: 10,
                  border: "1px solid #dbe4f0",
                  outline: "none",
                  fontSize: 14,
                }}
              />
            </View>
          ) : (
            <View style={{ marginBottom: 10 }}>
              <Text style={styles.mobileLabel}>{t("تاريخ ووقت الرحلة", "Trip date & time")}</Text>

              <View style={styles.mobilePickerRow}>
                <TouchableOpacity
                  style={[styles.secondaryBtn, { flex: 1 }]}
                  onPress={() => setShowDatePicker(true)}
                  disabled={saving}
                >
                  <Text style={styles.secondaryBtnText}>{t("اختيار التاريخ", "Pick date")}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.secondaryBtn, { flex: 1 }]}
                  onPress={() => setShowTimePicker(true)}
                  disabled={saving}
                >
                  <Text style={styles.secondaryBtnText}>{t("اختيار الوقت", "Pick time")}</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.pickedValue}>
                {t("القيمة:", "Value:")} {form.tripTime ? form.tripTime : "-"}
              </Text>

              {showDatePicker && (
                <DateTimePicker value={formDate ?? new Date()} mode="date" onChange={onPickDate} />
              )}
              {showTimePicker && (
                <DateTimePicker value={formDate ?? new Date()} mode="time" onChange={onPickTime} />
              )}
            </View>
          )}

          <TextInput
            value={form.status}
            onChangeText={(v) => setForm((p) => ({ ...p, status: v }))}
            placeholder="Scheduled"
            style={styles.input}
          />

          <View style={styles.formActions}>
            <TouchableOpacity
              style={[styles.primaryBtn, { flex: 1, opacity: saving ? 0.7 : 1 }]}
              onPress={onSave}
              disabled={saving}
            >
              {saving ? <ActivityIndicator /> : <Text style={styles.primaryBtnText}>{t("حفظ", "Save")}</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryBtn, { flex: 1 }]}
              onPress={() => {
                setTab("list");
                setForm(emptyForm);
                setEditingFp("");
              }}
              disabled={saving}
            >
              <Text style={styles.secondaryBtnText}>{t("رجوع", "Back")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f6fb" },
  content: { padding: 14, paddingBottom: 40 },

  headerRow: { marginBottom: 10, alignItems: "flex-end" },
  title: { fontSize: 20, fontWeight: "700", color: "#111" },
  subTitle: { marginTop: 4, color: "#666", fontSize: 12 },

  tabsRow: { flexDirection: "row", gap: 10, marginVertical: 10 },
  tabBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dbe4f0",
    alignItems: "center",
  },
  tabBtnActive: {
    backgroundColor: colors.primary ?? "#4a77c6",
    borderColor: colors.primary ?? "#4a77c6",
  },
  tabText: { color: "#222", fontWeight: "700" },
  tabTextActive: { color: "#fff" },

  search: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#dbe4f0",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },

  statsRow: { flexDirection: "row", gap: 10, marginBottom: 10 },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#dbe4f0",
    paddingVertical: 12,
    alignItems: "center",
  },
  statNum: { fontSize: 18, fontWeight: "800", color: "#2b5fb8" },
  statLabel: { marginTop: 2, color: "#666", fontSize: 12 },

  primaryBtn: {
    backgroundColor: colors.primary ?? "#4a77c6",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  primaryBtnText: { color: "#fff", fontWeight: "800" },

  emptyText: { textAlign: "center", marginTop: 20, color: "#777" },

  tripCard: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#dbe4f0",
    padding: 12,
    marginBottom: 10,
  },
  tripTitle: { fontWeight: "800", color: "#111", marginBottom: 6 },
  tripMeta: { color: "#444", fontSize: 12, marginBottom: 2 },

  actionsCol: { justifyContent: "space-between", gap: 8 },
  smallBtn: {
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  editBtn: { backgroundColor: "#2b5fb8" },
  cancelBtn: { backgroundColor: "#c24545" },
  smallBtnText: { color: "#fff", fontWeight: "800" },

  formBox: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#dbe4f0",
    padding: 12,
  },
  formTitle: { fontSize: 16, fontWeight: "800", marginBottom: 10, textAlign: "right" },

  input: {
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#dbe4f0",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },

  formActions: { flexDirection: "row", gap: 10, marginTop: 4 },

  secondaryBtn: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#dbe4f0",
  },
  secondaryBtnText: { color: "#222", fontWeight: "800" },

  webDateBox: { marginBottom: 10 },
  webLabel: { marginBottom: 6, fontWeight: "800", textAlign: "right", color: "#222" },

  mobileLabel: { marginBottom: 6, fontWeight: "800", textAlign: "right", color: "#222" },
  mobilePickerRow: { flexDirection: "row", gap: 10 },
  pickedValue: { marginTop: 8, color: "#444", fontSize: 12, textAlign: "right" },
});
