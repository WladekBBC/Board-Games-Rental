"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";

type MessageType = "success" | "error";

interface Message {
  id: number;
  text: string;
  type: MessageType;
}

interface MessageContextType {
  showMessage: (text: string, type: MessageType) => void;
  showSuccess: (text: string) => void;
  showError: (text: string) => void;
  messages: Message[];
  removeMessage: (id: number) => void;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

export function MessageProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([]);

  const showMessage = useCallback((text: string, type: MessageType) => {
    const id = Date.now();
    setMessages((prev) => [...prev, { id, text, type }]);

    setTimeout(() => {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }, 4000);
  }, []);

  const showSuccess = useCallback(
    (text: string) => showMessage(text, "success"),
    [showMessage],
  );

  const showError = useCallback(
    (text: string) => showMessage(text, "error"),
    [showMessage],
  );

  const removeMessage = useCallback((id: number) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  return (
    <MessageContext.Provider value={{ showMessage, showSuccess, showError, messages, removeMessage }}>
      {children}
    </MessageContext.Provider>
  );
}

export function useMessage() {
  const context = useContext(MessageContext);
  if (context === undefined) {
    throw new Error("useMessage must be used within a MessageProvider");
  }
  return context;
}
