import { useEffect, useState } from "react";
import axios from "axios";
import { useRealtimeVersion } from "./useRealtimeVersion";

const API = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
export function useAdminOverview() {
  const version = useRealtimeVersion();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    const token = localStorage.getItem("tokenAdmin") || sessionStorage.getItem("tokenAdmin");
    setError(false);
    axios.get(API + "/auctions/admin/overview", { headers: { "x-token": token } })
      .then(({ data: result }) => { if (live) setData(result.overview); })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [attempt, version]);
  return { data, error, retry: () => setAttempt(n => n + 1) };
}
