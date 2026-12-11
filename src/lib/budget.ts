import type {
  BudgetCategoryBreakdown,
  BudgetSummary,
  CurrencyCode,
} from "@/types/trip";

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;

  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toLocaleString()}`;
  }
}

export interface RawBudgetInputs {
  currency: CurrencyCode;
  userBudget: number;
  daysCount: number;
  accommodationTotal: number;
  accommodationNotes: string;
  foodTotal: number;
  foodNotes: string;
  transportationTotal: number;
  transportationNotes: string;
  sightseeingTotal: number;
  sightseeingNotes: string;
  shoppingMiscTotal: number;
  shoppingMiscNotes: string;
  savingSuggestions: string[];
}

/**
 * Computes deterministic budget totals, category percentages, utilization,
 * and over-budget status from AI cost estimates.
 */
export function buildBudgetSummary(input: RawBudgetInputs): BudgetSummary {
  const safeDays = Math.max(1, input.daysCount);
  const safeUserBudget = Math.max(1, input.userBudget);

  const rawCategories: Omit<BudgetCategoryBreakdown, "percentage">[] = [
    {
      category: "Accommodation",
      estimatedAmount: Math.max(0, Math.round(input.accommodationTotal)),
      notes: input.accommodationNotes,
    },
    {
      category: "Food",
      estimatedAmount: Math.max(0, Math.round(input.foodTotal)),
      notes: input.foodNotes,
    },
    {
      category: "Transportation",
      estimatedAmount: Math.max(0, Math.round(input.transportationTotal)),
      notes: input.transportationNotes,
    },
    {
      category: "Sightseeing & Activities",
      estimatedAmount: Math.max(0, Math.round(input.sightseeingTotal)),
      notes: input.sightseeingNotes,
    },
    {
      category: "Shopping & Miscellaneous",
      estimatedAmount: Math.max(0, Math.round(input.shoppingMiscTotal)),
      notes: input.shoppingMiscNotes,
    },
  ];

  const totalEstimatedCost = rawCategories.reduce(
    (sum, item) => sum + item.estimatedAmount,
    0
  );

  const categories: BudgetCategoryBreakdown[] = rawCategories.map((item) => ({
    ...item,
    percentage:
      totalEstimatedCost > 0
        ? Math.round((item.estimatedAmount / totalEstimatedCost) * 100)
        : 0,
  }));

  const dailyEstimatedCost = Math.round(totalEstimatedCost / safeDays);
  const remainingBudget = Math.round(safeUserBudget - totalEstimatedCost);
  const utilizationPercent = Math.round(
    (totalEstimatedCost / safeUserBudget) * 100
  );
  const isOverBudget = totalEstimatedCost > safeUserBudget;

  return {
    currency: input.currency,
    userBudget: Math.round(safeUserBudget),
    totalEstimatedCost,
    dailyEstimatedCost,
    remainingBudget,
    utilizationPercent,
    isOverBudget,
    categories,
    savingSuggestions: input.savingSuggestions,
  };
}
