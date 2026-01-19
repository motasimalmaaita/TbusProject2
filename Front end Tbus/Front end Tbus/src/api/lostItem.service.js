// src/api/lostItem.service.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./client";

// ===== Helpers =====
async function authHeaders() {
  const token = await AsyncStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function safeUrl(path) {
  // يحافظ على المسافات وباقي الحروف بشكل صحيح
  return encodeURI(path);
}

function extractError(err) {
  const status = err?.response?.status;
  const data = err?.response?.data;
  const msg =
    (typeof data === "string" && data) ||
    data?.message ||
    data?.title ||
    err?.message ||
    "Unknown error";
  return { status, msg, data };
}

// pick helpers (لا تغيّرهم عشان ما نخرب شغل الشاشات)
export const pickId = (x) =>
  x?.id ??
  x?.Id ??
  x?.itemId ??
  x?.ItemId ??
  x?.lostItemId ??
  x?.LostItemId ??
  0;

export const pickStudentId = (x) => x?.studentId ?? x?.StudentId ?? 0;

export const pickStatus = (x) => String(x?.status ?? x?.Status ?? "").trim();

export const pickDate = (x) =>
  x?.dateReported ??
  x?.DateReported ??
  x?.createdAt ??
  x?.CreatedAt ??
  x?.updatedAt ??
  x?.UpdatedAt ??
  "";

// =========================
// GET ALL LOST ITEMS
// =========================
export async function getAllLostItems() {
  try {
    const headers = await authHeaders();
    const res = await api.get(safeUrl("/api/LostItem/Get:AllLostItems"), { headers });
    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(msg);
  }
}

// =========================
// GET LOST ITEMS BY STUDENT (لشاشة الطالب)
// لو ما كان موجود endpoint عندك، بنعمل fallback من GetAllLostItems ونفلتر
// =========================
export async function getLostItemsByStudentId(studentId) {
  const sid = Number(studentId);
  if (!sid) return [];

  // ✅ إذا عندك endpoint مخصص حطيه هون (اختياري)
  // مثال (عدليه إذا عندكم بالسواجر):
  // /api/LostItem/Get:LostItemsByStudentId?studentId=2
  const candidatePaths = [
    "/api/LostItem/Get:LostItemsByStudentId",
    "/api/LostItem/GetLostItemsByStudentId",
  ];

  try {
    const headers = await authHeaders();

    for (const p of candidatePaths) {
      try {
        const res = await api.get(safeUrl(p), { headers, params: { studentId: sid } });
        const data = res?.data;
        return Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
      } catch (e) {
        // جرّبي المسار التالي
      }
    }

    // fallback: فلترة من الكل
    const all = await getAllLostItems();
    const arr = Array.isArray(all) ? all : Array.isArray(all?.data) ? all.data : [];
    return arr.filter((x) => Number(pickStudentId(x)) === sid);
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(msg);
  }
}

// =========================
// REPORT LOST ITEM (Student)
// (خليه مثل ما هو - لأنه شغال عندك)
// =========================
export async function reportLostItem({ studentId, description, dateReported, status }) {
  const payload = {
    Id: 0,
    StudentId: Number(studentId),
    Description: String(description),
    DateReported: dateReported ? new Date(dateReported).toISOString() : new Date().toISOString(),
    Status: status || "Reported",
  };

  try {
    const headers = await authHeaders();
    const res = await api.post(safeUrl("/api/LostItem/ReportLostItem"), payload, { headers });
    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(msg);
  }
}

// =========================
// UPDATE STATUS (Admin)
// أحيانًا الباك بده status أو stutes — بنجرب الاثنين بدون ما نكسر شي
// =========================
export async function updateLostItemStatus(itemId, status) {
  const headers = await authHeaders();
  const idNum = Number(itemId);

  const path = "/api/LostItem/Update LostItem Status";

  // جرّبي أولاً status
  try {
    const res = await api.put(
      safeUrl(path),
      null,
      { headers, params: { itemId: idNum, status } }
    );
    return res.data;
  } catch (err1) {
    const e1 = extractError(err1);

    // لو 400/404 ممكن الباك بده stutes بدل status
    try {
      const res2 = await api.put(
        safeUrl(path),
        null,
        { headers, params: { itemId: idNum, stutes: status } } // fallback
      );
      return res2.data;
    } catch (err2) {
      const e2 = extractError(err2);
      // أعطي الرسالة الأوضح
      throw new Error(e2?.msg || e1?.msg || "Failed to update status");
    }
  }
}

// =========================
// DELETE LOST ITEM (Admin)
// Swagger عندك: DELETE /api/LostItem/Delete LostItem?id=2017
// المشكلة: بعض الأحيان بالفرونت يطلع 404 بسبب route spacing / naming
// فبنجرّب أكثر من route بدون ما نخرب الشغل
// =========================
export async function deleteLostItem(id) {
  const headers = await authHeaders();
  const idNum = Number(id);

  const candidates = [
    "/api/LostItem/Delete LostItem",      // ✅ نفس swagger
    "/api/LostItem/Delete%20LostItem",    // نفس الشي لكن صريح
    "/api/LostItem/DeleteLostItem",       // fallback
    "/api/LostItem/Delete",               // fallback
  ];

  let lastErr = null;

  for (const p of candidates) {
    try {
      const res = await api.delete(safeUrl(p), {
        headers,
        params: { id: idNum }, // ✅ id query param
      });
      return res.data;
    } catch (err) {
      lastErr = err;
      const { status } = extractError(err);
      // لو مش 404 غالبًا خطأ حقيقي (401/500) فبطلّي
      if (status && status !== 404) break;
      // غير هيك جرّبي المسار التالي
    }
  }

  const { msg, status, data } = extractError(lastErr);
  console.log("DELETE LOST ITEM ERROR:", status, data);
  throw new Error(msg);
}

// ======================================================
// ========== ANNOUNCEMENTS USING LOSTITEM TABLE ========
// ======================================================

export async function createFoundAnnouncement({ title, message, busNumber, time, adminStudentId = 1 }) {
  const desc =
    `ANNOUNCEMENT|` +
    `Title:${title}|` +
    `Msg:${message}|` +
    `Bus:${busNumber || ""}|` +
    `Time:${time || ""}`;

  return reportLostItem({
    studentId: adminStudentId,
    description: desc,
    status: "Found",
  });
}

export async function getFoundAnnouncements() {
  const data = await getAllLostItems();
  const arr = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
  return arr.filter((x) => String(x?.description ?? x?.Description ?? "").startsWith("ANNOUNCEMENT|"));
}

export function parseAnnouncementFromDescription(desc) {
  const s = String(desc ?? "");
  if (!s.startsWith("ANNOUNCEMENT|")) return null;

  const parts = s.split("|").slice(1);
  const map = {};
  for (const p of parts) {
    const idx = p.indexOf(":");
    if (idx > -1) map[p.slice(0, idx)] = p.slice(idx + 1);
  }

  return {
    title: map.Title || "",
    message: map.Msg || "",
    bus: map.Bus || "",
    time: map.Time || "",
  };
}
