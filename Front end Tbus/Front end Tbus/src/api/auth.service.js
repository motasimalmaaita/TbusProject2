// src/api/auth.service.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./client";

// =======================
// Helpers
// =======================
function safeJsonStringify(obj) {
  try {
    return JSON.stringify(obj);
  } catch {
    return null;
  }
}

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

// نحاول نطلع التوكن من أي شكل ممكن
function pickToken(data) {
  return (
    data?.token ||
    data?.Token ||
    data?.accessToken ||
    data?.AccessToken ||
    data?.jwt ||
    data?.JWT ||
    ""
  );
}

// نحاول نطلع user من أي شكل ممكن
function pickUser(data) {
  return data?.user || data?.User || data?.data?.user || data?.data?.User || null;
}

// نحاول نطلع studentId من أكثر من مكان محتمل
function pickStudentId(data) {
  const user = pickUser(data);

  // من user
  const fromUser = toInt(
    user?.studentId ??
      user?.StudentId ??
      user?.studentID ??
      user?.StudentID ??
      0
  );
  if (fromUser) return fromUser;

  // من root مباشرة
  const fromRoot = toInt(
    data?.studentId ??
      data?.StudentId ??
      data?.studentID ??
      data?.StudentID ??
      0
  );
  if (fromRoot) return fromRoot;

  // أحياناً يرجع id عام
  const fromId = toInt(data?.id ?? data?.Id ?? 0);
  return fromId;
}

// (اختياري) لو عندك setAuthToken في client.js
function trySetAuthHeader(token) {
  try {
    if (!token) return;
    // لو عندك api.defaults موجودة (axios instance)
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } catch {
    // ignore
  }
}

// =======================
// Login
// =======================
export async function login(email, password) {
  const res = await api.post("/Api/AuthService/Login", null, {
    params: { Email: email, Password: password },
  });

  const data = res?.data ?? {};

  // ✅ خزّن التوكن (لو موجود)
  const token = pickToken(data);
  if (token) {
    // مفاتيح متوافقة مع شغلك القديم
    await AsyncStorage.setItem("@token", token);
    await AsyncStorage.setItem("token", token);
    trySetAuthHeader(token);
  }

  // ✅ خزّن studentId (لو موجود)
  const studentId = pickStudentId(data);
  if (studentId) {
    await AsyncStorage.setItem("@studentId", String(studentId));
    await AsyncStorage.setItem("studentId", String(studentId));
  }

  // ✅ خزّن user كامل (اختياري مفيد)
  const user = pickUser(data);
  const userJson = user ? safeJsonStringify(user) : null;
  if (userJson) {
    await AsyncStorage.setItem("@user", userJson);
    await AsyncStorage.setItem("user", userJson);
  }

  // رجّعي نفس الداتا مثل قبل حتى ما نخرب أي شاشة تعتمد عليها
  return data;
}
