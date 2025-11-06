"use client";
import { FC, useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  MessageCircle,
  Send,
  User,
  Loader2,
  AlertCircle,
  Calendar,
} from "lucide-react";
import { tokenManager } from "@/lib/api";
import { useSocket } from "@/hooks/useSocket";

interface Message {
  id: string;
  roomId: string;
  senderId: string;
  senderName: string;
  senderRole: "STUDENT" | "MENTOR";
  content: string;
  createdAt: string;
  isRead: boolean;
}

interface MentorInfo {
  id: string;
  name: string;
  avatar?: string;
  bio?: string;
}

interface StudentPersonalMentoringProps {
  packageId: string;
  moduleId: string;
  moduleTitle: string;
  mentorInfo?: MentorInfo;
}

export const StudentPersonalMentoring: FC<StudentPersonalMentoringProps> = ({
  packageId,
  moduleId,
  moduleTitle,
  mentorInfo,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actualMentorInfo, setActualMentorInfo] = useState<MentorInfo | null>(
    null
  );
  const [studentAvatar, setStudentAvatar] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentUser = tokenManager.getUser();
  const socket = useSocket();

  // Initialize room and fetch messages
  useEffect(() => {
    initializeRoom();
  }, [packageId, moduleId]);

  // Join room via socket when roomId is available
  useEffect(() => {
    if (socket?.socket && roomId) {
      socket.socket.emit("chat:join", { roomId });

      // Listen for new messages
      const handleNewMessage = (message: Message) => {
        if (message.roomId === roomId) {
          setMessages((prev) => {
            // Prevent duplicates
            if (prev.some((m) => m.id === message.id)) return prev;
            return [...prev, message];
          });
          scrollToBottom();
        }
      };

      socket.socket.on("chat:message:new", handleNewMessage);

      return () => {
        if (socket?.socket) {
          socket.socket.off("chat:message:new", handleNewMessage);
          socket.socket.emit("chat:leave", { roomId });
        }
      };
    }
  }, [socket?.socket, roomId]);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchStudentProfile = async (token: string) => {
    try {
      if (!currentUser?.id) {
        return;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/profile/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        const profile = data.data;
        setStudentAvatar(profile.profilePhoto || profile.avatar);
      }
    } catch (error) {
      console.error("Error fetching student profile:", error);
    }
  };

  const initializeRoom = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const token = tokenManager.getAccessToken();

      if (!token) {
        throw new Error("No access token found");
      }

      // Get the assigned mentor for this student (use "personal" as universal moduleId)
      const mentorResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/class-chat/assigned-mentor/${packageId}/personal`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!mentorResponse.ok) {
        if (mentorResponse.status === 404) {
          setError("Mentor belum ditugaskan untuk kelas ini");
        } else {
          throw new Error("Failed to get assigned mentor");
        }
        return;
      }

      const mentorData = await mentorResponse.json();
      const mentorInfo = mentorData.data.mentor;

      // Set mentor info from API response (it includes avatar!)
      if (mentorInfo) {
        setActualMentorInfo({
          id: mentorInfo.id,
          name: mentorInfo.name,
          avatar: mentorInfo.avatar,
          bio: mentorInfo.bio,
        });
      }

      // Fetch student (current user) profile data
      await fetchStudentProfile(token);

      // Now get or create the direct mentoring room (use "personal" as universal moduleId)
      const assignedMentorId = mentorData.data.mentorId;
      const roomResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/class-chat/direct/${packageId}/personal/${assignedMentorId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!roomResponse.ok) {
        throw new Error("Failed to initialize personal room");
      }

      const roomData = await roomResponse.json();
      const room = roomData.data;
      setRoomId(room.id);

      // Fetch existing messages
      await fetchMessages(room.id);
    } catch (error: any) {
      console.error("Error initializing room:", error);
      setError(error.message || "Gagal memuat ruang mentoring");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMessages = async (rId: string) => {
    try {
      const token = tokenManager.getAccessToken();

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/class-chat/messages/${rId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch messages");
      }

      const data = await response.json();
      setMessages(data.data || []);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !roomId || isSending) return;

    try {
      setIsSending(true);
      const token = tokenManager.getAccessToken();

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
            content: newMessage.trim(),
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to send message");
      }

      // Clear input - message will be added via WebSocket broadcast
      setNewMessage("");
      scrollToBottom();
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsSending(false);
    }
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
            <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
            <p className="text-sm text-gray-600">Memuat ruang mentoring...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border rounded-xl bg-white shadow-sm">
        <CardContent className="p-8">
          <div className="flex flex-col items-center justify-center gap-3 text-center">
            <AlertCircle className="w-12 h-12 text-amber-500" />
            <div>
              <h3 className="font-semibold text-gray-900 mb-1">
                Mentoring Belum Tersedia
              </h3>
              <p className="text-sm text-gray-600">{error}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={initializeRoom}
              className="mt-2"
            >
              Coba Lagi
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mentor Info Card */}
      {actualMentorInfo && (
        <Card className="border rounded-xl bg-gradient-to-r from-purple-50 to-indigo-50 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={actualMentorInfo.avatar || undefined} />
                  <AvatarFallback className="bg-gradient-to-br from-purple-500 to-indigo-600 text-white font-semibold">
                    {getInitials(actualMentorInfo.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h4 className="font-semibold text-sm text-gray-900">
                    {actualMentorInfo.name}
                  </h4>
                  <p className="text-xs text-gray-600">Mentor Pribadi Anda</p>
                </div>
              </div>
              <Badge className="bg-green-100 text-green-700">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-1.5"></div>
                Online
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Chat Card */}
      <Card className="border rounded-xl bg-white shadow-sm flex flex-col h-[600px]">
        {/* Header */}
        <div className="px-5 py-4 border-b bg-gradient-to-r from-purple-50 to-indigo-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-gray-900">
                  Mentoring Personal
                </h3>
                <p className="text-xs text-gray-600">{moduleTitle}</p>
              </div>
            </div>
            <Badge variant="outline" className="text-xs">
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
                Belum ada percakapan dengan mentor
              </p>
              <p className="text-xs text-gray-400">
                Mulai tanyakan pertanyaan atau minta bimbingan!
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isOwnMessage = msg.senderId === currentUser?.id;
              const isMentor = msg.senderRole === "MENTOR";

              // Get avatar based on role
              const avatarSrc = isMentor
                ? actualMentorInfo?.avatar
                : studentAvatar;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    isOwnMessage ? "flex-row-reverse" : ""
                  }`}
                >
                  <Avatar className="w-9 h-9 flex-shrink-0">
                    <AvatarImage src={avatarSrc || undefined} />
                    <AvatarFallback
                      className={`text-xs font-medium ${
                        isMentor
                          ? "bg-gradient-to-br from-purple-500 to-indigo-600 text-white"
                          : "bg-gradient-to-br from-blue-500 to-cyan-600 text-white"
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
                          <Badge className="bg-purple-100 text-purple-700 text-[10px] px-1.5 py-0">
                            Mentor
                          </Badge>
                        </>
                      )}
                      <span className="text-[10px] text-gray-400">
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>

                    <div
                      className={`inline-block text-sm leading-relaxed rounded-lg p-3 ${
                        isOwnMessage
                          ? "bg-blue-600 text-white rounded-br-none"
                          : "bg-purple-50 text-gray-800 border border-purple-200 rounded-bl-none"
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
              placeholder="Tanyakan sesuatu ke mentor..."
              rows={2}
              className="flex-1 text-sm resize-none rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent px-3 py-2"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || isSending}
              className="bg-purple-600 hover:bg-purple-700 text-white h-auto px-4"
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
    </div>
  );
};
