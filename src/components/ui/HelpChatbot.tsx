import { MessageCircle, Send, X } from 'lucide-react';
import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

function getHelpReply(query: string): string {
  const q = query.toLowerCase();
  if (q.includes('track') || q.includes('id') || q.includes('status') || q.includes('ಟ್ರ್ಯಾಕ್')) {
    return 'To track a complaint, sign in and open "Track Complaint", then enter your GS-YYYY-NNNNN Reference ID. For privacy, only the complaint owner, assigned official, or Panchayat admin can view details.';
  }
  if (q.includes('submit') || q.includes('register') || q.includes('photo') || q.includes('ದೂರು')) {
    return 'Click "Submit Complaint" from the navigation bar, choose a category (Roads, Water Supply, Sanitation, Drainage, Streetlights, Other), enter your village and description, optionally pin the location on the map, and attach up to 4 JPG/PNG/WEBP photos (max 5 MB each).';
  }
  if (q.includes('feedback') || q.includes('rate') || q.includes('star')) {
    return 'Once your complaint reaches the "Resolved" status, open the complaint details page to submit a 1-to-5-star rating and comment, or report an unsatisfactory resolution.';
  }
  if (q.includes('kannada') || q.includes('language') || q.includes('ಕನ್ನಡ')) {
    return 'You can switch between English and Kannada anytime using the language toggle button in the top navigation bar.';
  }
  return 'I can help explain how to register, submit a complaint with photos, track a GS-YYYY-NNNNN Reference ID, or submit feedback. I cannot view private complaint data or change complaint statuses.';
}

export function HelpChatbot() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 'welcome', sender: 'bot', text: t.chatbot.greeting },
  ]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = { id: `${Date.now()}-u`, sender: 'user', text: trimmed };
    const botMsg: ChatMessage = {
      id: `${Date.now()}-b`,
      sender: 'bot',
      text: getHelpReply(trimmed),
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {open ? (
        <div
          className="flex h-96 w-80 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96"
          role="dialog"
          aria-label={t.chatbot.title}
        >
          <div className="flex items-center justify-between bg-[#14532D] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              <span className="text-sm font-semibold">{t.chatbot.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help chatbot"
              className="rounded-lg p-1 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3 text-sm">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 ${
                    m.sender === 'user'
                      ? 'bg-[#16A34A] text-white'
                      : 'border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={handleSend} className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chatbot.placeholder}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-[#16A34A] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="rounded-lg bg-[#14532D] p-2 text-white hover:bg-[#166534]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open GramSeva Help Assistant"
          className="flex items-center gap-2 rounded-full bg-[#14532D] px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-[#166534]"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline">Help</span>
        </button>
      )}
    </div>
  );
}
