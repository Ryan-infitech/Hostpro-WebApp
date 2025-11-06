"use client";
import { FC, useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MessageCircle,
  Send,
  Users,
  Loader2,
  Wifi,
  WifiOff,
  ChevronDown,
} from "lucide-react";
import { tokenManager } from "@/lib/api";
import { useSocket } from "@/hooks/useSocket";

interface Message {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  senderRole?: "USER" | "MENTOR" | "ADMIN" | "SUPER_ADMIN";
  content: string;
  messageType?: string;
  createdAt: string;
  isRead: boolean;
  // Optimistic UI fields
  pending?: boolean;
  failed?: boolean;
}

interface TypingUser {
  userId: string;
  userName: string;
}

interface StudentGroupDiscussionProps {
  packageId: string;
  moduleId: string;
  moduleTitle: string;
}

export const StudentGroupDiscussion: FC<StudentGroupDiscussionProps> = ({
  packageId,
  moduleId,
  moduleTitle,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastReadMessageId, setLastReadMessageId] = useState<string | null>(
    null
  );
  const [oldestMessageDate, setOldestMessageDate] = useState<Date | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const lastReadMarkerRef = useRef<HTMLDivElement>(null);
  const MESSAGES_PER_PAGE = 20;
  const DRAFT_KEY = `draft_${packageId}_general`;

  const currentUser = tokenManager.getUser();
  const socket = useSocket();

  // Load draft message from localStorage
  useEffect(() => {
    const savedDraft = localStorage.getItem(DRAFT_KEY);
    if (savedDraft) {
      setNewMessage(savedDraft);
    }
  }, [DRAFT_KEY]);

  // Save draft message to localStorage
  useEffect(() => {
    if (newMessage.trim()) {
      localStorage.setItem(DRAFT_KEY, newMessage);
    } else {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [newMessage, DRAFT_KEY]);

  // Load last read message ID
  useEffect(() => {
    if (roomId) {
      const savedLastRead = localStorage.getItem(`lastRead_${roomId}`);
      if (savedLastRead) {
        setLastReadMessageId(savedLastRead);
      }
    }
  }, [roomId]);

  // Calculate unread count
  useEffect(() => {
    if (!lastReadMessageId || messages.length === 0) {
      setUnreadCount(0);
      return;
    }

    const lastReadIndex = messages.findIndex((m) => m.id === lastReadMessageId);
    if (lastReadIndex === -1) {
      setUnreadCount(messages.length);
    } else {
      const unreadMessages = messages
        .slice(lastReadIndex + 1)
        .filter((m) => m.senderId !== currentUser?.id);
      setUnreadCount(unreadMessages.length);
    }
  }, [messages, lastReadMessageId, currentUser?.id]);

  // Initialize room and fetch messages
  useEffect(() => {
    initializeRoom();
  }, [packageId, moduleId]);

  // Join room via socket when roomId is available
  useEffect(() => {
    if (socket?.socket && roomId) {
      console.log("🔵 Joining WebSocket room:", roomId);
      // Backend expects 'chat:join' event
      socket.socket.emit("chat:join", { roomId });

      // Listen for join confirmation
      const handleJoined = (data: any) => {
        console.log("✅ Successfully joined chat room:", data);
      };

      // Listen for new messages from WebSocket
      const handleNewMessage = (message: Message) => {
        console.log("📨 New message received via socket:", message);
        if (message.roomId === roomId) {
          setMessages((prev) => {
            // Prevent duplicates
            if (prev.some((m) => m.id === message.id)) {
              return prev;
            }

            // Replace optimistic message if exists
            const optimisticIndex = prev.findIndex(
              (m) =>
                m.pending &&
                m.content === message.content &&
                m.senderId === message.senderId
            );

            if (optimisticIndex !== -1) {
              const newMessages = [...prev];
              newMessages[optimisticIndex] = message;
              return newMessages;
            }

            return [...prev, message];
          });
          scrollToBottom();
        }
      };

      // Listen for typing indicators
      const handleTyping = (data: any) => {
        if (data.roomId === roomId && data.userId !== currentUser?.id) {
          setTypingUsers((prev) => {
            const exists = prev.some((u) => u.userId === data.userId);
            if (data.isTyping && !exists) {
              return [
                ...prev,
                { userId: data.userId, userName: data.userEmail || "Someone" },
              ];
            } else if (!data.isTyping) {
              return prev.filter((u) => u.userId !== data.userId);
            }
            return prev;
          });
        }
      };

      socket.socket.on("chat:joined", handleJoined);
      socket.socket.on("chat:message:new", handleNewMessage);
      socket.socket.on("chat:typing", handleTyping);

      return () => {
        if (socket?.socket) {
          console.log("🔴 Leaving WebSocket room:", roomId);
          socket.socket.off("chat:joined", handleJoined);
          socket.socket.off("chat:message:new", handleNewMessage);
          socket.socket.off("chat:typing", handleTyping);
          socket.socket.emit("chat:leave", { roomId });
        }
      };
    }
  }, [socket?.socket, roomId, currentUser?.id]);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Mark messages as read when scrolled to bottom
  useEffect(() => {
    if (messages.length > 0 && roomId) {
      const lastMessage = messages[messages.length - 1];
      if (lastMessage.senderId !== currentUser?.id) {
        const timer = setTimeout(() => {
          setLastReadMessageId(lastMessage.id);
          localStorage.setItem(`lastRead_${roomId}`, lastMessage.id);
        }, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [messages, roomId, currentUser?.id]);

  // Cleanup typing timeout
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const scrollToLastRead = () => {
    lastReadMarkerRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  const initializeRoom = async () => {
    try {
      setIsLoading(true);
      const token = tokenManager.getAccessToken();

      console.log("🔵 [StudentGroupDiscussion] Initializing room...", {
        packageId,
        note: "Using package-level group discussion (not module-specific)",
      });

      // Get or create group room - using "general" as moduleId for package-level discussion
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/class-chat/group/${packageId}/general`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          "❌ Failed to initialize room:",
          response.status,
          errorText
        );
        throw new Error("Failed to initialize group room");
      }

      const data = await response.json();
      const room = data.data;
      console.log("✅ Room initialized:", room);
      setRoomId(room.id);

      // Fetch existing messages
      await fetchMessages(room.id);
    } catch (error) {
      console.error("❌ Error initializing room:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (rId: string, before?: Date) => {
    try {
      const token = tokenManager.getAccessToken();
      const isLoadingOlder = !!before;

      if (isLoadingOlder) {
        setIsLoadingMore(true);
      }

      console.log("🔵 Fetching messages for room:", rId, {
        before,
        limit: MESSAGES_PER_PAGE,
      });

      const url = new URL(
        `${process.env.NEXT_PUBLIC_API_URL}/api/class-chat/messages/${rId}`
      );
      url.searchParams.append("limit", MESSAGES_PER_PAGE.toString());
      if (before) {
        url.searchParams.append("before", before.toISOString());
      }

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(
          "❌ Failed to fetch messages:",
          response.status,
          errorText
        );
        throw new Error("Failed to fetch messages");
      }

      const data = await response.json();
      const fetchedMessages = data.data || [];
      console.log("✅ Messages fetched:", fetchedMessages.length, "messages");

      if (isLoadingOlder) {
        setMessages((prev) => [...fetchedMessages, ...prev]);
        setHasMoreMessages(fetchedMessages.length === MESSAGES_PER_PAGE);
      } else {
        setMessages(fetchedMessages);
        setHasMoreMessages(fetchedMessages.length === MESSAGES_PER_PAGE);
      }

      if (fetchedMessages.length > 0) {
        setOldestMessageDate(new Date(fetchedMessages[0].createdAt));
      }
    } catch (error) {
      console.error("❌ Error fetching messages:", error);
    } finally {
      if (before) {
        setIsLoadingMore(false);
      }
    }
  };

  const loadMoreMessages = async () => {
    if (!roomId || isLoadingMore || !hasMoreMessages || !oldestMessageDate)
      return;
    await fetchMessages(roomId, oldestMessageDate);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !roomId || isSending) return;

    const messageContent = newMessage.trim();
    const tempId = `temp-${Date.now()}-${Math.random()}`;

    // Optimistic UI: Add message immediately
    const optimisticMessage: Message = {
      id: tempId,
      roomId,
      senderId: currentUser?.id || "unknown",
      senderName: currentUser?.name || "You",
      senderAvatar: currentUser?.avatar || undefined,
      senderRole: currentUser?.role,
      content: messageContent,
      messageType: "TEXT",
      createdAt: new Date().toISOString(),
      isRead: false,
      pending: true,
    };

    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessage("");
    localStorage.removeItem(DRAFT_KEY); // Clear draft
    scrollToBottom();

    // Stop typing indicator
    if (socket?.socket && roomId) {
      socket.socket.emit("chat:typing:stop", { roomId });
    }

    try {
      setIsSending(true);
      const token = tokenManager.getAccessToken();

      console.log("🔵 Sending message to room:", roomId, {
        content: messageContent,
      });

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/class-chat/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            roomId,
            content: messageContent,
          }),
        }
      );

      if (!response.ok) {
        // Mark message as failed
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? { ...m, pending: false, failed: true } : m
          )
        );

        const errorText = await response.text();
        console.error("❌ Failed to send message:", response.status, errorText);
        throw new Error("Failed to send message");
      }

      const data = await response.json();
      console.log("✅ Message sent:", data.data);

      // Real message will come via WebSocket and replace optimistic message
    } catch (error) {
      console.error("❌ Error sending message:", error);
      // Keep failed message in UI for retry
    } finally {
      setIsSending(false);
    }
  };

  const handleTyping = () => {
    if (!socket?.socket || !roomId) return;

    // Emit typing start
    socket.socket.emit("chat:typing:start", { roomId });

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      socket.socket?.emit("chat:typing:stop", { roomId });
    }, 3000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  if (isLoading) {
    return (
      <Card className="border rounded-xl bg-white shadow-sm">
        <CardContent className="p-8">
          <div className="flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p className="text-sm text-gray-600">Memuat ruang diskusi...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border rounded-xl bg-white shadow-sm flex flex-col h-[600px]">
      {/* Header */}
      <div className="px-5 py-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-gray-900">
                Diskusi Kelompok
              </h3>
              <p className="text-xs text-gray-600">{moduleTitle}</p>
            </div>
          </div>
          <Badge variant="outline" className="text-xs">
            <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
            {messages.length} pesan
          </Badge>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <MessageCircle className="w-12 h-12 text-gray-300 mb-3" />
            <p className="text-sm text-gray-500 mb-2">
              Belum ada pesan dalam diskusi ini
            </p>
            <p className="text-xs text-gray-400">
              Jadilah yang pertama memulai diskusi!
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwnMessage = msg.senderId === currentUser?.id;
            const isMentor = msg.senderRole === "MENTOR";

            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${
                  isOwnMessage ? "flex-row-reverse" : ""
                }`}
              >
                <Avatar className="w-9 h-9 flex-shrink-0">
                  {msg.senderAvatar && (
                    <AvatarImage src={msg.senderAvatar} alt={msg.senderName} />
                  )}
                  <AvatarFallback
                    className={`text-xs font-medium ${
                      isMentor
                        ? "bg-gradient-to-br from-green-500 to-emerald-600 text-white"
                        : "bg-gradient-to-br from-blue-500 to-indigo-600 text-white"
                    }`}
                  >
                    {getInitials(msg.senderName)}
                  </AvatarFallback>
                </Avatar>

                <div
                  className={`flex flex-col ${
                    isOwnMessage ? "items-end" : "items-start"
                  } max-w-[70%]`}
                >
                  <div
                    className={`flex items-center gap-2 mb-1 ${
                      isOwnMessage ? "flex-row-reverse" : ""
                    }`}
                  >
                    {!isOwnMessage && (
                      <>
                        <span className="font-medium text-gray-900 text-xs">
                          {msg.senderName}
                        </span>
                        {isMentor && (
                          <Badge className="bg-green-100 text-green-700 text-[10px] px-1.5 py-0">
                            Mentor
                          </Badge>
                        )}
                      </>
                    )}
                    <span className="text-[10px] text-gray-400">
                      {formatTime(msg.createdAt)}
                    </span>
                    {msg.pending && (
                      <span className="text-[10px] text-gray-400 italic">
                        Sending...
                      </span>
                    )}
                    {msg.failed && (
                      <span className="text-[10px] text-red-500 italic">
                        Failed
                      </span>
                    )}
                  </div>

                  <div
                    className={`inline-block text-sm leading-relaxed rounded-lg p-3 ${
                      msg.pending
                        ? "opacity-60"
                        : msg.failed
                        ? "border-2 border-red-300"
                        : ""
                    } ${
                      isOwnMessage
                        ? "bg-blue-600 text-white rounded-br-none"
                        : isMentor
                        ? "bg-green-50 text-gray-800 border border-green-200 rounded-bl-none"
                        : "bg-white text-gray-800 border border-gray-200 rounded-bl-none"
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t bg-white">
        <div className="flex gap-3">
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Tulis pesan Anda..."
            rows={2}
            className="flex-1 text-sm resize-none rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent px-3 py-2"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!newMessage.trim() || isSending}
            className="bg-blue-600 hover:bg-blue-700 text-white h-auto px-4"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Tekan Enter untuk kirim • Shift+Enter untuk baris baru
        </p>
      </div>
    </Card>
  );
};
