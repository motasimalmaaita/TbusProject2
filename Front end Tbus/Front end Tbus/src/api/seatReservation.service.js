// src/api/seatReservation.service.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./client";
import { notifyAllAdmins } from "./notification.service";

function extractError(err) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.title ||
    err?.response?.data ||
    err?.message ||
    "Server error"
  );
}

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

async function getCurrentUser() {
  try {
    const raw = await AsyncStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function pickUserId(u) {
  return toInt(u?.id ?? u?.Id ?? u?.userId ?? u?.UserId ?? 0);
}

function pickUserName(u) {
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

/** ✅ إشعار للأدمن: fire-and-forget */
async function notifyAdminsReservationEvent({ title, message, senderUserId }) {
  try {
    await notifyAllAdmins({
      title: title || "Seat Reservation",
      message: message || "",
    type: 0,

      senderUserId: toInt(senderUserId) || 0,
    });
  } catch {
    // ignore
  }
}

// ====== GET: جلب حجوزات طالب ======
export const getStudentReservations = async (studentId) => {
  try {
    const sid = toInt(studentId);
    const res = await api.get(
      `/api/SeatReservation/Get:StudentReservations(studentId)?studentId=${sid}`
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
};

// ====== GET: جلب حجوزات حسب الرحلة ======
export const getAllReservationsByTrip = async (tripId) => {
  try {
    const tid = toInt(tripId);
    const res = await api.get(
      `/api/SeatReservation/Get:AllReservationsByTrip(TripID)?TripID=${tid}`
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
};

// ====== GET: المقاعد المتاحة حسب الرحلة ======
export const getAvailableSeats = async (tripId) => {
  try {
    const tid = toInt(tripId);
    const res = await api.get(
      `/api/SeatReservation/Get:AvailableSeats(tripId)?tripId=${tid}`
    );
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
};

// ====== POST: حجز مقعد ======
// Swagger: POST /api/SeatReservation/ReserveSeat
// (غالباً Query Params: studentId, tripId, seatNumber)
export const reserveSeat = async ({ studentId, tripId, seatNumber }) => {
  try {
    const sid = toInt(studentId);
    const tid = toInt(tripId);
    const seat = toInt(seatNumber);

    const res = await api.post(`/api/SeatReservation/ReserveSeat`, null, {
      params: { studentId: sid, tripId: tid, seatNumber: seat },
    });

    // ✅ إشعار للأدمن بعد نجاح الحجز
    const me = await getCurrentUser();
    const senderUserId = pickUserId(me) || sid;
    const studentName = pickUserName(me);

    const msgAr =
      `تم حجز مقعد جديد من طالب${studentName ? ` (${studentName})` : ""}.` +
      (tid ? ` رقم الرحلة: ${tid}.` : "") +
      (seat ? ` رقم المقعد: ${seat}.` : "");

    notifyAdminsReservationEvent({
      title: "Seat Reserved",
      message: msgAr,
      senderUserId,
    });

    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
};

// ====== PUT: تغيير مقعد ======
// Swagger: PUT /api/SeatReservation/Change:SeatAsync(reservationId, newSeatNumber)
export const changeSeatAsync = async ({ reservationId, newSeatNumber, studentId, tripId }) => {
  try {
    const rid = toInt(reservationId);
    const seat = toInt(newSeatNumber);

    const res = await api.put(`/api/SeatReservation/Change:SeatAsync`, null, {
      params: { reservationId: rid, newSeatNumber: seat },
    });

    // ✅ إشعار للأدمن بعد نجاح التعديل
    const me = await getCurrentUser();
    const senderUserId = pickUserId(me) || toInt(studentId);
    const studentName = pickUserName(me);

    const msgAr =
      `قام طالب${studentName ? ` (${studentName})` : ""} بتعديل المقعد.` +
      (rid ? ` رقم الحجز: ${rid}.` : "") +
      (toInt(tripId) ? ` رقم الرحلة: ${toInt(tripId)}.` : "") +
      (seat ? ` المقعد الجديد: ${seat}.` : "");

    notifyAdminsReservationEvent({
      title: "Reservation Updated",
      message: msgAr,
      senderUserId,
    });

    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
};

// ====== PUT: إلغاء الحجز ======
// Swagger: PUT /api/SeatReservation/CancelReservationAsync(reservationId)
export const cancelReservationAsync = async ({ reservationId, studentId, tripId, seatNumber }) => {
  try {
    const rid = toInt(reservationId);

    const res = await api.put(`/api/SeatReservation/CancelReservationAsync`, null, {
      params: { reservationId: rid },
    });

    // ✅ إشعار للأدمن بعد نجاح الإلغاء
    const me = await getCurrentUser();
    const senderUserId = pickUserId(me) || toInt(studentId);
    const studentName = pickUserName(me);

    const msgAr =
      `قام طالب${studentName ? ` (${studentName})` : ""} بإلغاء الحجز.` +
      (rid ? ` رقم الحجز: ${rid}.` : "") +
      (toInt(tripId) ? ` رقم الرحلة: ${toInt(tripId)}.` : "") +
      (toInt(seatNumber) ? ` المقعد: ${toInt(seatNumber)}.` : "");

    notifyAdminsReservationEvent({
      title: "Reservation Cancelled",
      message: msgAr,
      senderUserId,
    });

    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
};
