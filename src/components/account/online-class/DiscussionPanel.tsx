"use client";
import { FC, useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface DiscussionMessage {
  id: string;
  author: string;
  role?: string;
  content: string;
  ts: string;
  avatar?: string;
}

interface DiscussionPanelProps {
  initialMessages?: DiscussionMessage[];
  title?: string;
}

export const DiscussionPanel: FC<DiscussionPanelProps> = ({
  initialMessages = [],
  title = "Group Discussion",
}) => {
  // Default dummy messages if no initial messages provided
  const defaultMessages: DiscussionMessage[] = [
    {
      id: "1",
      author: "Sarah Mentor",
      role: "Mentor",
      content:
        "Selamat datang di sesi diskusi! Silakan ceritakan tantangan terbesar kalian saat berbicara di depan umum. Mari kita diskusikan dan cari solusinya bersama-sama.",
      ts: "09:10",
      avatar: "SM",
    },
    {
      id: "2",
      author: "Ahmad Rizki",
      role: "Peserta",
      content:
        "Halo semua! Tantangan terbesar saya adalah grogi berlebihan, terutama saat mulai berbicara. Jantung berdebar dan suara jadi gemetar. Ada tips khusus untuk mengatasinya?",
      ts: "09:15",
      avatar: "AR",
    },
    {
      id: "3",
      author: "Diana Putri",
      role: "Peserta",
      content:
        "Saya juga punya masalah serupa dengan Ahmad. Tapi yang paling challenging buat saya adalah ketika ada pertanyaan spontan dari audience. Suka blank dan gak tau harus jawab apa.",
      ts: "09:18",
      avatar: "DP",
    },
    {
      id: "4",
      author: "Sarah Mentor",
      role: "Mentor",
      content:
        "Great points! @Ahmad untuk mengatasi grogi, coba teknik pernapasan 4-7-8: tarik napas 4 detik, tahan 7 detik, buang 8 detik. Lakukan 3x sebelum mulai. @Diana untuk Q&A spontan, gunakan struktur PAR: Point-Alasan-Restate.",
      ts: "09:22",
      avatar: "SM",
    },
    {
      id: "5",
      author: "Budi Santoso",
      role: "Peserta",
      content:
        "Teknik PAR-nya menarik! Bisa dijelaskan lebih detail? Dan untuk yang masih pemula seperti saya, bagaimana cara membangun confidence dari awal?",
      ts: "09:25",
      avatar: "BS",
    },
    {
      id: "6",
      author: "Maya Sari",
      role: "Peserta",
      content:
        "Saya sudah coba teknik pernapasan tadi dan lumayan membantu! Ada latihan lain yang bisa dipraktikkan di rumah? Especially untuk improve articulation dan intonasi.",
      ts: "09:28",
      avatar: "MS",
    },
  ];

  const [messages, setMessages] = useState<DiscussionMessage[]>(
    initialMessages.length > 0 ? initialMessages : defaultMessages
  );
  const [draft, setDraft] = useState("");

  const addMessage = () => {
    if (!draft.trim()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        author: "Anda",
        role: "Peserta",
        content: draft.trim(),
        ts: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        avatar: "AN",
      },
    ]);
    setDraft("");
  };

  return (
    <div className="border rounded-xl bg-white shadow-sm flex flex-col h-[500px]">
      <div className="px-4 py-3 border-b flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50">
        <h3 className="font-semibold text-sm text-gray-800">{title}</h3>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
          <span className="text-xs text-gray-600">{messages.length} pesan</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-sm">
        {messages.length === 0 && (
          <div className="text-xs text-gray-500 text-center py-8">
            Belum ada diskusi. Mulai percakapan!
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className="group flex gap-3">
            <Avatar className="w-8 h-8 flex-shrink-0">
              <AvatarImage src={`/avatars/${m.avatar?.toLowerCase()}.jpg`} />
              <AvatarFallback className="text-xs font-medium bg-gradient-to-br from-blue-500 to-purple-600 text-white">
                {m.avatar ||
                  m.author
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col items-start max-w-[75%]">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-gray-900 text-xs">
                  {m.author}
                </span>
                {m.role && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded ${
                      m.role === "Mentor"
                        ? "bg-green-100 text-green-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {m.role}
                  </span>
                )}
                <span className="text-[10px] text-gray-400">{m.ts}</span>
              </div>
              <div className="inline-block text-gray-700 text-xs leading-relaxed whitespace-pre-wrap bg-gray-50 rounded-lg rounded-bl-none p-2">
                {m.content}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="p-3 border-t bg-gray-50 space-y-2">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          placeholder="Tulis pesan Anda..."
          className="w-full text-xs resize-none rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent px-3 py-2 bg-white"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              addMessage();
            }
          }}
        />
        <div className="flex justify-between items-center">
          <span className="text-xs text-gray-500">
            Tekan Enter untuk kirim, Shift+Enter untuk baris baru
          </span>
          <Button
            size="sm"
            onClick={addMessage}
            disabled={!draft.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
          >
            Kirim
          </Button>
        </div>
      </div>
    </div>
  );
};
