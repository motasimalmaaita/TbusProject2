// src/api/poll.service.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./client";

// =======================
// Helpers
// =======================
function safeUrl(path) {
  return encodeURI(path);
}

function toInt(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

async function getToken() {
  const t1 = await AsyncStorage.getItem("@token");
  if (t1) return t1;
  const t2 = await AsyncStorage.getItem("token");
  if (t2) return t2;
  return "";
}

async function authHeaders() {
  const token = await getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function extractError(err) {
  const status = err?.response?.status;
  const data = err?.response?.data;

  const msg =
    (typeof data === "string" && data) ||
    data?.message ||
    data?.title ||
    (data ? JSON.stringify(data) : "") ||
    err?.message ||
    "Unknown error";

  return { status, msg, data };
}

function isFailureMessage(data) {
  const m = (typeof data === "string" ? data : data?.message) ?? "";
  const s = String(m).toLowerCase();
  return (
    s.includes("fail") ||
    s.includes("error") ||
    s.includes("exception") ||
    s.includes("not found") ||
    s.includes("invalid")
  );
}

function normalizeArray(resData) {
  const d = resData?.data ?? resData?.Data ?? resData?.result ?? resData?.Result ?? resData;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.Data)) return d.Data;
  if (Array.isArray(d?.result)) return d.result;
  if (Array.isArray(d?.Result)) return d.Result;
  return [];
}

// =======================
// Pickers
// =======================
export const pickPollId = (p) =>
  toInt(p?.id ?? p?.Id ?? p?.pollId ?? p?.PollId ?? 0) || 0;

export const pickOptionId = (o) =>
  toInt(
    o?.optionId ??
      o?.OptionId ??
      o?.pollOptionId ??
      o?.PollOptionId ??
      o?.id ??
      o?.Id ??
      0
  ) || 0;

export const pickOptionText = (o) =>
  String(
    o?.text ??
      o?.Text ??
      o?.option ??
      o?.Option ??
      o?.optionText ??
      o?.OptionText ??
      ""
  ).trim();

export const pickVoteCount = (o) =>
  toInt(o?.voteCount ?? o?.VoteCount ?? o?.count ?? o?.Count ?? 0);

// =========================
// GET Active Polls
// Swagger: GET /api/Poll/Get Active Polls
// =========================
export async function getActivePolls() {
  try {
    const headers = await authHeaders();
    const res = await api.get(safeUrl("/api/Poll/Get Active Polls"), {
      headers: Object.keys(headers).length ? headers : undefined,
    });

    if (isFailureMessage(res.data)) {
      throw new Error(res.data?.message || "Get Active Polls failed");
    }

    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(`فشل تحميل الاستطلاعات: ${msg}`);
  }
}

// =========================
// GET Options By PollId ✅
// Swagger: GET /api/Poll/Get:OptionPollsByPollId?id=3
// =========================
export async function getOptionsByPollId(pollId) {
  try {
    const headers = await authHeaders();
    const pid = toInt(pollId);
    if (!pid) return [];

    const res = await api.get(safeUrl("/api/Poll/Get:OptionPollsByPollId"), {
      headers: Object.keys(headers).length ? headers : undefined,
      params: { id: pid, pollId: pid }, // مرونة
    });

    if (isFailureMessage(res.data)) return [];
    return normalizeArray(res.data);
  } catch {
    return [];
  }
}

// Alias واضح للأدمن (نفس الدالة)
export async function getPollOptionsWithCounts(pollId) {
  return getOptionsByPollId(pollId);
}

// =========================
// GET Active Polls + Options (with voteCount) ✅
// =========================
export async function getActivePollsWithOptions() {
  const res = await getActivePolls();
  const polls = normalizeArray(res);

  const withOptions = await Promise.all(
    polls.map(async (p) => {
      const pollId = pickPollId(p);
      const options = pollId ? await getOptionsByPollId(pollId) : [];
      return { ...p, pollOptions: options };
    })
  );

  return withOptions;
}

