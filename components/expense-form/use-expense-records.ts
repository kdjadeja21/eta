"use client";

import { useEffect, useState } from "react";
import { type Expense, expenseService } from "@/lib/expense-service";

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { at: number; data: Expense[] }>();

export function invalidateExpenseRecords(userId: string) {
  cache.delete(userId);
}

export function useExpenseRecords(userId: string, open: boolean) {
  const [records, setRecords] = useState<Expense[]>(
    () => cache.get(userId)?.data ?? []
  );

  useEffect(() => {
    if (!open) return;

    const hit = cache.get(userId);
    if (hit) {
      setRecords(hit.data);
      if (Date.now() - hit.at < CACHE_TTL_MS) return;
    }

    let cancelled = false;
    expenseService
      .getExpenses(userId)
      .then((data) => {
        cache.set(userId, { at: Date.now(), data });
        if (!cancelled) setRecords(data);
      })
      .catch((error) => console.error("Error fetching records:", error));

    return () => {
      cancelled = true;
    };
  }, [userId, open]);

  return records;
}
