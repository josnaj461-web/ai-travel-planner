"use client";

import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Info,
  PiggyBank,
  TrendingUp,
} from "lucide-react";
import { formatCurrency } from "@/lib/budget";
import type { BudgetSummary } from "@/types/trip";

interface BudgetPlannerProps {
  budget: BudgetSummary;
  daysCount: number;
  travellers: number;
  onAskAssistantToOptimize: (prompt: string) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  Accommodation: "bg-navy-900",
  Food: "bg-brand-600",
  Transportation: "bg-sky-600",
  "Sightseeing & Activities": "bg-amber-500",
  "Shopping & Miscellaneous": "bg-indigo-500",
};

export function BudgetPlanner({
  budget,
  daysCount,
  travellers,
  onAskAssistantToOptimize,
}: BudgetPlannerProps) {
  const barWidth = Math.min(100, Math.max(0, budget.utilizationPercent));

  const barColor = budget.isOverBudget
    ? "bg-red-500"
    : budget.utilizationPercent >= 85
      ? "bg-amber-500"
      : "bg-brand-600";

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-navy-900/10 bg-white p-4 text-xs text-navy-700/85 sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <p>
          All figures below are <strong>AI planning estimates</strong> for{" "}
          {travellers} traveller(s) across {daysCount} day(s) in{" "}
          <strong>{budget.currency}</strong>. Actual hotel, flight, and venue
          prices vary by season and booking date.
        </p>
      </div>

      {/* Over-budget warning */}
      {budget.isOverBudget && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <h3 className="text-base font-bold">
                  Estimated trip cost exceeds your budget by{" "}
                  {formatCurrency(
                    Math.abs(budget.remainingBudget),
                    budget.currency
                  )}
                </h3>
                <p className="mt-1 text-sm text-red-800">
                  Consider switching accommodation tiers, using public transit,
                  or asking the AI assistant for lower-cost dining and free
                  attractions.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskAssistantToOptimize(
                  `My estimated trip cost (${formatCurrency(
                    budget.totalEstimatedCost,
                    budget.currency
                  )}) exceeds my budget (${formatCurrency(
                    budget.userBudget,
                    budget.currency
                  )}). Give me specific changes to bring it under budget.`
                )
              }
              className="no-print inline-flex shrink-0 items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
            >
              <Bot className="h-4 w-4" />
              <span>Ask AI to Reduce Cost</span>
            </button>
          </div>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-navy-900/10 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-700/60">
            Your Total Budget
          </p>
          <p className="mt-2 text-2xl font-extrabold text-navy-900">
            {formatCurrency(budget.userBudget, budget.currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-navy-900/10 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-700/60">
            Estimated Total Cost
          </p>
          <p
            className={`mt-2 text-2xl font-extrabold ${
              budget.isOverBudget ? "text-red-600" : "text-navy-900"
            }`}
          >
            {formatCurrency(budget.totalEstimatedCost, budget.currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-navy-900/10 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-700/60">
            Estimated Daily Cost
          </p>
          <p className="mt-2 text-2xl font-extrabold text-navy-900">
            {formatCurrency(budget.dailyEstimatedCost, budget.currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-navy-900/10 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-700/60">
            {budget.remainingBudget >= 0 ? "Remaining Buffer" : "Over Budget By"}
          </p>
          <p
            className={`mt-2 text-2xl font-extrabold ${
              budget.remainingBudget >= 0 ? "text-emerald-600" : "text-red-600"
            }`}
          >
            {formatCurrency(Math.abs(budget.remainingBudget), budget.currency)}
          </p>
        </div>
      </div>

      {/* Budget utilization visual */}
      <div className="rounded-2xl border border-navy-900/10 bg-white p-6 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-brand-600" />
            <h3 className="text-base font-bold text-navy-900">
              Budget Utilization
            </h3>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              budget.isOverBudget
                ? "bg-red-100 text-red-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {budget.utilizationPercent}% used
          </span>
        </div>

        <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-sand-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${barWidth}%` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-navy-700/75">
          <span>0%</span>
          <span>
            {budget.isOverBudget ? (
              <span className="font-semibold text-red-600">
                Exceeds target budget
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Within target budget
              </span>
            )}
          </span>
          <span>100%</span>
        </div>
      </div>

      {/* Category breakdown */}
      <div className="rounded-2xl border border-navy-900/10 bg-white p-6 shadow-card">
        <h3 className="text-base font-bold text-navy-900">
          Category-wise Breakdown (Estimated)
        </h3>
        <div className="mt-5 space-y-5">
          {budget.categories.map((cat) => (
            <div key={cat.category}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-navy-900">
                  {cat.category}
                </span>
                <span className="font-bold text-navy-900">
                  {formatCurrency(cat.estimatedAmount, budget.currency)}{" "}
                  <span className="text-xs font-normal text-navy-700/70">
                    ({cat.percentage}%)
                  </span>
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-sand-100">
                <div
                  className={`h-full rounded-full ${
                    CATEGORY_COLORS[cat.category] || "bg-navy-900"
                  }`}
                  style={{ width: `${Math.min(100, cat.percentage)}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-navy-700/75">{cat.notes}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Practical money-saving suggestions */}
      {budget.savingSuggestions.length > 0 && (
        <div className="rounded-2xl border border-navy-900/10 bg-sand-50 p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
            <PiggyBank className="h-5 w-5 text-brand-600" />
            <span>Practical Ways to Save on This Trip</span>
          </h3>
          <ul className="mt-3 space-y-2 text-sm text-navy-800">
            {budget.savingSuggestions.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
