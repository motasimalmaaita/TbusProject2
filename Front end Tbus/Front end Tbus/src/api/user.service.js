// src/api/user.service.js
import api from "./client";

function extractError(err) {
  const data = err?.response?.data;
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

function asArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.Data)) return data.Data;
  if (Array.isArray(data?.result)) return data.result;
  return [];
}

/**
 * يجرب أكثر من path (Api/api) ويرجع أول واحد يزبط
 * ✅ تحسين: يرجع آخر خطأ للمساعدة في التشخيص
 */
async function tryRequest(makeCalls) {
  let lastError = null;

  for (const fn of makeCalls) {
    try {
      const res = await fn();
      return { ok: true, data: res?.data };
    } catch (err) {
      lastError = err;
      // كمّلي
      // console.log("TRY FAIL:", err?.response?.status, err?.response?.data);
    }
  }

  return { ok: false, data: null, error: lastError };
}

// ==============================
// ✅ Drivers (Pending / Approve / Reject)
// ==============================

export async function getPendingDrivers() {
  const res = await tryRequest([
    () => api.get("/Api/User/Get:PendingDrivers"),
    () => api.get("/api/User/Get:PendingDrivers"),
  ]);

  return res.ok ? asArray(res.data) : [];
}

export async function approveDriver(id) {
  const _id = toInt(id);

  const res = await tryRequest([
    () => api.put("/Api/User/ApproveDriver", null, { params: { id: _id } }),
    () => api.put("/api/User/ApproveDriver", null, { params: { id: _id } }),
  ]);

  if (!res.ok) throw new Error(extractError(res.error) || "ApproveDriver failed");
  return res.data;
}

export async function rejectDriver(id) {
  const _id = toInt(id);

  const res = await tryRequest([
    () => api.put("/Api/User/RejectDriver", null, { params: { id: _id } }),
    () => api.put("/api/User/RejectDriver", null, { params: { id: _id } }),
  ]);

  if (!res.ok) throw new Error(extractError(res.error) || "RejectDriver failed");
  return res.data;
}

// ==============================
// ✅ Users (ByRole / GetAll / ById)
// ==============================

export async function getUsersByRole(role) {
  const res = await tryRequest([
    () => api.get("/Api/User/Get:UsersByRole", { params: { role } }),
    () => api.get("/api/User/Get:UsersByRole", { params: { role } }),
  ]);

  return res.ok ? asArray(res.data) : [];
}

export async function getAllUsers() {
  const res = await tryRequest([
    () => api.get("/Api/User/GetAll Users"),
    () => api.get("/api/User/GetAll Users"),
  ]);

  if (!res.ok) {
    throw new Error(
      extractError(res.error) ||
        "GetAll Users failed (maybe unauthorized/expired token)"
    );
  }

  return asArray(res.data);
}

/**
 * ✅ مهم لموضوع السائق:
 * يرجع user object فيه name
 * تحسين: لو ما لقى المستخدم، يرجع null بدل ما يطيح الشاشة
 */
export async function getUserById(id) {
  const _id = toInt(id);
  if (!_id) return null;

  const res = await tryRequest([
    () => api.get("/Api/User/Get:UserByIdAsync", { params: { id: _id } }),
    () => api.get("/api/User/Get:UserByIdAsync", { params: { id: _id } }),
  ]);

  if (!res.ok) {
    // إذا كان 404/NotFound نخليها null
    const status = res.error?.response?.status;
    if (status === 404) return null;

    throw new Error(extractError(res.error) || "Get User By Id failed");
  }

  return res.data ?? null;
}

export async function deleteUser(id) {
  const _id = toInt(id);

  const res = await tryRequest([
    () => api.delete("/Api/User/Delete User", { params: { id: _id } }),
    () => api.delete("/api/User/Delete User", { params: { id: _id } }),
  ]);

  if (!res.ok) throw new Error(extractError(res.error) || "Delete User failed");
  return res.data;
}
