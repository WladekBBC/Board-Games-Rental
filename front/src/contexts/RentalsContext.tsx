"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
  useRef,
} from "react";
import { IRental } from "@/interfaces/rental";
import {
  RentalsContextType,
  SortConfig,
  SearchType,
} from "@/types/rentalContext";
import { Method, request } from "@/interfaces/api";
import { useAuth } from "./AuthContext";
import { io, Socket } from "socket.io-client";
import { getWsUrl } from "@/lib/env";
import { Perms } from "@/interfaces/perms";

const RentalsContext = createContext<RentalsContextType | undefined>(undefined);

export function RentalsProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [rentals, setRentals] = useState<IRental[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortConfig, setSortConfig] = useState<SortConfig>({
    key: "rentedAt",
    direction: "desc",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState<SearchType>("title");

  const { JWT, permissions } = useAuth();
  const isStaff = permissions === Perms.A || permissions === Perms.R;

  const getAllRentals = useCallback(() => {
    setLoading(true);
    // Staff sees every rental, a regular user only own rentals
    request<IRental[]>(isStaff ? "rental" : "rental/mine", Method.GET)
      .then((res) => setRentals(res))
      .catch(() => setRentals([]))
      .finally(() => setLoading(false));
  }, [isStaff]);

  const filteredAndSortedRentals = [...rentals]
    .filter((rental) => {
      if (!searchQuery) return true;

      const searchLower = searchQuery.toLowerCase();

      switch (searchType) {
        case "index":
          return rental.index.toLowerCase().includes(searchLower);
        case "title":
          return rental.game.title.toLowerCase().includes(searchLower);
        case "date": {
          const rentDate = new Date(rental.rentedAt).toLocaleDateString();
          const returnDate = rental.returnedAt
            ? new Date(rental.returnedAt).toLocaleDateString()
            : "";
          return (
            rentDate.includes(searchLower) || returnDate.includes(searchLower)
          );
        }
        default:
          return true;
      }
    })
    .sort((a: IRental, b) => {
      if (sortConfig.key === "title") {
        return sortConfig.direction === "asc"
          ? a.game.title.localeCompare(b.game.title)
          : b.game.title.localeCompare(a.game.title);
      }

      if (sortConfig.key === "rentedAt") {
        return sortConfig.direction === "asc"
          ? new Date(a.rentedAt).getTime() - new Date(b.rentedAt).getTime()
          : new Date(b.rentedAt).getTime() - new Date(a.rentedAt).getTime();
      }

      return sortConfig.direction === "asc"
        ? a.index.localeCompare(b.index)
        : b.index.localeCompare(a.index);
    });

  useEffect(() => {
    if (!JWT) {
      setRentals([]);
      setLoading(false);
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Clean up any existing socket before creating a new one
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    const socket = io(`${getWsUrl()}/rentals`, {
      transports: ["websocket"],
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 2500,
      reconnectionAttempts: 10,
      auth: {
        token: JWT,
      },
    });

    socket.on("connect", () => {
      console.log("[WebSocket] Connected to rentals namespace");
      getAllRentals();
    });

    socket.on("connect_error", (error) => {
      console.error("[WebSocket] Connection error:", error.message);
      setLoading(false);
    });

    socket.on("reconnect", () => {
      console.log("[WebSocket] Reconnected");
      getAllRentals();
    });

    // A user that got a game from the queue refreshes own rentals
    const handleAutoRented = () => {
      if (!isStaff) getAllRentals();
    };
    socket.on("autoRented", handleAutoRented);

    socket.on("rentalCreated", (rental: IRental) => {
      setRentals((prev) =>
        prev.some((existing) => existing.id === rental.id)
          ? prev
          : [...prev, rental],
      );
    });
    socket.on("rentalStatusChanged", (rental: IRental) => {
      setRentals((prev) => prev.map((r) => (r.id === rental.id ? rental : r)));
    });
    socket.on("rentalDeleted", (id: number) => {
      setRentals((prev) => prev.filter((r) => r.id !== id));
    });

    socketRef.current = socket;

    return () => {
      socket.off("connect");
      socket.off("connect_error");
      socket.off("reconnect");
      socket.off("autoRented", handleAutoRented);
      socket.off("rentalCreated");
      socket.off("rentalStatusChanged");
      socket.off("rentalDeleted");
      socket.disconnect();
      socketRef.current = null;
    };
  }, [JWT, isStaff, getAllRentals]);

  const rentalAction = (
    action: "add" | "return" | "delete",
    data: Partial<IRental>,
    handleSuccess: () => void,
    handleError: (error: Error) => void,
  ) => {
    const socket = socketRef.current;
    if (!socket) {
      handleError(new Error("Socket not connected"));
      return;
    }

    socket.emit(action, data);
    socket.once(
      `${action}Status`,
      (res: { status?: number; message?: string }) => {
        if (res?.status === 200) {
          handleSuccess();
        } else {
          handleError(
            new Error(res?.message ?? "Request failed", { cause: res?.status }),
          );
        }
      },
    );
  };

  const queueAction = (
    action: "getQueueStatus" | "joinQueue" | "leaveQueue",
    data: { gameId: number },
    handleSuccess: (res: any) => void,
    handleError?: (error: Error) => void,
  ) => {
    const socket = socketRef.current;
    if (!socket) {
      handleError?.(new Error("Socket not connected"));
      return;
    }

    const statusEvent =
      action === "joinQueue"
        ? "joinQueueStatus"
        : action === "leaveQueue"
          ? "leaveQueueStatus"
          : "queueStatus";

    socket.emit(action, data);
    socket.once(statusEvent, (res: any) => {
      handleSuccess(res);
    });
  };

  const onQueueJoined = useCallback(
    (gameId: number, handler: (data: { position: number }) => void) => {
      const socket = socketRef.current;
      if (!socket) return () => {};

      const listener = (data: { position: number; gameId: number }) => {
        if (data.gameId === gameId) handler(data);
      };
      socket.on("queueJoined", listener);
      return () => {
        socket.off("queueJoined", listener);
      };
    },
    [],
  );

  const onQueueUpdated = useCallback(
    (gameId: number, handler: (data: { position: number }) => void) => {
      const socket = socketRef.current;
      if (!socket) return () => {};

      const listener = (data: { position: number; gameId: number }) => {
        if (data.gameId === gameId) handler(data);
      };
      socket.on("queueUpdated", listener);
      return () => {
        socket.off("queueUpdated", listener);
      };
    },
    [],
  );

  const onAutoRented = useCallback((gameId: number, handler: () => void) => {
    const socket = socketRef.current;
    if (!socket) return () => {};

    const listener = (rental: any) => {
      if (rental.game?.id === gameId) handler();
    };
    socket.on("autoRented", listener);
    return () => {
      socket.off("autoRented", listener);
    };
  }, []);

  return (
    <RentalsContext.Provider
      value={{
        rentals,
        loading,
        rentalAction,
        queueAction,
        onQueueJoined,
        onQueueUpdated,
        onAutoRented,
        sortConfig,
        setSortConfig,
        searchQuery,
        setSearchQuery,
        searchType,
        setSearchType,
        filteredAndSortedRentals,
      }}
    >
      {children}
    </RentalsContext.Provider>
  );
}

export function useRentals() {
  const context = useContext(RentalsContext);
  if (context === undefined) {
    throw new Error("useRentals must be used within a RentalsProvider");
  }
  return context;
}
