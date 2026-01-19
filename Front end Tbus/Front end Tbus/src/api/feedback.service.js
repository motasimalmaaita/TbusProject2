// src/api/feedback.service.js
import api from "./client";

function extractError(err) {
  const data = err?.response?.data;
  const msg =
    data?.message ||
    data?.title ||
    (typeof data === "string" ? data : "") ||
    err?.message ||
    "Something went wrong";
  return new Error(msg);
}

const toInt = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const asArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  if (Array.isArray(res?.result)) return res.result;
  if (Array.isArray(res?.data?.result)) return res.data.result;
  return [];
};

/**
 * ✅ Admin: Get all feedbacks
 * GET /api/Feedbacks/Get:AllFeedbacks
 */
export const getAllFeedbacks = async () => {
  try {
    const res = await api.get("/api/Feedbacks/Get:AllFeedbacks");
    return asArray(res?.data);
  } catch (err) {
    throw extractError(err);
  }
};

/**
 * ✅ Student: Get feedbacks by student
 * GET /api/Feedbacks/Get:FeedbacksByStudent(Id)?id=1
 */
export const getStudentFeedbacks = async (studentId) => {
  const id = toInt(studentId);
  if (!id) return [];

  try {
    const res = await api.get("/api/Feedbacks/Get:FeedbacksByStudent(Id)", {
      params: { id },
    });
    return asArray(res?.data);
  } catch (err) {
    // لو ما عند الطالب أي feedbacks يرجع [] بدل error
    if (err?.response?.status === 404) return [];
    throw extractError(err);
  }
};

/**
 * ✅ Admin: Delete feedback
 * DELETE /api/Feedbacks/Delete Feedback?id=8
 */
export const deleteFeedback = async (id) => {
  const fid = toInt(id);
  if (!fid) throw new Error("Invalid id (0)");

  try {
    const res = await api.delete("/api/Feedbacks/Delete Feedback", {
      params: { id: fid },
    });
    return res?.data;
  } catch (err) {
    throw extractError(err);
  }
};

/**
 * ✅ Student: Submit feedback
 * POST /api/Feedbacks/:SubmitFeedback
 */
export const submitFeedback = async (payload = {}) => {
  const sid = toInt(payload.studentId ?? payload.StudentId ?? 0);
  if (!sid) throw new Error("studentId is missing/invalid.");

  const body = {
    id: 0,
    rating: toInt(payload.rating ?? payload.Rating ?? 0),
    comment: String(
      payload.comment ??
        payload.Comment ??
        payload.details ??
        payload.Details ??
        payload.description ??
        payload.Description ??
        ""
    ).trim(),
    studentId: sid,
  };

  try {
    const res = await api.post("/api/Feedbacks/:SubmitFeedback", body);
    return res?.data;
  } catch (err) {
    throw extractError(err);
  }
};
