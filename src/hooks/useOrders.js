import { useEffect, useState } from "react";
import { getOrders } from "../services/orderService";

const useOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isCancelled = false;

    const loadOrders = async () => {
      try {
        setLoading(true);
        const data = await getOrders();
        if (!isCancelled) {
          setOrders(data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadOrders();

    const handleOrdersChanged = () => {
      loadOrders();
    };

    const intervalId = typeof window !== "undefined"
      ? window.setInterval(() => {
          loadOrders();
        }, 10000)
      : null;

    if (typeof window !== "undefined") {
      window.addEventListener("orders:changed", handleOrdersChanged);
    }

    return () => {
      isCancelled = true;
      if (intervalId) {
        window.clearInterval(intervalId);
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("orders:changed", handleOrdersChanged);
      }
    };
  }, []);

  return { orders, setOrders, loading };
};

export default useOrders;
