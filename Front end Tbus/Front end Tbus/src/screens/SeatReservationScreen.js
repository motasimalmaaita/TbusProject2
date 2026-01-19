// src/screens/SeatReservationScreen.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import PrimaryButton from "../components/PrimaryButton";
import SeatMap from "../components/SeatMap";
import colors from "../config/theme";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";

// ✅ إشعارات (طالب + أدمن)
import { sendNotificationToAdmins, sendNotificationToStudent } from "../api/notification.service";

const generateDummySeats = () => {
  const reservedSeatNumbers = [2, 5, 9, 10, 15, 18, 23, 31, 35, 40];
  const reservedSet = new Set(reservedSeatNumbers);

  const seats = [];
  let seatNumber = 1;

  for (let row = 1; row <= 10; row++) {
    for (let col = 0; col < 4; col++) {
      const status = reservedSet.has(seatNumber) ? "reserved" : "free";
      seats.push({ id: seatNumber, number: seatNumber, row, col, status });
      seatNumber++;
    }
  }

  for (let row = 6; row <= 10; row++) {
    const status = reservedSet.has(seatNumber) ? "reserved" : "free";
    seats.push({ id: seatNumber, number: seatNumber, row, col: 4, status });
    seatNumber++;
  }

  return seats;
};

const STORAGE_KEY = "@seat_reservations";

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const safeJsonParse = (txt, fallback) => {
  try {
    return JSON.parse(txt);
  } catch {
    return fallback;
  }
};

const formatDateTime = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleString();
};

// ✅ fallback قوي لليوزر آي دي
async function getStoredUserIdFallback() {
  try {
    const raw = await AsyncStorage.getItem("user");
    if (!raw) return 0;
    const u = JSON.parse(raw);
    return toInt(u?.id ?? u?.Id ?? u?.userId ?? u?.UserId ?? 0);
  } catch {
    return 0;
  }
}

