// src/api/lostItem.service.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./client";

// ===== Helpers =====
async function authHeaders() {
  const token = await AsyncStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function safeUrl(path) {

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


export async function getLostItemsByStudentId(studentId) {
  const sid = Number(studentId);
  if (!sid) return [];

  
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
    
      }
    }

  
    const all = await getAllLostItems();
    const arr = Array.isArray(all) ? all : Array.isArray(all?.data) ? all.data : [];
    return arr.filter((x) => Number(pickStudentId(x)) === sid);
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(msg);
  }
}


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


export async function updateLostItemStatus(itemId, status) {
  const headers = await authHeaders();
  const idNum = Number(itemId);

  const path = "/api/LostItem/Update LostItem Status";

  
  try {
    const res = await api.put(
      safeUrl(path),
      null,
      { headers, params: { itemId: idNum, status } }
    );
    return res.data;
  } catch (err1) {
    const e1 = extractError(err1);

    
    try {
      const res2 = await api.put(
        safeUrl(path),
        null,
        { headers, params: { itemId: idNum, stutes: status } } 
      );
      return res2.data;
    } catch (err2) {
      const e2 = extractError(err2);
      
      throw new Error(e2?.msg || e1?.msg || "Failed to update status");
    }
  }
}


export async function deleteLostItem(id) {
  const headers = await authHeaders();
  const idNum = Number(id);

  const candidates = [
    "/api/LostItem/Delete LostItem",      //  نفس swagger
    "/api/LostItem/Delete%20LostItem",    // نفس الشي لكن صريح
    "/api/LostItem/DeleteLostItem",       // fallback
    "/api/LostItem/Delete",               // fallback
  ];

  let lastErr = null;

  for (const p of candidates) {
    try {
      const res = await api.delete(safeUrl(p), {
        headers,
        params: { id: idNum }, 
      });
      return res.data;
    } catch (err) {
      lastErr = err;
      const { status } = extractError(err);
      
      if (status && status !== 404) break;

    }
  }

  const { msg, status, data } = extractError(lastErr);
  console.log("DELETE LOST ITEM ERROR:", status, data);
  throw new Error(msg);
}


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