// =========================
// CREATE Poll
// Swagger: POST /api/Poll/CreatePoll
// =========================
export async function createPoll(payload) {
  try {
    const headers = await authHeaders();

    const question =
      payload?.question ?? payload?.Question ?? payload?.text ?? payload?.Text ?? "";

    const body = { ...payload, question, Question: question };

    const res = await api.post(safeUrl("/api/Poll/CreatePoll"), body, {
      headers: Object.keys(headers).length ? headers : undefined,
    });

    if (isFailureMessage(res.data)) {
      throw new Error(res.data?.message || "Create Poll failed");
    }

    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(`فشل إنشاء الاستطلاع: ${msg}`);
  }
}

// =========================
// UPDATE Poll ✅
// Swagger: PUT /api/Poll/Update:Poll?id=1
// =========================
export async function updatePoll(id, payload) {
  try {
    const headers = await authHeaders();
    const pid = toInt(id);
    if (!pid) throw new Error("id is missing");

    const question =
      payload?.question ?? payload?.Question ?? payload?.text ?? payload?.Text ?? "";

    const body = { ...(payload || {}), id: pid, question, Question: question };

    const res = await api.put(safeUrl("/api/Poll/Update:Poll"), body, {
      headers: Object.keys(headers).length ? headers : undefined,
      params: { id: pid },
    });

    if (isFailureMessage(res.data)) {
      throw new Error(res.data?.message || "Update Poll failed");
    }

    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(`فشل تعديل الاستطلاع: ${msg}`);
  }
}

// =========================
// VOTE ✅ (Query Params)
// Swagger: POST /api/Poll/VoteAsync?studentId=2&pollId=15&optionId=4
// =========================
export async function voteAsync(studentId, pollId, optionId) {
  try {
    const headers = await authHeaders();

    const sid = toInt(studentId);
    const pid = toInt(pollId);
    const oid = toInt(optionId);

    if (!sid || !pid || !oid)
      throw new Error("studentId/pollId/optionId is missing");

    const res = await api.post(safeUrl("/api/Poll/VoteAsync"), null, {
      headers: Object.keys(headers).length ? headers : undefined,
      params: { studentId: sid, pollId: pid, optionId: oid },
    });

    if (isFailureMessage(res.data)) {
      throw new Error(res.data?.message || "Vote failed");
    }

    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(`فشل التصويت: ${msg}`);
  }
}

// =========================
// ADD OPTION ✅
// Swagger: POST /api/Poll/AddOption?pollId=9&option=09:00
// =========================
export async function addOption(pollId, optionText) {
  try {
    const headers = await authHeaders();
    const pid = toInt(pollId);
    const opt = String(optionText ?? "").trim();

    if (!pid || !opt) throw new Error("pollId/option is missing");

    const res = await api.post(safeUrl("/api/Poll/AddOption"), null, {
      headers: Object.keys(headers).length ? headers : undefined,
      params: { pollId: pid, option: opt },
    });

    if (isFailureMessage(res.data)) {
      throw new Error(res.data?.message || "Add Option failed");
    }

    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(`فشل إضافة خيار: ${msg}`);
  }
}

// =========================
// CLOSE Poll ✅
// Swagger: PUT /api/Poll/Close Poll?id=18
// =========================
export async function closePoll(pollId) {
  try {
    const headers = await authHeaders();
    const pid = toInt(pollId);
    if (!pid) throw new Error("id is missing");

    const res = await api.put(safeUrl("/api/Poll/Close Poll"), null, {
      headers: Object.keys(headers).length ? headers : undefined,
      params: { id: pid },
    });

    if (isFailureMessage(res.data)) {
      throw new Error(res.data?.message || "Close Poll failed");
    }

    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(`فشل إغلاق الاستطلاع: ${msg}`);
  }
}

// =========================
// DELETE ✅
// Swagger: DELETE /api/Poll/Delete Poll?id=4
// =========================
export async function deletePoll(id) {
  try {
    const headers = await authHeaders();
    const pid = toInt(id);
    if (!pid) throw new Error("id is missing");

    const res = await api.delete(safeUrl("/api/Poll/Delete Poll"), {
      headers: Object.keys(headers).length ? headers : undefined,
      params: { id: pid },
    });

    if (isFailureMessage(res.data)) {
      throw new Error(res.data?.message || "Delete Poll failed");
    }

    return res.data;
  } catch (err) {
    const { msg } = extractError(err);
    throw new Error(`فشل حذف الاستطلاع: ${msg}`);
  }
}
