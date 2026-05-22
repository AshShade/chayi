import { useEffect, useRef } from "react";
import type { FileChange } from "./api";

export function useWebSocket(onChanges: (changes: FileChange[]) => void) {
  const cbRef = useRef(onChanges);
  cbRef.current = onChanges; // eslint-disable-line -- stable ref pattern per React docs

  useEffect(() => {
    let ws: WebSocket | null = null;

    function connect() {
      const protocol = location.protocol === "https:" ? "wss:" : "ws:";
      ws = new WebSocket(`${protocol}//${location.host}/ws`);

      ws.onmessage = (e) => {
        const msg = JSON.parse(e.data);
        if (msg.type === "changes") {
          cbRef.current(msg.data);
        }
      };

      ws.onclose = () => {
        setTimeout(connect, 2000);
      };
    }

    connect();
    return () => ws?.close();
  }, []);
}
