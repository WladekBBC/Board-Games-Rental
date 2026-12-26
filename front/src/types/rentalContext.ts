import { IRental } from "@/interfaces/rental";

/** Column and direction of sorting in the rental list */
export type SortConfig = {
  key: "rentedAt" | "title" | "index";
  direction: "asc" | "desc";
};

/** Field searched in the rental list */
export type SearchType = "index" | "title" | "date";

/** Operations on rentals sent through the /rentals namespace */
export type RentalActionType = "add" | "return" | "delete";

/** Operations on the waiting queue */
export type QueueActionType = "getQueueStatus" | "joinQueue" | "leaveQueue";

/**
 * Answer of the server to a queue operation
 * (queueStatus, joinQueueStatus, leaveQueueStatus)
 */
export type QueueResponse = {
  status: number;
  message?: string;
  inQueue?: boolean;
  position?: number;
};

/** Position of the user in the queue for a game */
export type QueuePosition = { position: number };

/** Data of a new rental (id and return date are set by the server) */
export type Rent = Omit<IRental, "id" | "returnedAt">;

/** Values provided by RentalsContext */
export type RentalsContextType = {
  rentals: IRental[];
  loading: boolean;
  /** Sends a rental operation and calls one of the handlers with the result */
  rentalAction: (
    action: RentalActionType,
    data: Partial<IRental>,
    handleSuccess: () => void,
    handleError: (error: Error) => void,
  ) => void;
  /** Sends a queue operation and passes the answer of the server */
  queueAction: (
    action: QueueActionType,
    data: { gameId: number },
    handleSuccess: (res: QueueResponse) => void,
    handleError?: (error: Error) => void,
  ) => void;
  /** Subscriptions to queue events of one game; return an unsubscribe function */
  onQueueJoined: (
    gameId: number,
    handler: (data: QueuePosition) => void,
  ) => () => void;
  onQueueUpdated: (
    gameId: number,
    handler: (data: QueuePosition) => void,
  ) => () => void;
  onAutoRented: (gameId: number, handler: () => void) => () => void;
  sortConfig: SortConfig;
  setSortConfig: (config: SortConfig) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchType: SearchType;
  setSearchType: (type: SearchType) => void;
  /** Rentals after searching and sorting */
  filteredAndSortedRentals: IRental[];
};
