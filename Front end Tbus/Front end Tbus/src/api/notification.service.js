// src/api/notification.service.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./client";

/** =========================
 * Helpers
 * ========================= */
function extractError(err) {
  const status = err?.response?.status;
  const data = err?.response?.data;

  if (status === 401) return "انتهت صلاحية التوكن. اعمل/ي تسجيل دخول من جديد.";
  if (status === 403) return "ما عندك صلاحية لتنفيذ هذه العملية.";

  if (data?.errors && typeof data?.errors === "object") {
    try {
      const parts = [];
      for (const k of Object.keys(data.errors)) {
        const v = data.errors[k];
        if (Array.isArray(v)) parts.push(`${k}: ${v.join(", ")}`);
        else parts.push(`${k}: ${String(v)}`);
      }
      if (parts.length) return parts.join(" | ");
    } catch {}
  }

  return (
    data?.message ||
    data?.title ||
    (typeof data === "string" ? data : "") ||
    err?.message ||
    "Something went wrong"
  );
}

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const asArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.Data)) return res.Data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.Result)) return res.Result;
  return [];
};

export const pickNotificationId = (obj) =>
  toInt(obj?.notificationId ?? obj?.NotificationId ?? obj?.id ?? obj?.Id ?? 0);

export const isRead = (n) => {
  const v =
    n?.isRead ??
    n?.IsRead ??
    n?.read ??
    n?.Read ??
    n?.markedAsRead ??
    n?.MarkedAsRead;
  return v === true || String(v ?? "").toLowerCase() === "true";
};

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

/** Normalize role */
function normalizeRole(role) {
  const r = String(role ?? "").trim();
  if (!r) return "";
  const lower = r.toLowerCase();
  if (lower === "student" || lower === "طلاب" || lower === "طالب") return "Student";
  if (lower === "admin" || lower === "أدمن" || lower === "ادمن") return "Admin";
  if (lower === "driver" || lower === "سائق" || lower === "درايفر") return "Driver";
  return r;
}

function normalizeAudience(audience) {
  const a = String(audience ?? "").trim();
  if (!a) return "";
  const lower = a.toLowerCase();

  if (lower === "students") return "Student";
  if (lower === "admins") return "Admin";
  if (lower === "drivers") return "Driver";

  if (lower === "الطلاب" || lower === "طلاب") return "Student";
  if (lower === "الادمن" || lower === "أدمن" || lower === "ادمن") return "Admin";
  if (lower === "السواقين" || lower === "السائقين") return "Driver";

  if (lower === "student") return "Student";
  if (lower === "admin") return "Admin";
  if (lower === "driver") return "Driver";

  return a;
}

/**
 * Enum mapping (backend):
 * ReservationCreated=0, ReservationCancelled=1, ComplaintSubmitted=2, LostItemReported=3,
 * LostItemStatusUpdated=4, NewPoll=5, NewAnnouncement=6, NewTrip=7
 */
const NotificationTypeMap = {
  ReservationCreated: 0,
  ReservationCancelled: 1,
  ComplaintSubmitted: 2,
  LostItemReported: 3,
  LostItemStatusUpdated: 4,
  NewPoll: 5,
  NewAnnouncement: 6,
  NewTrip: 7,
};

function normalizeType(type) {
  if (Number.isFinite(Number(type))) return Number(type);
  const key = String(type ?? "").trim();
  if (!key) return 0;
  return NotificationTypeMap[key] ?? 0;
}

/** =========================
 * API Calls
 * ========================= */

