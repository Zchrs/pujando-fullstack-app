import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const api = (import.meta.env.VITE_APP_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
let socket;
let subscribers = 0;

export function useRealtimeVersion() {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!socket) socket = io(api.replace(/\/api$/, ""), { autoConnect: false });
    subscribers += 1;
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setVersion(v => v + 1), 120);
    };
    socket.on("connect", refresh);
    socket.on("workspace:changed", refresh);
    socket.on("bid:placed", refresh);
    socket.on("auction:created", refresh);
    socket.on("auction:updated", refresh);
    if (!socket.connected) socket.connect();
    return () => {
      clearTimeout(timer);
      socket.off("connect", refresh);
      socket.off("workspace:changed", refresh);
      socket.off("bid:placed", refresh);
      socket.off("auction:created", refresh);
      socket.off("auction:updated", refresh);
      subscribers -= 1;
      if (!subscribers) socket.disconnect();
    };
  }, []);
  return version;
}
