"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Bookmark,
  Camera,
  Mic,
  Plus,
  Send,
  Sparkles,
} from "lucide-react";
import { apiFetch, formatINR } from "@/lib/api";
import { useApp } from "@/components/Providers";
import { ListingCard } from "@/components/ListingCard";
import { LeafletMap } from "@/components/LeafletMap";

const SUGGESTED_PROMPTS = [
  "I have ₹1500, plan an evening in Jaipur for two people",
  "Jaipur mein ₹500 ke andar best cafe",
  "Best sunset points near Nahargarh",
  "Private pool villa for 10 people",
  "2 ghante mein kaha ghum sakta hu",
  "Lenovo laptop charger available near me",
];

function FindAIContent() {
  const sp = useSearchParams();
  const { coords, user, showToast } = useApp();
  const [input, setInput] = useState(sp.get("q") || "");
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [sending, setSending] = useState(false);

  const loadHistory = () => {
    if (!user) return;
    apiFetch<any[]>("/ai/conversations").then(setHistory).catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, [user]);

  const sendMessage = async (text?: string) => {
    const msg = (text ?? input).trim();
    if (!msg || sending) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    setSending(true);
    try {
      const res = await apiFetch<any>("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message: msg,
          conversation_id: conversationId,
          lat: coords.lat,
          lng: coords.lng,
        }),
      });
      setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.reply,
          provider_used: res.provider_used,
          recommendations: res.recommendations || [],
          budget_breakdown: res.budget_breakdown,
          follow_up_questions: res.follow_up_questions || [],
        },
      ]);
      loadHistory();
    } catch (e: any) {
      showToast(e.message);
    } finally {
      setSending(false);
    }
  };

  const handleVoice = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return showToast("Voice input not supported in this browser.");
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.onresult = (ev: any) => {
      const t = ev.results?.[0]?.[0]?.transcript || "";
      if (t) sendMessage(t);
    };
    rec.start();
  };

  const handleSaveConv = async () => {
    if (!user || !conversationId) return showToast("Start a chat while logged in to save it.");
    const res = await apiFetch<any>(`/ai/conversations/${conversationId}/save`, { method: "POST" });
    showToast(res.is_saved ? "Conversation saved!" : "Removed from saved.");
    loadHistory();
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[72vh]">
        {/* Sidebar */}
        <aside className="lg:col-span-1 bg-surface-subtle rounded-[24px] border border-surface-border p-4 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-brand text-white flex items-center justify-center shadow-red">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-ink leading-tight">Find AI</h1>
              <p className="text-[11px] text-ink-muted">Grounded Jaipur RAG Assistant</p>
            </div>
          </div>

          <button
            onClick={() => {
              setConversationId(null);
              setMessages([]);
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white border border-surface-border hover:border-brand text-sm font-bold transition"
          >
            <Plus className="w-4 h-4 text-brand" /> New Chat
          </button>

          <div>
            <div className="text-[11px] font-bold uppercase text-ink-muted mb-2">Recent Chats</div>
            {history.length === 0 ? (
              <p className="text-xs text-ink-muted">
                {user ? "Your chats will appear here." : "Sign in to persist your chat history."}
              </p>
            ) : (
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {history.map((h) => (
                  <button
                    key={h.id}
                    onClick={async () => {
                      const detail = await apiFetch<any>(`/ai/conversations/${h.id}`);
                      setConversationId(detail.id);
                      setMessages(detail.messages);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-white text-xs font-semibold text-ink truncate transition"
                  >
                    {h.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Main Chat */}
        <div className="lg:col-span-3 bg-white rounded-[24px] border border-surface-border shadow-soft flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-surface-border flex items-center justify-between">
            <div>
              <div className="font-extrabold text-ink text-sm">Find AI · Jaipur Local Intelligence</div>
              <div className="text-[11px] text-ink-muted">
                Answers grounded strictly in our database — supports English & Hinglish.
              </div>
            </div>
            {conversationId && user && (
              <button
                onClick={handleSaveConv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-surface-border text-xs font-bold hover:border-brand hover:text-brand"
              >
                <Bookmark className="w-3.5 h-3.5" /> Save Chat
              </button>
            )}
          </div>

          <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-6">
            {messages.length === 0 ? (
              <div className="py-10 text-center space-y-5">
                <div className="w-16 h-16 rounded-3xl bg-brand-soft text-brand mx-auto flex items-center justify-center">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-extrabold text-ink">Where do you want to go today?</h2>
                <p className="text-sm text-ink-muted max-w-md mx-auto">
                  Tell me your budget, mood, area, or time — I’ll build grounded recommendations with map pins and booking actions.
                </p>
                <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
                  {SUGGESTED_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => sendMessage(p)}
                      className="px-4 py-2 rounded-full bg-surface-subtle border border-surface-border hover:border-brand hover:text-brand text-xs font-semibold transition"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div key={idx} className={`space-y-4 ${m.role === "user" ? "flex justify-end" : ""}`}>
                  {m.role === "user" ? (
                    <div className="max-w-xl bg-brand text-white px-5 py-3 rounded-2xl rounded-tr-sm text-sm font-medium shadow-red">
                      {m.content}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="bg-surface-subtle border border-surface-border px-5 py-4 rounded-2xl rounded-tl-sm text-sm text-ink whitespace-pre-line leading-relaxed max-w-3xl">
                        {m.content}
                        {m.provider_used && (
                          <div className="mt-2 text-[10px] uppercase font-bold text-ink-muted">
                            Engine: {m.provider_used}
                          </div>
                        )}
                      </div>

                      {m.budget_breakdown && (
                        <div className="p-4 rounded-2xl bg-brand-soft border border-brand-border max-w-md space-y-1.5 text-xs">
                          <div className="font-extrabold text-brand uppercase">Budget Breakdown ({m.budget_breakdown.people_count} guests)</div>
                          {m.budget_breakdown.items?.map((bi: any, i: number) => (
                            <div key={i} className="flex justify-between">
                              <span>{bi.label}</span>
                              <span className="font-bold">{formatINR(bi.cost)}</span>
                            </div>
                          ))}
                          <div className="pt-2 border-t border-brand-border flex justify-between font-extrabold text-sm">
                            <span>Estimated Total</span>
                            <span className="text-brand">{formatINR(m.budget_breakdown.estimated_total)}</span>
                          </div>
                          {m.budget_breakdown.remaining_budget !== null && (
                            <div className="flex justify-between font-bold text-success">
                              <span>Remaining</span>
                              <span>{formatINR(m.budget_breakdown.remaining_budget)}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {m.recommendations?.length > 0 && (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {m.recommendations.slice(0, 3).map((rec: any) => (
                              <ListingCard key={rec.id} item={rec} />
                            ))}
                          </div>
                          <LeafletMap
                            heightClass="h-[220px]"
                            markers={m.recommendations.slice(0, 4).map((rec: any) => ({
                              id: rec.id,
                              title: rec.title,
                              lat: rec.latitude,
                              lng: rec.longitude,
                              subtitle: rec.price_label,
                              href: `/listings/${rec.slug}`,
                            }))}
                          />
                        </>
                      )}

                      {m.follow_up_questions?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {m.follow_up_questions.map((fq: string) => (
                            <button
                              key={fq}
                              onClick={() => sendMessage(fq)}
                              className="px-3 py-1.5 rounded-full border border-brand-border bg-brand-soft/60 text-brand text-xs font-semibold hover:bg-brand-soft"
                            >
                              {fq}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
            {sending && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-soft text-brand text-xs font-bold">
                <Sparkles className="w-4 h-4 animate-spin" /> Searching Jaipur database...
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-4 border-t border-surface-border flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleVoice}
              className="p-2.5 rounded-full bg-surface-subtle hover:bg-brand-soft text-ink-muted hover:text-brand"
              title="Voice input"
            >
              <Mic className="w-4 h-4" />
            </button>
            <Link
              href="/snap-and-find"
              className="p-2.5 rounded-full bg-surface-subtle hover:bg-brand-soft text-ink-muted hover:text-brand"
              title="Upload image"
            >
              <Camera className="w-4 h-4" />
            </Link>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Find AI anything about Jaipur..."
              className="flex-1 px-4 py-2.5 rounded-full border border-surface-border text-sm focus:outline-none focus:border-brand"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-brand hover:bg-brand-dark text-white text-sm font-bold shadow-red transition disabled:opacity-60"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function FindAIPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-ink-muted">Loading Find AI...</div>}>
      <FindAIContent />
    </Suspense>
  );
}