export async function getUserNotifications(userId) {
  try {
    const id = toInt(userId);
    if (!id) return [];
    const res = await api.get("/api/Notification/Get:UserNotifications(Id)", {
      params: { id },
    });
    return asArray(res?.data ?? res);
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function getAllNotificationsAdmin() {
  try {
    const res = await api.get("/api/Notification/Get:AllNotificationsA");
    return asArray(res?.data ?? res);
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function markNotificationAsRead(notificationId) {
  try {
    const id = toInt(notificationId);
    if (!id) throw new Error("NotificationId is missing");
    const res = await api.put("/api/Notification/Update:MarkAsReadAsync(Id)", null, {
      params: { id },
    });
    return res?.data ?? true;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

/**
 * ✅ POST /api/Notification/SendNotification?userId=9
 * Controller expects: ([FromBody] SendNotificationDto notification, int userId)
 */
export async function sendNotificationToUser(receiverUserId, payload) {
  try {
    const uid = toInt(receiverUserId);
    if (!uid) throw new Error("receiverUserId is missing");

    const me = await getCurrentUser();
    const senderUserId = toInt(payload?.senderUserId ?? pickUserId(me) ?? 0);

    const body = {
      id: 0,
      title: payload?.title ?? payload?.Title ?? "T-Bus",
      message: payload?.message ?? payload?.Message ?? "",
      sentAt: payload?.sentAt ?? payload?.SentAt ?? new Date().toISOString(),
      isRead: payload?.isRead ?? payload?.IsRead ?? false,

      type: normalizeType(payload?.type ?? payload?.Type ?? 0),
      senderUserId,

      receiverUserId: uid,
      receiverRole: normalizeRole(payload?.receiverRole ?? payload?.ReceiverRole ?? "Student"),
    };

    const res = await api.post("/api/Notification/SendNotification", body, {
      // ✅ FIX: لازم userId مش studentId
      params: { userId: uid },
    });

    return res?.data ?? true;
  } catch (err) {
    console.log("SEND_TO_USER_ERR status:", err?.response?.status);
    console.log("SEND_TO_USER_ERR data:", err?.response?.data);
    throw new Error(extractError(err));
  }
}

export async function sendToRole(role, payload) {
  try {
    const r = normalizeRole(role);
    if (!r) throw new Error("role is missing");

    const me = await getCurrentUser();
    const senderUserId = toInt(payload?.senderUserId ?? pickUserId(me) ?? 0);

    const body = {
      id: 0,
      title: payload?.title ?? payload?.Title ?? "T-Bus",
      message: payload?.message ?? payload?.Message ?? "",
      sentAt: payload?.sentAt ?? payload?.SentAt ?? new Date().toISOString(),
      isRead: payload?.isRead ?? payload?.IsRead ?? false,

      type: normalizeType(payload?.type ?? payload?.Type ?? 0),
      senderUserId,

      receiverUserId: toInt(payload?.receiverUserId ?? payload?.ReceiverUserId ?? 0),
      receiverRole: r,
    };

    const res = await api.post(`/api/Notification/SendToRole/${encodeURIComponent(r)}`, body);
    return res?.data ?? true;
  } catch (err) {
    console.log("SEND_TO_ROLE_ERR status:", err?.response?.status);
    console.log("SEND_TO_ROLE_ERR data:", err?.response?.data);
    console.log("SEND_TO_ROLE_ERR errors:", err?.response?.data?.errors);
    throw new Error(extractError(err));
  }
}

export async function sendNotificationToMany(audience, payload) {
  try {
    const aud = normalizeAudience(audience);
    if (!aud) throw new Error("Audience is missing");

    const me = await getCurrentUser();
    const senderUserId = toInt(payload?.senderUserId ?? pickUserId(me) ?? 0);

    const body = {
      id: 0,
      title: payload?.title ?? payload?.Title ?? "T-Bus",
      message: payload?.message ?? payload?.Message ?? "",
      sentAt: payload?.sentAt ?? payload?.SentAt ?? new Date().toISOString(),
      isRead: payload?.isRead ?? payload?.IsRead ?? false,
      type: normalizeType(payload?.type ?? payload?.Type ?? 0),
      senderUserId,
      receiverUserId: toInt(payload?.receiverUserId ?? payload?.ReceiverUserId ?? 0),
      receiverRole: normalizeRole(payload?.receiverRole ?? payload?.ReceiverRole ?? aud),
    };

    const res = await api.post("/api/Notification/SendNotificationToMany", body, {
      params: { Audience: aud },
    });

    return res?.data ?? true;
  } catch (err) {
    console.log("SEND_TO_MANY_ERR status:", err?.response?.status);
    console.log("SEND_TO_MANY_ERR data:", err?.response?.data);
    throw new Error(extractError(err));
  }
}

/** ✅ Shortcuts (keeps old ones too) */
export async function notifyAllAdmins(payload) {
  // ✅ FIX: لازم نعمل Request فعلي
  return sendToRole("Admin", {
    title: payload?.title ?? "T-Bus",
    message: payload?.message ?? "",
    type: normalizeType(payload?.type ?? 0), // default ReservationCreated
    senderUserId: toInt(payload?.senderUserId ?? 0),
    receiverRole: "Admin",
    receiverUserId: 0,
  });
}

/** Aliases للشاشات */
export async function sendNotificationToStudent(studentUserId, payload) {
  return sendNotificationToUser(studentUserId, { ...payload, receiverRole: "Student" });
}

export async function sendNotificationToAdmins(payload) {
  // ✅ FIX: كان body مش معرف
  return sendToRole("Admin", {
    title: payload?.title ?? "T-Bus",
    message: payload?.message ?? "",
    type: payload?.type ?? 0,
    senderUserId: toInt(payload?.senderUserId ?? 0),
    receiverRole: "Admin",
    receiverUserId: 0,
  });
}

/** New shortcut for announcements */
export async function notifyStudentsNewAnnouncement(payload) {
  return sendNotificationToMany("Student", {
    ...payload,
    type: payload?.type ?? "NewAnnouncement",
    receiverRole: "Student",
  });
}

/** New shortcut for polls */
export async function notifyStudentsNewPoll(payload) {
  return sendNotificationToMany("Student", {
    ...payload,
    type: payload?.type ?? "NewPoll",
    receiverRole: "Student",
  });
}

/** Unread count helper */
export function countUnread(list) {
  const arr = asArray(list);
  let c = 0;
  for (const n of arr) if (!isRead(n)) c++;
  return c;
}
