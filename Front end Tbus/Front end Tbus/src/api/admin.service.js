// src/api/admin.service.js
import api from "./client";

function toNum(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function asArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

async function tryGet(paths) {
  for (const p of paths) {
    try {
      const res = await api.get(p);
      return { ok: true, path: p, data: res.data };
    } catch (e) {
      console.log("TRYGET FAIL:", p, "STATUS:", e?.response?.status);
    }
  }
  return { ok: false, path: null, data: null };
}


export async function getAdminStats() {
  const stats = {
    totalReservations: 0,   
    activeBuses: 0,         
    todayPolls: 0,
    dailyPollYes: 0,    
    dailyPollNo: 0,         
    pendingComplaints: 0,
  };

  
  const complaintsRes = await tryGet([
    "/api/Complaint/Get:AllComplaints",
    "/Api/Complaint/Get:AllComplaints",
  ]);

  if (complaintsRes.ok) {
    const arr = asArray(complaintsRes.data);
    stats.pendingComplaints = toNum(
      arr.filter(
        (c) => String(c?.status ?? "").toLowerCase().trim() === "pending"
      ).length
    );
  }

  const pollsRes = await tryGet([
    "/api/Poll/Get Active Polls",
    "/Api/Poll/Get Active Polls",
  ]);

  if (pollsRes.ok) {
    const polls = asArray(pollsRes.data);
    const active = polls.filter((p) => p?.isClosed === false);
    stats.todayPolls = toNum(active.length);

    
    stats.dailyPollYes = 0;
    stats.dailyPollNo = 0;
  }

  
    const busesRes = await tryGet([
    "/api/BusService/GetAllBuse",
    "/Api/BusService/GetAllBuse",
  ]);

  console.log("BUSES RES OK?", busesRes.ok, "PATH:", busesRes.path);
  console.log("BUSES RAW:", busesRes.data);

  if (busesRes.ok) {
    const buses = asArray(busesRes.data);
    console.log("BUSES ARRAY LENGTH:", buses.length);
    console.log("FIRST BUS:", buses[0]);

    stats.activeBuses = toNum(
      buses.filter((b) => toNum(b?.availableSeats) > 0).length
    );
  } else {
    stats.activeBuses = 0;
  }



  stats.totalReservations = 0;

  return stats;
}
