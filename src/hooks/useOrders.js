import { useEffect, useState } from "react";
import { getOrders } from "../services/orderService";

const useOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;
    let inFlight = null;
    let refreshTimer = null;
    let isInitialLoad = true;

    const loadOrders = async () => {
      if (inFlight) return inFlight;

      try {
        if (isInitialLoad) setLoading(true);
        inFlight = getOrders();
        const data = await inFlight;
        if (!isCancelled) {
          setOrders(data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        inFlight = null;
        isInitialLoad = false;
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    void loadOrders();

    const scheduleRefresh = () => {
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        void loadOrders();
      }, 100);
    };

    const handleOrdersChanged = () => {
      scheduleRefresh();
    };

    const handlePageReturn = () => {
      if (document.visibilityState === "visible") scheduleRefresh();
    };

    if (typeof window !== "undefined") {
      window.addEventListener("orders:changed", handleOrdersChanged);
      window.addEventListener("focus", handleOrdersChanged);
      document.addEventListener("visibilitychange", handlePageReturn);
    }

    return () => {
      isCancelled = true;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      if (typeof window !== "undefined") {
        window.removeEventListener("orders:changed", handleOrdersChanged);
        window.removeEventListener("focus", handleOrdersChanged);
        document.removeEventListener("visibilitychange", handlePageReturn);
      }
    };
  }, []);

  return { orders, setOrders, loading };
};

export default useOrders;
