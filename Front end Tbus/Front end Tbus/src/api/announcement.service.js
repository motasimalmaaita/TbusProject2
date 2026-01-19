// src/api/announcement.service.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./client";

// -------------------- Helpers --------------------
function safeJson(x) {
  try {
    return JSON.stringify(x, null, 2);
  } catch {
    return String(x);
  }
}

function safeUrl(path) {
  return encodeURI(path);
}

async function authHeaders() {
  const token = await AsyncStorage.getItem("token");
  return { Authorization: `Bearer ${token}` };
}

function extractError(err) {
  const status = err?.response?.status;
  const url = err?.config?.url;
  const data = err?.response?.data;

  if (status === 401) return "انتهت صلاحية التوكن. اعملي تسجيل دخول من جديد.";
  if (status === 403) return "ما عندك صلاحية لتنفيذ هذه العملية.";

  if (data?.errors) {
    return `(${status}) ${url}\n${data.title || "Validation error"}\n${safeJson(data.errors)}`;
  }
  if (typeof data === "string") return `(${status}) ${url}\n${data}`;
  if (data) return `(${status}) ${url}\n${safeJson(data)}`;
  return err?.message || "حدث خطأ غير متوقع";
}

async function tryGetCandidates(candidates) {
  let lastErr;
  for (const c of candidates) {
    try {
      const res = await api.get(safeUrl(c.url), c.config ?? undefined);
      return res.data;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function tryPostCandidates(candidates) {
  let lastErr;
  for (const c of candidates) {
    try {
      const res = await api.post(safeUrl(c.url), c.data ?? {}, c.config ?? undefined);
      return res.data;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function tryPutCandidates(candidates) {
  let lastErr;
  for (const c of candidates) {
    try {
      const res = await api.put(safeUrl(c.url), c.data ?? {}, c.config ?? undefined);
      return res.data;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function tryDeleteCandidates(candidates) {
  let lastErr;
  for (const c of candidates) {
    try {
      const res = await api.delete(safeUrl(c.url), c.config ?? undefined);
      return res.data;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

// -------------------- Normalizers --------------------
export function normalizeAnnouncement(a) {
  const id = Number(a?.id ?? a?.Id ?? a?.announcementId ?? a?.AnnouncementId ?? 0) || 0;

  const title = String(a?.title ?? a?.Title ?? a?.subject ?? a?.Subject ?? "");
  const content = String(a?.content ?? a?.Content ?? a?.message ?? a?.Message ?? a?.body ?? a?.Body ?? "");

  const createdAt =
    a?.createdAt ??
    a?.CreatedAt ??
    a?.date ??
    a?.Date ??
    a?.postedAt ??
    a?.PostedAt ??
    a?.createdOn ??
    a?.CreatedOn ??
    "";

  return {
    id,
    title,
    content,
    createdAt: String(createdAt || ""),
    raw: a,
  };
}

function asArray(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.items)) return res.items;
  return [];
}

// -------------------- API --------------------

// GET all announcements
export async function getAllAnnouncements() {
  try {
    const headers = await authHeaders();

    const candidates = [
      { url: "/api/Announcement/GetAll", config: { headers } },
      { url: "/api/Announcements/GetAll", config: { headers } },
      { url: "/api/Announcement/Get:AllAnnouncements", config: { headers } },
      { url: "/api/AnnouncementService/GetAllAnnouncements", config: { headers } },
      { url: "/api/AnnouncementService/GetAll", config: { headers } },
      // أحياناً تكون نفس المسار بدون حماية:
      { url: "/api/Announcement/GetAll" },
      { url: "/api/Announcements/GetAll" },
    ];

    const data = await tryGetCandidates(candidates);
    return asArray(data).map(normalizeAnnouncement);
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// POST create announcement
export async function createAnnouncement(payload) {
  try {
    const headers = await authHeaders();

    // نجرب camelCase و PascalCase
    const camel = {
      id: payload?.id ?? 0,
      title: payload?.title ?? "",
      content: payload?.content ?? "",
      createdAt: payload?.createdAt,
    };
    const pascal = {
      Id: camel.id,
      Title: camel.title,
      Content: camel.content,
      CreatedAt: camel.createdAt,
    };

    const candidates = [
      { url: "/api/Announcement/Create", data: camel, config: { headers } },
      { url: "/api/Announcements/Create", data: camel, config: { headers } },
      { url: "/api/AnnouncementService/CreateAnnouncement", data: camel, config: { headers } },
      { url: "/api/AnnouncementService/Create", data: camel, config: { headers } },

      { url: "/api/Announcement/Create", data: pascal, config: { headers } },
      { url: "/api/Announcements/Create", data: pascal, config: { headers } },
      { url: "/api/AnnouncementService/CreateAnnouncement", data: pascal, config: { headers } },
      { url: "/api/AnnouncementService/Create", data: pascal, config: { headers } },
    ];

    return await tryPostCandidates(candidates);
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// PUT update announcement (إذا موجود)
export async function updateAnnouncement(id, payload) {
  try {
    const headers = await authHeaders();
    const annId = Number(id);
    if (!annId) throw new Error("announcement id is missing");

    const camel = {
      id: annId,
      title: payload?.title ?? "",
      content: payload?.content ?? "",
    };
    const pascal = {
      Id: annId,
      Title: camel.title,
      Content: camel.content,
    };

    const candidates = [
      { url: "/api/Announcement/Update", data: camel, config: { headers, params: { id: annId } } },
      { url: "/api/Announcements/Update", data: camel, config: { headers, params: { id: annId } } },
      { url: "/api/AnnouncementService/UpdateAnnouncement", data: camel, config: { headers, params: { id: annId } } },

      { url: "/api/Announcement/Update", data: pascal, config: { headers, params: { id: annId } } },
      { url: "/api/Announcements/Update", data: pascal, config: { headers, params: { id: annId } } },
      { url: "/api/AnnouncementService/UpdateAnnouncement", data: pascal, config: { headers, params: { id: annId } } },
    ];

    return await tryPutCandidates(candidates);
  } catch (err) {
    throw new Error(extractError(err));
  }
}

// DELETE announcement (إذا موجود)
export async function deleteAnnouncement(id) {
  try {
    const headers = await authHeaders();
    const annId = Number(id);
    if (!annId) throw new Error("announcement id is missing");

    const candidates = [
      { url: `/api/Announcement/Delete?id=${encodeURIComponent(annId)}`, config: { headers } },
      { url: `/api/Announcements/Delete?id=${encodeURIComponent(annId)}`, config: { headers } },
      { url: `/api/AnnouncementService/DeleteAnnouncement?id=${encodeURIComponent(annId)}`, config: { headers } },

      // أحياناً يكون المسار هيك:
      { url: `/api/Announcement/${encodeURIComponent(annId)}`, config: { headers } },
      { url: `/api/Announcements/${encodeURIComponent(annId)}`, config: { headers } },
    ];

    return await tryDeleteCandidates(candidates);
  } catch (err) {
    throw new Error(extractError(err));
  }
}
