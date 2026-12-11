"use client";

import { useEffect, useState } from "react";
import { Bot, Loader2, Send, Sparkles, User } from "lucide-react";
import type { AssistantMessage, TripPlan } from "@/types/trip";

interface TravelAssistantProps {
  tripPlan: TripPlan;
  queuedPrompt?: string | null;
  onClearQueuedPrompt?: () => void;
}

const SUGGESTED_QUESTIONS = [
  "What should I pack for this trip?",
  "Can you suggest cheaper restaurants?",
  "What can I visit on the second day instead?",
  "Can you make this itinerary more adventurous?",
  "How can I reduce my travel expenses?",
];

export function TravelAssistant({
  tripPlan,
  queuedPrompt,
  onClearQueuedPrompt,
}: TravelAssistantProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `Hi! I'm your Wayfinder AI Travel Assistant for your ${tripPlan.daysCount}-day trip to ${tripPlan.request.destination}. Ask me anything about packing, swapping activities, local food, or optimizing your budget.`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sendQuestion(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || isLoading) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          history: nextHistory
            .filter((m) => m.id !== "welcome")
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content })),
          tripContext: {
            destination: tripPlan.request.destination,
            startingLocation: tripPlan.request.startingLocation,
            departureDate: tripPlan.request.departureDate,
            returnDate: tripPlan.request.returnDate,
            daysCount: tripPlan.daysCount,
            travellers: tripPlan.request.travellers,
            totalBudget: tripPlan.request.totalBudget,
            currency: tripPlan.request.currency,
            travelStyle: tripPlan.request.travelStyle,
            interests: tripPlan.request.interests,
            budgetSummary: {
              totalEstimatedCost: tripPlan.budget.totalEstimatedCost,
              isOverBudget: tripPlan.budget.isOverBudget,
              remainingBudget: tripPlan.budget.remainingBudget,
            },
            itinerarySummary: tripPlan.itinerary.map((day) => ({
              dayNumber: day.dayNumber,
              date: day.date,
              theme: day.theme,
              areaFocus: day.areaFocus,
              stops: day.stops.map((s) => `${s.timeSlot}: ${s.placeName}`),
            })),
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Assistant request failed.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: data.answer,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to get a response right now."
      );
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (queuedPrompt) {
      sendQuestion(queuedPrompt);
      onClearQueuedPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendQuestion(input);
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-card">
      <div className="flex items-center justify-between border-b border-navy-900/10 bg-navy-900 px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Bot className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-bold">AI Travel Assistant</h3>
            <p className="text-[11px] text-slate-300">
              Context-aware for {tripPlan.request.destination} (
              {tripPlan.daysCount} days)
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-brand-100">
          <Sparkles className="h-3 w-3" />
          OpenAI
        </span>
      </div>

      {/* Quick suggestions */}
      <div className="border-b border-navy-900/10 bg-sand-50 px-5 py-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-navy-700/60">
          Try asking
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={isLoading}
              onClick={() => sendQuestion(q)}
              className="rounded-full border border-navy-900/15 bg-white px-3 py-1 text-xs font-medium text-navy-800 transition-colors hover:border-brand-600 hover:text-brand-700 disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Chat history */}
      <div className="max-h-[420px] min-h-[280px] space-y-4 overflow-y-auto p-5">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                isUser ? "flex-row-reverse" : ""
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  isUser
                    ? "bg-navy-900 text-white"
                    : "bg-brand-50 text-brand-700"
                }`}
              >
                {isUser ? (
                  <User className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </span>

              <div
                className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? "bg-navy-900 text-white"
                    : "border border-navy-900/10 bg-sand-50 text-navy-900"
                }`}
              >
                {msg.content}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs font-medium text-navy-700/75">
            <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
            <span>Thinking about your {tripPlan.request.destination} plan...</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Input form */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-navy-900/10 bg-white p-3.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about packing, alternatives, cheaper eats, or local tips..."
          className="flex-1 rounded-xl border border-navy-900/15 bg-sand-50 px-4 py-2.5 text-sm text-navy-900 focus:border-brand-600 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
