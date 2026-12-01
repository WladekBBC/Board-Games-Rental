"use client";

import { useMessage } from "@/contexts/MessageContext";

export function MessageContainer() {
  const { messages, removeMessage } = useMessage();

  if (messages.length === 0) return null;

  return (
    <div className="container mx-auto px-4 py-2 space-y-2">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`px-4 py-3 rounded-lg animate-slide-in ${
            msg.type === "success"
              ? "bg-green-100 dark:bg-green-900 border border-green-400 dark:border-green-700 text-green-700 dark:text-green-100"
              : "bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-100"
          }`}
          role="alert"
        >
          <div className="flex items-center justify-between">
            <span className="block sm:inline">{msg.text}</span>
            <button
              onClick={() => removeMessage(msg.id)}
              className="ml-4 text-current opacity-50 hover:opacity-100"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
