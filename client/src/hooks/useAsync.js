import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../api";

// Runs an async loader, tracking loading/error state; `reload` re-runs it.
export default function useAsync(loader, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const alive = useRef(true);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await run();
      if (alive.current) setData(result);
      return result;
    } catch (e) {
      if (alive.current) setError(errorMessage(e));
      return null;
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [run]);

  useEffect(() => {
    alive.current = true;
    reload();
    return () => {
      alive.current = false;
    };
  }, [reload]);

  return { data, setData, loading, error, reload };
}