export default function SeatReservationScreen() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigation = useNavigation();
  const route = useRoute();

  const selectedTrip = route?.params?.selectedTrip || null;

  // ✅ userId الحقيقي للطالب (مش studentId)
  const [studentUserId, setStudentUserId] = useState(0);

  useEffect(() => {
    const u = user || {};
    const direct = toInt(u?.id ?? u?.Id ?? u?.userId ?? u?.UserId ?? 0);
    const fromRoute = toInt(route?.params?.userId ?? route?.params?.UserId ?? 0);

    const id = direct || fromRoute || 0;
    if (id) setStudentUserId(id);
    else {
      getStoredUserIdFallback().then((x) => {
        if (x) setStudentUserId(toInt(x));
      });
    }
  }, [user, route]);

  // ============ Trip header labels ============
  const tripHeader = useMemo(() => {
    const busId = toInt(selectedTrip?.busId);
    const driverId = toInt(selectedTrip?.driverId);

    const driverName = String(selectedTrip?.driverName ?? "").trim();
    const busNumber = String(selectedTrip?.busNumber ?? "").trim();

    const driverLabel =
      driverName ||
      (language === "ar"
        ? `السائق رقم: ${driverId || "-"}`
        : `Driver #${driverId || "-"}`);

    const busLabel =
      busNumber ||
      (language === "ar" ? `باص رقم: ${busId || "-"}` : `Bus #${busId || "-"}`);

    return {
      busId,
      driverId,
      busLabel,
      driverLabel,
      scheduleTime: selectedTrip?.scheduleTime || "",
      tripId: toInt(selectedTrip?.tripId),
    };
  }, [selectedTrip, language]);

  // ================= UI State =================
  const [selectedSeatId, setSelectedSeatId] = useState(null);
  const [seats, setSeats] = useState(generateDummySeats());

  // ✅ قفل الحجز بعد التأكيد
  const [isLocked, setIsLocked] = useState(false);

  // ✅ نخزن المقاعد اللي حجزناها
  const [reservedSeatIds, setReservedSeatIds] = useState([]);

  // ✅ لمنع ضغطتين
  const [saving, setSaving] = useState(false);

  // ✅ نحتفظ بالحجز الحالي المعروض (للإظهار فقط)
  const [currentReservation, setCurrentReservation] = useState(null);

  const selectedSeat = useMemo(() => {
    if (!selectedSeatId) return null;
    return seats.find((s) => s.id === selectedSeatId) || null;
  }, [selectedSeatId, seats]);

  const handleSelectSeat = (seat) => {
    if (isLocked) return;
    if (seat.status === "reserved") return;

    if (selectedSeatId === seat.id) setSelectedSeatId(null);
    else setSelectedSeatId(seat.id);
  };

  /**
   * ✅ Fire-and-forget notifications
   * - لا تؤثر على أي شيء لو فشلت
   */
  const safeNotifyStudent = (payload) => {
    const uid = toInt(studentUserId);
    if (!uid) return;

    setTimeout(() => {
      sendNotificationToStudent(uid, {
        title: payload?.title ?? "T-Bus",
        message: payload?.message ?? "",
        sentAt: new Date().toISOString(),
        isRead: false,
        type: payload?.type ?? "ReservationCreated",
      }).catch((e) => {
        console.log("STUDENT_NOTIF_ERR status:", e?.response?.status);
        console.log("STUDENT_NOTIF_ERR data:", e?.response?.data);
        console.log("STUDENT_NOTIF_ERR msg:", e?.message);
      });
    }, 0);
  };

  const safeNotifyAdmins = (payload) => {
    setTimeout(() => {
      sendNotificationToAdmins({
        title: payload?.title ?? "T-Bus",
        message: payload?.message ?? "",
        sentAt: new Date().toISOString(),
        type: payload?.type ?? "ReservationCreated",
      }).catch((e) => {
        console.log("ADMIN_NOTIF_ERR status:", e?.response?.status);
        console.log("ADMIN_NOTIF_ERR data:", e?.response?.data);
      });
    }, 0);
  };

  // =========================
  // ✅ Helpers للتخزين
  // =========================
  const upsertReservationForStudent = async (reservation) => {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    const list = Array.isArray(safeJsonParse(json, [])) ? safeJsonParse(json, []) : [];

    // ✅ يدعم القديم والجديد
    const filtered = list.filter(
      (r) =>
        toInt(r?.studentUserId ?? r?.studentId) !== toInt(reservation?.studentUserId)
    );

    const updated = [reservation, ...filtered];
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const removeReservationForStudent = async () => {
    const json = await AsyncStorage.getItem(STORAGE_KEY);
    const list = Array.isArray(safeJsonParse(json, [])) ? safeJsonParse(json, []) : [];

    const filtered = list.filter(
      (r) => toInt(r?.studentUserId ?? r?.studentId) !== toInt(studentUserId)
    );

    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  };

  // =========================
  // ✅ تحميل الحجز السابق عند فتح/الرجوع للشاشة
  // =========================
  const loadExistingReservation = useCallback(async () => {
    try {
      const uid = toInt(studentUserId);
      if (!uid) {
        // لو لسه ما وصلنا userId، لا نعمل lock غلط
        setCurrentReservation(null);
        setIsLocked(false);
        setReservedSeatIds([]);
        return;
      }

      const json = await AsyncStorage.getItem(STORAGE_KEY);
      const list = Array.isArray(safeJsonParse(json, [])) ? safeJsonParse(json, []) : [];

      const mine = list
        .filter((r) => toInt(r?.studentUserId ?? r?.studentId) === uid)
        .sort((a, b) => (String(a?.reservedAt) > String(b?.reservedAt) ? -1 : 1));

      const last = mine[0] || null;

      if (!last) {
        setCurrentReservation(null);
        setIsLocked(false);
        setReservedSeatIds([]);
        // ما نغير seats هون عشان الديمو يضل ثابت
        return;
      }

      setCurrentReservation(last);

      // قفل على المقعد المخزن
      const seatId = toInt(last?.seatId) || 0;
      const seatNumber = toInt(last?.seatNumber) || toInt(last?.seatNumber ?? last?.seatNumber) || 0;

      setSeats((prev) =>
        prev.map((s) => {
          if (seatId && s.id === seatId) return { ...s, status: "reserved" };
          if (!seatId && seatNumber && s.number === seatNumber) return { ...s, status: "reserved" };
          return s;
        })
      );

      const lockedId = seatId ? seatId : seatNumber ? seatNumber : 0;

      setReservedSeatIds(lockedId ? [lockedId] : []);
      setIsLocked(true);
      setSelectedSeatId(null);
    } catch {
      // ignore
    }
  }, [studentUserId]);

  useFocusEffect(
    useCallback(() => {
      loadExistingReservation();
    }, [loadExistingReservation])
  );

  // =========================
  // ✅ Confirm / Edit / Cancel
  // =========================
  const handleConfirm = async () => {
    if (saving) return;

    const uid = toInt(studentUserId);
    if (!uid) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar"
          ? "لم يتم العثور على UserId للطالب. جرّبي تسجيل خروج/دخول."
          : "Student UserId is missing. Try logout/login."
      );
      return;
    }

    if (!selectedTrip) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "اختاري رحلة من جدول الرحلات أولاً." : "Please select a trip first."
      );
      navigation.navigate("BusSchedule");
      return;
    }

    if (isLocked) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar"
          ? "الحجز تم بالفعل. يمكنك تعديل الحجز أو إلغاؤه."
          : "Reservation already confirmed. You can edit or cancel it."
      );
      return;
    }

    if (!selectedSeat) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "الرجاء اختيار مقعد" : "Please select a seat"
      );
      return;
    }

    try {
      setSaving(true);

      const studentName = user?.name || user?.username || "Student";

      const reservation = {
        id: Date.now().toString(),

        // ✅ الجديد: userId الحقيقي للطالب (مهم للإشعارات)
        studentUserId: uid,

        // ✅ القديم (للتوافق إذا في أجزاء ثانية تقرأه)
        studentId: uid,

        studentName,
        studentEmail: user?.email || "",

        seatNumber: selectedSeat.number,
        seatId: selectedSeat.id,

        // ✅ ربطها بالرحلة المختارة
        tripId: tripHeader.tripId || 0,
        busId: tripHeader.busId || 0,
        driverId: tripHeader.driverId || 0,
        scheduleTime: tripHeader.scheduleTime || "",

        reservedAt: new Date().toISOString(),
      };

      await upsertReservationForStudent(reservation);

      setSeats((prev) =>
        prev.map((s) => (s.id === selectedSeat.id ? { ...s, status: "reserved" } : s))
      );

      setCurrentReservation(reservation);
      setReservedSeatIds([selectedSeat.id]);
      setIsLocked(true);

      // ==========================
      // ✅ إشعارات بعد نجاح الحجز
      // ==========================
      // 1) إشعار للطالب
      const studentTitle = language === "ar" ? "تم تأكيد حجزك ✅" : "Reservation Confirmed ✅";
      const studentMsg =
        language === "ar"
          ? `تم تأكيد حجز المقعد رقم ${selectedSeat.number} على ${tripHeader.busLabel} - ${formatDateTime(
              tripHeader.scheduleTime
            )}`
          : `Your seat #${selectedSeat.number} is confirmed on ${tripHeader.busLabel} - ${formatDateTime(
              tripHeader.scheduleTime
            )}`;

      safeNotifyStudent({ title: studentTitle, message: studentMsg, type: "ReservationCreated" });

      // 2) إشعار للأدمن (كل الأدمن) أنه في حجز جديد
      const adminTitle = language === "ar" ? "حجز مقعد جديد 📌" : "New Seat Reservation 📌";
      const adminMsg =
        language === "ar"
          ? `قام طالب بحجز مقعد (${selectedSeat.number}) على رحلة #${tripHeader.tripId || "-"} - ${
              tripHeader.busLabel
            } - ${formatDateTime(tripHeader.scheduleTime)}`
          : `A student reserved seat (${selectedSeat.number}) on Trip #${tripHeader.tripId || "-"} - ${
              tripHeader.busLabel
            } - ${formatDateTime(tripHeader.scheduleTime)}`;

      safeNotifyAdmins({ title: adminTitle, message: adminMsg, type: "ReservationCreated" });

      Alert.alert(
        language === "ar" ? "تم" : "Success",
        language === "ar"
          ? `تم حجز المقعد ${selectedSeat.number} بنجاح`
          : `Seat ${selectedSeat.number} reserved successfully`
      );

      setSelectedSeatId(null);
    } catch (e) {
      Alert.alert(
        language === "ar" ? "خطأ" : "Error",
        language === "ar" ? "حدث خطأ أثناء حفظ الحجز" : "An error occurred while saving the reservation"
      );
      console.log("RESERVE_ERR:", e?.message);
    } finally {
      setSaving(false);
    }
  };

  const handleEditReservation = async () => {
    if (saving) return;

    if (reservedSeatIds.length === 0) {
      // لو كان lock غلط، بس نفك
      setIsLocked(false);
      return;
    }

    // حرر المقعد
    setSeats((prev) =>
      prev.map((s) => (reservedSeatIds.includes(s.id) ? { ...s, status: "free" } : s))
    );

    try {
      await removeReservationForStudent();
    } catch {}

    setCurrentReservation(null);
    setReservedSeatIds([]);
    setIsLocked(false);
    setSelectedSeatId(null);

    Alert.alert(
      language === "ar" ? "تعديل الحجز" : "Edit Reservation",
      language === "ar"
        ? "تم إلغاء المقعد السابق. اختر مقعدًا جديدًا ثم اضغط تأكيد الحجز."
        : "Previous seat released. Select a new seat then press Confirm."
    );
  };

  const handleCancelReservation = async () => {
    if (saving) return;

    if (reservedSeatIds.length === 0) {
      Alert.alert(
        language === "ar" ? "تنبيه" : "Alert",
        language === "ar" ? "لا يوجد حجز لإلغائه" : "No reservation to cancel"
      );
      return;
    }

    setSeats((prev) =>
      prev.map((s) => (reservedSeatIds.includes(s.id) ? { ...s, status: "free" } : s))
    );

    try {
      await removeReservationForStudent();
    } catch {}

    setCurrentReservation(null);
    setReservedSeatIds([]);
    setIsLocked(false);
    setSelectedSeatId(null);

    const title = language === "ar" ? "تم إلغاء الحجز ❌" : "Reservation Cancelled ❌";
    const msg =
      language === "ar" ? "تم إلغاء الحجز بناءً على طلبك." : "Your reservation has been cancelled as requested.";
    safeNotifyStudent({ title, message: msg, type: "ReservationCancelled" });

    // كمان للأدمن كإلغاء
    const adminTitle = language === "ar" ? "تم إلغاء حجز ❌" : "Reservation Cancelled ❌";
    const adminMsg =
      language === "ar"
        ? `قام طالب بإلغاء حجزه (TripId: ${tripHeader.tripId || "-"})`
        : `A student cancelled their reservation (TripId: ${tripHeader.tripId || "-"})`;
    safeNotifyAdmins({ title: adminTitle, message: adminMsg, type: "ReservationCancelled" });

    Alert.alert(
      language === "ar" ? "تم" : "Done",
      language === "ar" ? "تم إلغاء الحجز" : "Reservation canceled"
    );
  };

  const goChangeTrip = () => {
    navigation.navigate("BusSchedule");
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{language === "ar" ? "حجز المقعد" : "Seat Reservation"}</Text>

        {/* ✅ Trip Info ثابتة فوق + سهم تغيير */}
        <View style={styles.tripCard}>
          <View style={styles.tripRow}>
            <Text style={styles.tripLabel}>{language === "ar" ? "الرحلة:" : "Trip:"}</Text>
            <TouchableOpacity onPress={goChangeTrip} style={styles.changeBtn} activeOpacity={0.8}>
              <Text style={styles.changeText}>{language === "ar" ? "تغيير ↩" : "Change ↩"}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.tripLine}>
            🚌 <Text style={styles.tripBold}>{tripHeader.busLabel}</Text>
          </Text>
          <Text style={styles.tripLine}>
            👤 <Text style={styles.tripBold}>{tripHeader.driverLabel}</Text>
          </Text>
          <Text style={styles.tripLine}>
            🕒 <Text style={styles.tripBold}>{formatDateTime(tripHeader.scheduleTime)}</Text>
          </Text>
        </View>

        {isLocked && (
          <Text style={styles.lockedNote}>
            {language === "ar"
              ? "✅ تم تأكيد الحجز. يمكنك تعديل الحجز أو إلغاؤه."
              : "✅ Reservation confirmed. You can edit or cancel."}
          </Text>
        )}

        {isLocked && currentReservation && (
          <View style={styles.currentCard}>
            <Text style={styles.currentCardTitle}>
              {language === "ar" ? "حجزك الحالي" : "Your Current Reservation"}
            </Text>
            <Text style={styles.currentCardLine}>
              {language === "ar" ? "المقعد: " : "Seat: "}
              <Text style={styles.currentCardBold}>{currentReservation?.seatNumber || "-"}</Text>
            </Text>
          </View>
        )}
      </View>

      <View style={styles.seatMapContainer}>
        <SeatMap seats={seats} selectedSeatId={selectedSeatId} onSelectSeat={handleSelectSeat} />
      </View>

      <View style={styles.selectedInfo}>
        {selectedSeat ? (
          <Text style={styles.selectedText}>
            {language === "ar" ? "المقعد المحدد:" : "Selected:"}{" "}
            <Text style={styles.selectedNumber}>{selectedSeat.number}</Text>
          </Text>
        ) : (
          <Text style={styles.hintText}>
            {language === "ar" ? "اختر مقعدًا ثم اضغط تأكيد الحجز" : "Select a seat then press Confirm"}
          </Text>
        )}
      </View>

      <View style={styles.buttonContainer}>
        <PrimaryButton
          title={
            language === "ar"
              ? isLocked
                ? "تم تأكيد الحجز ✅"
                : saving
                ? "جاري التأكيد..."
                : "تأكيد الحجز"
              : isLocked
              ? "Confirmed ✅"
              : saving
              ? "Confirming..."
              : "Confirm Reservation"
          }
          onPress={handleConfirm}
          disabled={isLocked || saving}
        />

        <View style={{ height: 12 }} />

        <PrimaryButton
          title={language === "ar" ? "تعديل الحجز" : "Edit Reservation"}
          onPress={handleEditReservation}
          disabled={!isLocked || saving}
        />

        <View style={{ height: 12 }} />

        <PrimaryButton
          title={language === "ar" ? "إلغاء الحجز" : "Cancel Reservation"}
          onPress={handleCancelReservation}
          disabled={!isLocked || saving}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  header: { padding: 24, paddingBottom: 12 },
  title: { fontSize: 26, fontWeight: "900", color: colors.text, marginBottom: 10 },

  tripCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.muted,
    marginBottom: 10,
  },
  tripRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  tripLabel: { fontSize: 14, fontWeight: "900", color: colors.text },

  changeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  changeText: { color: "#fff", fontWeight: "900", fontSize: 12 },

  tripLine: { marginTop: 8, fontSize: 14, color: colors.text },
  tripBold: { fontWeight: "900" },

  lockedNote: { fontSize: 14, color: colors.primary, fontWeight: "800", marginTop: 6 },

  currentCard: {
    marginTop: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.muted,
  },
  currentCardTitle: { fontSize: 16, fontWeight: "900", color: colors.text },
  currentCardLine: { marginTop: 6, fontSize: 14, color: colors.text },
  currentCardBold: { fontWeight: "900", color: colors.primary },

  seatMapContainer: { paddingHorizontal: 24, alignItems: "center", marginTop: 4 },

  selectedInfo: {
    paddingHorizontal: 24,
    marginTop: 10,
    marginBottom: 16,
    alignItems: "center",
  },
  selectedText: { fontSize: 16, color: colors.text, fontWeight: "700" },
  selectedNumber: { fontSize: 18, color: colors.primary, fontWeight: "900" },
  hintText: { fontSize: 14, color: colors.muted },

  buttonContainer: { paddingHorizontal: 24, marginBottom: 24 },
});
