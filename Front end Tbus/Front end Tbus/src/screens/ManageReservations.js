// src/screens/ManageReservations.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

// ✅ دوال القراءة فقط
import {
  getAllReservationsByTripAdmin,
  getStudentReservations,
} from "../api/seatReservation.service";

// ✅ إشعارات
import { sendNotificationToStudent } from "../api/notification.service";

import PrimaryButton from "../components/PrimaryButton";
import { weeklySchedule } from "../config/dummyData";
import colors from "../config/theme";
import { useLanguage } from "../contexts/LanguageContext";

const STORAGE_KEY = "@admin_open_reservations"; // للأدمن فقط

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export default function ManageReservations({ navigation }) {
  const { language } = useLanguage();
  const [activeTab, setActiveTab] = useState("openReservation");

  // ====== Open/Close (ADMIN UI ONLY) ======
  const [selectedDay, setSelectedDay] = useState("saturday");
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedBus, setSelectedBus] = useState("");
  const [openReservations, setOpenReservations] = useState([]);
  const [closingId, setClosingId] = useState(null);

  const availableBuses = [
    "Bus 1",
    "Bus 2",
    "Bus 3",
    "Bus 4",
    "Bus 5",
    "Bus 6",
    "Bus 7",
    "Bus 8",
    "Bus 9",
    "Bus 10",
    "Bus 11",
  ];

  // ====== View (READ ONLY) ======
  const [tripIdInput, setTripIdInput] = useState("3");
  const [studentIdInput, setStudentIdInput] = useState("");
  const [busFilter, setBusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [reservations, setReservations] = useState([]);

  // ✅ جديد: حالة إرسال إشعار لكل كرت (حتى ما ينضغط مرتين)
  const [sendingId, setSendingId] = useState(null);

  const dayNames = {
    ar: {
      saturday: "السبت",
      sunday: "الأحد",
      monday: "الإثنين",
      tuesday: "الثلاثاء",
      wednesday: "الأربعاء",
      thursday: "الخميس",
    },
    en: {
      saturday: "Saturday",
      sunday: "Sunday",
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
    },
  };

  const times = weeklySchedule[selectedDay] || [];

  // =========================
  // Load / Save open reservations (ADMIN UI ONLY)
  // =========================
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setOpenReservations(JSON.parse(raw));
      } catch {}
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(openReservations));
      } catch {}
    })();
  }, [openReservations]);

  // =========================
  // Admin UI: open / close reservation (LOCAL ONLY)
  // =========================
  const handleOpenReservation = () => {
    if (!selectedDay || !selectedTime || !selectedBus) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar"
          ? "الرجاء اختيار اليوم والوقت والباص"
          : "Please select day, time, and bus"
      );
      return;
    }

    const exists = openReservations.some(
      (x) =>
        x.day === selectedDay &&
        x.time === selectedTime &&
        x.busNumber === selectedBus
    );
    if (exists) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "هذا الحجز مفتوح مسبقًا" : "Already opened"
      );
      return;
    }

    const newReservation = {
      id: Date.now().toString(),
      day: selectedDay,
      time: selectedTime,
      busNumber: selectedBus,
      status: "open",
      createdAt: new Date().toISOString().split("T")[0],
    };

    setOpenReservations((prev) => [newReservation, ...prev]);

    Alert.alert(
      language === "ar" ? "نجح" : "Success",
      language === "ar" ? "تم فتح الحجز" : "Opened",
      [
        {
          text: language === "ar" ? "حسناً" : "OK",
          onPress: () => {
            setSelectedTime("");
            setSelectedBus("");
          },
        },
      ]
    );
  };

  const handleCloseReservation = async (id) => {
    if (closingId) return;

    try {
      setClosingId(id);

      setOpenReservations((prev) => {
        const updated = prev.filter((x) => x.id !== id);
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
        return updated;
      });
    } catch (e) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar"
          ? "صار خطأ أثناء إغلاق الحجز"
          : "Failed to close reservation"
      );
    } finally {
      setClosingId(null);
    }
  };

  // =========================
  // Loaders (READ ONLY)
  // =========================
  const loadByTrip = async () => {
    const tripId = Number(tripIdInput);
    if (!Number.isFinite(tripId) || tripId <= 0) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "أدخل TripId صحيح" : "Enter a valid TripId"
      );
      return;
    }

    setLoadingList(true);
    try {
      const data = await getAllReservationsByTripAdmin(tripId);
      setReservations(Array.isArray(data) ? data : []);
    } catch (e) {
      Alert.alert(language === "ar" ? "خطأ" : "Error", e?.message || "Failed");
      setReservations([]);
    } finally {
      setLoadingList(false);
    }
  };

  const loadByStudent = async () => {
    const studentId = Number(studentIdInput);
    if (!Number.isFinite(studentId) || studentId <= 0) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "أدخل StudentId صحيح" : "Enter a valid StudentId"
      );
      return;
    }

    setLoadingList(true);
    try {
      const data = await getStudentReservations(studentId);
      setReservations(Array.isArray(data) ? data : []);
    } catch (e) {
      Alert.alert(language === "ar" ? "خطأ" : "Error", e?.message || "Failed");
      setReservations([]);
    } finally {
      setLoadingList(false);
    }
  };

  // =========================
  // Helpers: normalize + detect bus field + studentId
  // =========================
  const normalized = (v) => String(v ?? "").toLowerCase();

  const getBusFromReservation = (r) => {
    return (
      r?.busNumber ??
      r?.BusNumber ??
      r?.bus ??
      r?.Bus ??
      r?.busId ??
      r?.BusId ??
      r?.trip?.busNumber ??
      r?.trip?.bus?.busNumber ??
      r?.trip?.busId ??
      null
    );
  };

  const getStudentIdFromReservation = (r) => {
    // 👇 جربي أكبر عدد احتمالات لأنه أحيانًا بيجي studentId أو StudentId أو studentID…
    return (
      r?.studentId ??
      r?.StudentId ??
      r?.studentID ??
      r?.StudentID ??
      r?.userId ??
      r?.UserId ??
      r?.idStudent ??
      r?.IdStudent ??
      r?.student?.id ??
      r?.student?.Id ??
      0
    );
  };

  const getSeatFromReservation = (r) => r?.seatNumber ?? r?.SeatNumber ?? "-";
  const getTripFromReservation = (r) => r?.tripId ?? r?.TripId ?? "-";

  const filteredReservations = useMemo(() => {
    let list = Array.isArray(reservations) ? reservations : [];

    if (busFilter) {
      const hasAnyBus = list.some((x) => getBusFromReservation(x) != null);
      if (hasAnyBus) {
        list = list.filter((x) =>
          normalized(getBusFromReservation(x)).includes(normalized(busFilter))
        );
      }
    }

    if (!searchQuery) return list;

    const q = normalized(searchQuery);
    return list.filter((r) => {
      const id = r?.id ?? r?.Id;
      const studentId = getStudentIdFromReservation(r);
      const tripId = getTripFromReservation(r);
      const seatNumber = getSeatFromReservation(r);
      const status = r?.status ?? r?.Status;
      const bus = getBusFromReservation(r);

      return (
        normalized(id).includes(q) ||
        normalized(studentId).includes(q) ||
        normalized(tripId).includes(q) ||
        normalized(seatNumber).includes(q) ||
        normalized(status).includes(q) ||
        normalized(bus).includes(q)
      );
    });
  }, [reservations, searchQuery, busFilter]);

  const busFilterSupported = useMemo(() => {
    if (!busFilter) return true;
    return (
      filteredReservations.some((x) => getBusFromReservation(x) != null) ||
      reservations.some((x) => getBusFromReservation(x) != null)
    );
  }, [busFilter, reservations, filteredReservations]);

  // =========================
  // ✅ Send Notification (Admin -> Student)
  // =========================
  const sendDecisionNotification = async (reservation, type) => {
    // type: "confirm" | "reject"
    const studentId = toInt(getStudentIdFromReservation(reservation));
    if (!studentId) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar"
          ? "لا يوجد StudentId داخل هذا الحجز من الباك اند."
          : "No StudentId returned in this reservation from backend."
      );
      return;
    }

    if (sendingId) return;

    const seat = getSeatFromReservation(reservation);
    const trip = getTripFromReservation(reservation);
    const bus = getBusFromReservation(reservation);

    const title =
      type === "confirm"
        ? language === "ar"
          ? "تم تأكيد الحجز ✅"
          : "Reservation Confirmed ✅"
        : language === "ar"
        ? "تم رفض/إلغاء الحجز ❌"
        : "Reservation Rejected/Cancelled ❌";

    const message =
      type === "confirm"
        ? language === "ar"
          ? `تم تأكيد حجزك. (TripId: ${trip}) (Seat: ${seat})${bus ? ` (Bus: ${bus})` : ""}`
          : `Your reservation has been confirmed. (TripId: ${trip}) (Seat: ${seat})${bus ? ` (Bus: ${bus})` : ""}`
        : language === "ar"
        ? `تم رفض/إلغاء حجزك. (TripId: ${trip}) (Seat: ${seat})${bus ? ` (Bus: ${bus})` : ""}`
        : `Your reservation has been rejected/cancelled. (TripId: ${trip}) (Seat: ${seat})${bus ? ` (Bus: ${bus})` : ""}`;

    try {
      setSendingId(String(reservation?.id ?? reservation?.Id ?? studentId));

      // ✅ إرسال إشعار للطالب
      await sendNotificationToStudent(studentId, {
        title,
        message,
        sentAt: new Date().toISOString(),
      });

      // ✅ تحديث محلي “شكلي” عالواجهة فقط (بدون كسر القراءة)
      setReservations((prev) =>
        (Array.isArray(prev) ? prev : []).map((x) => {
          const xid = x?.id ?? x?.Id;
          const rid = reservation?.id ?? reservation?.Id;
          if (String(xid) !== String(rid)) return x;

          const nextStatus = type === "confirm" ? "Confirmed" : "Rejected";
          return { ...x, status: nextStatus, Status: nextStatus };
        })
      );

      Alert.alert(
        language === "ar" ? "تم" : "Done",
        language === "ar" ? "تم إرسال الإشعار للطالب" : "Notification sent to student"
      );
    } catch (e) {
      Alert.alert(language === "ar" ? "خطأ" : "Error", e?.message || "Failed");
    } finally {
      setSendingId(null);
    }
  };

  // =========================
  // UI
  // =========================
  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>
          {language === "ar" ? "إدارة الحجوزات" : "Manage Reservations"}
        </Text>
        <Text style={styles.subtitle}>
          {language === "ar"
            ? "فتح/إغلاق (محلي) + عرض (قراءة فقط) حسب TripId / StudentId"
            : "Open/Close (local) + Read-only view by TripId / StudentId"}
        </Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "openReservation" && styles.tabActive]}
          onPress={() => setActiveTab("openReservation")}
        >
          <Text style={[styles.tabText, activeTab === "openReservation" && styles.tabTextActive]}>
            {language === "ar" ? "فتح الحجز" : "Open Reservation"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "viewReservations" && styles.tabActive]}
          onPress={() => setActiveTab("viewReservations")}
        >
          <Text style={[styles.tabText, activeTab === "viewReservations" && styles.tabTextActive]}>
            {language === "ar" ? "عرض الحجوزات" : "View Reservations"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === "openReservation" ? (
        <View style={styles.tabContent}>
          <Text style={styles.sectionTitle}>
            {language === "ar" ? "فتح الحجز للطلاب" : "Open Reservation"}
          </Text>

          {/* Day */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{language === "ar" ? "اليوم *" : "Day *"}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.daySelector}>
                {Object.keys(weeklySchedule).map((dayKey) => (
                  <TouchableOpacity
                    key={dayKey}
                    style={[
                      styles.dayOption,
                      selectedDay === dayKey && styles.dayOptionSelected,
                    ]}
                    onPress={() => {
                      setSelectedDay(dayKey);
                      setSelectedTime("");
                    }}
                  >
                    <Text
                      style={[
                        styles.dayOptionText,
                        selectedDay === dayKey && styles.dayOptionTextSelected,
                      ]}
                    >
                      {dayNames[language]?.[dayKey] || dayKey}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          {/* Time */}
          {times.length > 0 && (
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{language === "ar" ? "الوقت *" : "Time *"}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.timeSelector}>
                  {times.map((time) => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeOption,
                        selectedTime === time && styles.timeOptionSelected,
                      ]}
                      onPress={() => setSelectedTime(time)}
                    >
                      <Text
                        style={[
                          styles.timeOptionText,
                          selectedTime === time && styles.timeOptionTextSelected,
                        ]}
                      >
                        {time}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>
          )}

          {/* Bus */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>{language === "ar" ? "الباص *" : "Bus *"}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.busSelector}>
                {availableBuses.map((bus) => (
                  <TouchableOpacity
                    key={bus}
                    style={[
                      styles.busOption,
                      selectedBus === bus && styles.busOptionSelected,
                    ]}
                    onPress={() => setSelectedBus(bus)}
                  >
                    <Text
                      style={[
                        styles.busOptionText,
                        selectedBus === bus && styles.busOptionTextSelected,
                      ]}
                    >
                      {bus}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>

          <PrimaryButton
            title={language === "ar" ? "فتح الحجز" : "Open Reservation"}
            onPress={handleOpenReservation}
          />

          {/* Open list */}
          <View style={styles.openReservationsList}>
            <Text style={styles.listTitle}>
              {language === "ar" ? "الحجوزات المفتوحة" : "Open Items"}
            </Text>

            {openReservations.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  {language === "ar" ? "لا توجد حجوزات مفتوحة" : "No open items"}
                </Text>
              </View>
            ) : (
              openReservations.map((reservation) => (
                <View key={reservation.id} style={styles.openReservationCard}>
                  <View style={styles.openReservationHeader}>
                    <View>
                      <Text style={styles.openReservationDay}>
                        {dayNames[language]?.[reservation.day] || reservation.day}
                      </Text>
                      <Text style={styles.openReservationTime}>{reservation.time}</Text>
                    </View>
                    <Text style={styles.openReservationBus}>{reservation.busNumber}</Text>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.closeButton,
                      closingId === reservation.id && { opacity: 0.7 },
                    ]}
                    activeOpacity={0.8}
                    disabled={closingId === reservation.id}
                    onPress={() => handleCloseReservation(reservation.id)}
                  >
                    <Text style={styles.closeButtonText}>
                      {closingId === reservation.id
                        ? language === "ar"
                          ? "جاري الإغلاق..."
                          : "Closing..."
                        : language === "ar"
                        ? "إغلاق الحجز"
                        : "Close Reservation"}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>
      ) : (
        <View style={styles.tabContent}>
          <Text style={styles.sectionTitle}>
            {language === "ar" ? "عرض الحجوزات (قراءة فقط)" : "Reservations (Read only)"}
          </Text>

          {/* Trip */}
          <View style={styles.loadRow}>
            <View style={styles.loadCol}>
              <Text style={styles.labelSmall}>TripId</Text>
              <TextInput
                style={styles.smallInput}
                value={tripIdInput}
                onChangeText={setTripIdInput}
                keyboardType="numeric"
                placeholder="3"
                placeholderTextColor={colors.muted}
              />
            </View>

            <View style={styles.loadBtn}>
              <PrimaryButton
                title={language === "ar" ? "عرض حسب رحلة" : "Load Trip"}
                onPress={loadByTrip}
              />
            </View>
          </View>

          {/* Student */}
          <View style={styles.loadRow}>
            <View style={styles.loadCol}>
              <Text style={styles.labelSmall}>StudentId</Text>
              <TextInput
                style={styles.smallInput}
                value={studentIdInput}
                onChangeText={setStudentIdInput}
                keyboardType="numeric"
                placeholder="1"
                placeholderTextColor={colors.muted}
              />
            </View>

            <View style={styles.loadBtn}>
              <PrimaryButton
                title={language === "ar" ? "عرض حسب طالب" : "Load Student"}
                onPress={loadByStudent}
              />
            </View>
          </View>

          {/* Bus Filter */}
          <View style={styles.inputGroup}>
            <Text style={styles.labelSmall}>
              {language === "ar" ? "فلترة حسب الباص (إن وُجد)" : "Filter by Bus (if available)"}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.busSelector}>
                <TouchableOpacity
                  style={[styles.busOption, !busFilter && styles.busOptionSelected]}
                  onPress={() => setBusFilter("")}
                >
                  <Text style={[styles.busOptionText, !busFilter && styles.busOptionTextSelected]}>
                    {language === "ar" ? "الكل" : "All"}
                  </Text>
                </TouchableOpacity>

                {availableBuses.map((bus) => (
                  <TouchableOpacity
                    key={bus}
                    style={[styles.busOption, busFilter === bus && styles.busOptionSelected]}
                    onPress={() => setBusFilter(bus)}
                  >
                    <Text style={[styles.busOptionText, busFilter === bus && styles.busOptionTextSelected]}>
                      {bus}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            {!!busFilter && !busFilterSupported && (
              <Text style={{ color: colors.muted, marginTop: 8 }}>
                {language === "ar"
                  ? "⚠️ الباك اند لا يرجّع رقم/معرّف الباص داخل الحجز، لذلك الفلترة حسب الباص تحتاج تعديل باك اند."
                  : "⚠️ Backend does not return bus info in reservation; filtering by bus needs backend update."}
              </Text>
            )}
          </View>

          {/* Search */}
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder={
                language === "ar"
                  ? "بحث (StudentId / TripId / Seat / Status / Bus)..."
                  : "Search (StudentId / TripId / Seat / Status / Bus)..."
              }
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={colors.muted}
            />
          </View>

          {/* List */}
          {loadingList ? (
            <View style={{ paddingVertical: 30, alignItems: "center" }}>
              <ActivityIndicator size="large" />
            </View>
          ) : (
            <View style={styles.reservationsList}>
              {filteredReservations.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    {language === "ar"
                      ? "لا توجد بيانات — جرّبي تحميل TripId أو StudentId"
                      : "No data — try loading by TripId or StudentId"}
                  </Text>
                </View>
              ) : (
                filteredReservations.map((r) => {
                  const reservationId = r?.id ?? r?.Id;
                  const seatNumber = getSeatFromReservation(r);
                  const status = r?.status ?? r?.Status;
                  const studentId = getStudentIdFromReservation(r);
                  const tripId = getTripFromReservation(r);
                  const bus = getBusFromReservation(r);

                  const isSendingThis =
                    sendingId != null && String(sendingId) === String(reservationId);

                  return (
                    <View key={String(reservationId)} style={styles.reservationCard}>
                      <View style={styles.reservationHeader}>
                        <Text style={styles.studentName}>
                          {language === "ar" ? "حجز رقم: " : "Reservation: "}
                          {reservationId}
                        </Text>

                        <Text style={styles.studentEmail}>
                          {language === "ar" ? "StudentId: " : "StudentId: "}
                          {studentId ?? "-"}{"   "}
                          {language === "ar" ? "TripId: " : "TripId: "}
                          {tripId ?? "-"}
                          {bus != null ? `   |   Bus: ${bus}` : ""}
                        </Text>
                      </View>

                      <View style={styles.reservationDetails}>
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>
                            {language === "ar" ? "🪑 رقم المقعد:" : "🪑 Seat Number:"}
                          </Text>
                          <Text style={[styles.detailValue, styles.seatNumberHighlight]}>
                            {seatNumber ?? "-"}
                          </Text>
                        </View>

                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>
                            {language === "ar" ? "📌 الحالة:" : "📌 Status:"}
                          </Text>
                          <Text style={styles.detailValue}>{status ?? "-"}</Text>
                        </View>
                      </View>

                      {/* ✅ أزرار إشعار الأدمن */}
                      <View style={styles.actionsRow}>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.confirmBtn, isSendingThis && { opacity: 0.7 }]}
                          disabled={isSendingThis}
                          onPress={() => sendDecisionNotification(r, "confirm")}
                        >
                          <Text style={styles.actionText}>
                            {language === "ar" ? "تأكيد وإشعار ✅" : "Confirm + Notify ✅"}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.actionBtn, styles.rejectBtn, isSendingThis && { opacity: 0.7 }]}
                          disabled={isSendingThis}
                          onPress={() => sendDecisionNotification(r, "reject")}
                        >
                          <Text style={styles.actionText}>
                            {language === "ar" ? "رفض/إلغاء وإشعار ❌" : "Reject + Notify ❌"}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 24, paddingBottom: 16 },
  title: { fontSize: 28, fontWeight: "800", color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: colors.muted },

  tabs: { flexDirection: "row", paddingHorizontal: 24, marginBottom: 16, gap: 8 },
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
  tabText: { fontSize: 14, fontWeight: "600", color: colors.text },
  tabTextActive: { color: "#FFF" },

  tabContent: { padding: 24, paddingTop: 0 },
  sectionTitle: { fontSize: 20, fontWeight: "700", color: colors.text, marginBottom: 20 },

  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8 },
  labelSmall: { fontSize: 12, fontWeight: "700", color: colors.muted, marginBottom: 6 },

  daySelector: { flexDirection: "row", gap: 8 },
  dayOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.muted,
    backgroundColor: colors.card,
  },
  dayOptionSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  dayOptionText: { fontSize: 14, fontWeight: "600", color: colors.text },
  dayOptionTextSelected: { color: "#FFF" },

  timeSelector: { flexDirection: "row", gap: 8 },
  timeOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.muted,
    backgroundColor: colors.card,
  },
  timeOptionSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  timeOptionText: { fontSize: 14, fontWeight: "600", color: colors.text },
  timeOptionTextSelected: { color: "#FFF" },

  busSelector: { flexDirection: "row", gap: 8 },
  busOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.muted,
    backgroundColor: colors.card,
  },
  busOptionSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  busOptionText: { fontSize: 14, fontWeight: "600", color: colors.text },
  busOptionTextSelected: { color: "#FFF" },

  openReservationsList: { marginTop: 24 },
  listTitle: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 16 },

  openReservationCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  openReservationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  openReservationDay: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: 4 },
  openReservationTime: { fontSize: 18, fontWeight: "600", color: colors.primary },
  openReservationBus: { fontSize: 16, fontWeight: "600", color: colors.accent },

  closeButton: { paddingVertical: 10, borderRadius: 8, backgroundColor: colors.danger, alignItems: "center" },
  closeButtonText: { color: "#FFF", fontWeight: "600", fontSize: 14 },

  loadRow: { flexDirection: "row", gap: 12, alignItems: "flex-end", marginBottom: 12 },
  loadCol: { flex: 1 },
  loadBtn: { width: 160 },

  smallInput: {
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 16,
  },

  searchContainer: { marginBottom: 16, marginTop: 6 },
  searchInput: {
    backgroundColor: colors.card,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    fontSize: 16,
  },

  reservationsList: { marginTop: 8 },
  reservationCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  reservationHeader: { marginBottom: 12 },
  studentName: { fontSize: 18, fontWeight: "700", color: colors.text, marginBottom: 4 },
  studentEmail: { fontSize: 14, color: colors.muted },

  reservationDetails: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  detailRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  detailLabel: { fontSize: 14, color: colors.muted },
  detailValue: { fontSize: 14, fontWeight: "500", color: colors.text },
  seatNumberHighlight: { fontSize: 18, fontWeight: "800", color: colors.primary },

  actionsRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  actionBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: "center" },
  confirmBtn: { backgroundColor: colors.primary },
  rejectBtn: { backgroundColor: colors.danger },
  actionText: { color: "#fff", fontWeight: "800", fontSize: 12 },

  emptyContainer: { padding: 40, alignItems: "center" },
  emptyText: { fontSize: 16, color: colors.muted },
});
