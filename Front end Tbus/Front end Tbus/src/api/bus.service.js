// src/api/bus.service.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./client";

// =========================
// Helpers
// =========================
async function readToken() {
  const t1 = await AsyncStorage.getItem("@token");
  if (t1) return t1;
  const t2 = await AsyncStorage.getItem("token");
  return t2 || null;
}

async function authHeaders() {
  const token = await readToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function safeUrl(path) {
  return encodeURI(path);
}

function extractError(err) {
  const status = err?.response?.status;

  if (status === 401) return "انتهت صلاحية التوكن. اعملي تسجيل دخول من جديد.";
  if (status === 403) return "ما عندك صلاحية لتنفيذ هذه العملية.";

  const raw = err?.response?.data?.message || err?.response?.data || err?.message || "";
  const str = typeof raw === "string" ? raw : JSON.stringify(raw);

  if (status === 500) {
    if (
      str.toLowerCase().includes("delete statement conflicted") ||
      str.toLowerCase().includes("reference constraint")
    ) {
      return "لا يمكن حذف الباص لأنه مرتبط برحلات/حجوزات. افصلي الربط أو ألغِ الرحلات أولاً.";
    }
  }

  return (
    err?.response?.data?.message ||
    err?.response?.data ||
    err?.message ||
    "حدث خطأ غير متوقع"
  );
}

// =========================
// GET: All buses
// GET /api/BusService/GetAllBuse
// =========================
export async function getAllBuses() {
  try {
    const headers = await authHeaders();
    const res = await api.get(safeUrl("/api/BusService/GetAllBuse"), { headers });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// =========================
// POST: Add bus
// POST /api/BusService/(+)AddBuses
// =========================
export async function addBus(payload) {
  try {
    const headers = await authHeaders();
    const res = await api.post(safeUrl("/api/BusService/(+)AddBuses"), payload, { headers });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// =========================
// PUT: Update bus
// PUT /api/BusService/Update Bus?i=ID
// =========================
export async function updateBus(busId, payload) {
  try {
    const headers = await authHeaders();
    const id = Number(busId);
    if (!id) throw new Error("busId is missing");

    const url = `/api/BusService/Update Bus?i=${encodeURIComponent(id)}`;
    const res = await api.put(safeUrl(url), payload, { headers });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// =========================
// DELETE: Delete bus
// DELETE /api/BusService?id=ID
// =========================
export async function deleteBus(busId) {
  try {
    const headers = await authHeaders();
    const id = Number(busId);
    if (!id) throw new Error("busId is missing");

    const url = `/api/BusService?id=${encodeURIComponent(id)}`;
    const res = await api.delete(safeUrl(url), { headers });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// =========================
// GET: Bus By Id
// GET /api/BusService/GetBuseById?id=ID
// =========================
export async function getBusById(busId) {
  try {
    const headers = await authHeaders();
    const id = Number(busId);
    if (!id) throw new Error("busId is missing");

    const res = await api.get(safeUrl("/api/BusService/GetBuseById"), {
      headers,
      params: { id },
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// =========================
// GET: Bus trips
// GET /api/BusService/GetBusTrips?id=BUS_ID
// =========================
export async function getBusTrips(busId) {
  try {
    const headers = await authHeaders();
    const id = Number(busId);
    if (!id) throw new Error("busId is missing");

    const res = await api.get(safeUrl("/api/BusService/GetBusTrips"), {
      headers,
      params: { id },
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function hasBusTrips(busId) {
  const data = await getBusTrips(busId);
  const arr = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
  return arr.length > 0;
}

export async function getBusSeatCapacityAsync(params = {}) {
  try {
    const headers = await authHeaders();
    const res = await api.get(safeUrl("/api/BusService/GetBusSeatCapacityAsync"), {
      headers,
      params,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}

export async function busExists(params = {}) {
  try {
    const headers = await authHeaders();
    const res = await api.get(safeUrl("/api/BusService/BusExists"), {
      headers,
      params,
    });
    return res.data;
  } catch (err) {
    throw new Error(extractError(err));
  }
}
