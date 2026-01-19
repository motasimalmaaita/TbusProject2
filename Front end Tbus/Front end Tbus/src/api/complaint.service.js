// src/api/complaint.service.js
import api from "./client";

function extractError(err) {
  const data = err?.response?.data;
  const msg =
    (typeof data === "string" && data) ||
    data?.message ||
    data?.title ||
    (data ? JSON.stringify(data) : "") ||
    err?.message ||
    "Something went wrong";
  return new Error(msg);
}

// Robust helpers
async function tryGet(paths) {
  let lastErr = null;
  for (const p of paths) {
    try {
      const res = await api.get(p);
      return res.data;
    } catch (e) {
      lastErr = e;
      console.log("Complaint tryGet fail:", p, e?.response?.status, e?.response?.data);
    }
  }
  throw extractError(lastErr);
}

async function tryPost(paths, payload) {
  let lastErr = null;
  for (const p of paths) {
    try {
      const res = await api.post(p, payload);
      return res.data;
    } catch (e) {
      lastErr = e;
      console.log("Complaint tryPost fail:", p, e?.response?.status, e?.response?.data);
    }
  }
  throw extractError(lastErr);
}

async function tryPut(paths) {
  let lastErr = null;
  for (const p of paths) {
    try {
      const res = await api.put(p);
      return res.data;
    } catch (e) {
      lastErr = e;
      console.log("Complaint tryPut fail:", p, e?.response?.status, e?.response?.data);
    }
  }
  throw extractError(lastErr);
}

/**
 * POST /api/Complaint/:SubmitComplaint
 * ✅ لازم attachmentUrl بالاسم نفسه
 */
export async function submitComplaint({ studentId, title, description, attachmentUrl }) {
  const sid = Number(studentId);
  if (!Number.isFinite(sid) || sid <= 0) {
    throw new Error("studentId is missing/invalid (check login user data).");
  }

  const att =
    attachmentUrl === undefined || attachmentUrl === null
      ? "null"
      : String(attachmentUrl);

  const payload = {
    id: 0,
    studentId: sid,
    title: String(title ?? "").trim(),
    description: String(description ?? "").trim(),
    attachmentUrl: att,
    createdAt: new Date().toISOString(),
    status: "Pending",
  };

  return tryPost(
    [
      "/api/Complaint/:SubmitComplaint",
      "/Api/Complaint/:SubmitComplaint",
      "/api/Complaint/SubmitComplaint",
      "/Api/Complaint/SubmitComplaint",
    ],
    payload
  );
}

/** GET Student Complaints */
export async function getStudentComplaints(studentId) {
  const id = Number(studentId);
  if (!Number.isFinite(id) || id <= 0) {
    throw new Error("studentId is missing/invalid (check login user data).");
  }

  return tryGet([
    `/api/Complaint/Get:StudentComplaints(StudentId)?studentId=${id}`,
    `/api/Complaint/Get:StudentComplaints(StudentId)?StudentId=${id}`,
    `/api/Complaint/Get:StudentComplaints(StudentId)?id=${id}`,
    `/api/Complaint/Get:StudentComplaints(StudentId)?Id=${id}`,

    `/Api/Complaint/Get:StudentComplaints(StudentId)?studentId=${id}`,
    `/Api/Complaint/Get:StudentComplaints(StudentId)?StudentId=${id}`,
    `/Api/Complaint/Get:StudentComplaints(StudentId)?id=${id}`,
    `/Api/Complaint/Get:StudentComplaints(StudentId)?Id=${id}`,
  ]);
}

/** GET All Complaints (Admin) */
export async function getAllComplaints() {
  return tryGet([
    "/api/Complaint/Get:AllComplaints",
    "/Api/Complaint/Get:AllComplaints",
  ]);
}

/**
 * ✅ PUT /api/Complaint/Update:ComplaintStatus(Id)
 * swagger: complaintId (query) + status (query)
 */
export async function updateComplaintStatus({ complaintId, status }) {
  const cid = Number(complaintId);
  const st = String(status ?? "").trim();

  if (!Number.isFinite(cid) || cid <= 0) {
    throw new Error("complaintId is missing/invalid.");
  }
  if (!st) {
    throw new Error("status is required.");
  }

  const q1 = `/api/Complaint/Update:ComplaintStatus(Id)?complaintId=${cid}&status=${encodeURIComponent(st)}`;
  const q2 = `/Api/Complaint/Update:ComplaintStatus(Id)?complaintId=${cid}&status=${encodeURIComponent(st)}`;

  return tryPut([q1, q2]);
}
