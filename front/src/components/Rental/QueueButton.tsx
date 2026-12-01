"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLang } from "@/contexts/LanguageContext";
import { useRentals } from "@/contexts/RentalsContext";
import { useMessage } from "@/contexts/MessageContext";

type QueueButtonProps = {
  gameId: number;
  quantity: number;
  onQueueJoin?: () => void;
  onQueueLeave?: () => void;
  onAutoRent?: () => void;
};

export const QueueButton = ({
  gameId,
  quantity,
  onQueueJoin,
  onQueueLeave,
  onAutoRent,
}: QueueButtonProps) => {
  const { JWT, user } = useAuth();
  const { language } = useLang();
  const { queueAction, onQueueJoined, onQueueUpdated, onAutoRented } =
    useRentals();
  const { showSuccess, showError } = useMessage();
  const [inQueue, setInQueue] = useState(false);
  const [position, setPosition] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Check queue status on mount
  useEffect(() => {
    if (!JWT || !user) return;

    queueAction("getQueueStatus", { gameId }, (res: any) => {
      if (res?.inQueue) {
        setInQueue(true);
        setPosition(res.position ?? null);
      }
    });
  }, [JWT, user, gameId, queueAction]);

  // Listen for queue events from the shared socket
  useEffect(() => {
    if (!JWT) return;

    const unsubscribeJoin = onQueueJoined(
      gameId,
      (data: { position: number }) => {
        setInQueue(true);
        setPosition(data.position);
      },
    );

    const unsubscribeUpdate = onQueueUpdated(
      gameId,
      (data: { position: number }) => {
        setPosition(data.position);
      },
    );

    const unsubscribeAutoRent = onAutoRented(gameId, () => {
      setInQueue(false);
      setPosition(null);
      showSuccess(language.autoRented);
      onAutoRent?.();
    });

    return () => {
      unsubscribeJoin();
      unsubscribeUpdate();
      unsubscribeAutoRent();
    };
  }, [JWT, gameId, onQueueJoined, onQueueUpdated, onAutoRented, language.autoRented, onAutoRent, showSuccess]);

  const handleJoinQueue = () => {
    if (isProcessing) return;
    setIsProcessing(true);
    queueAction(
      "joinQueue",
      { gameId },
      (res: any) => {
        setIsProcessing(false);
        if (res?.status === 200) {
          setInQueue(true);
          setPosition(res.position ?? null);
          showSuccess(language.queueJoined);
          onQueueJoin?.();
        } else {
          showError(res?.message ?? language.queueError);
        }
      },
    );
  };

  const handleLeaveQueue = () => {
    if (isProcessing) return;
    setIsProcessing(true);
    queueAction(
      "leaveQueue",
      { gameId },
      (res: any) => {
        setIsProcessing(false);
        if (res?.status === 200) {
          setInQueue(false);
          setPosition(null);
          showSuccess(language.queueLeft);
          onQueueLeave?.();
        } else {
          showError(res?.message ?? language.queueError);
        }
      },
    );
  };

  // Don't show queue button if game is available
  if (quantity > 0) return null;

  return (
    <>
      {!inQueue ? (
        <button
          onClick={handleJoinQueue}
          disabled={isProcessing}
          className="px-3 py-1 bg-orange-100 text-orange-600 rounded hover:bg-orange-200 dark:bg-orange-900 dark:text-orange-300 dark:hover:bg-orange-800 disabled:opacity-50"
        >
          {isProcessing ? language.gameAdding : language.joinQueue}
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <span className="text-sm text-orange-600 dark:text-orange-400">
            {language.position}: {position}
          </span>
          <button
            onClick={handleLeaveQueue}
            disabled={isProcessing}
            className="px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 disabled:opacity-50"
          >
            {isProcessing ? language.gameAdding : language.leaveQueue}
          </button>
        </div>
      )}
    </>
  );
};
