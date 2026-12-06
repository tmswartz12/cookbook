import { useCallback, useState } from "react";

/** Batch size and ticked ingredients for one recipe view, shared by the
 *  ingredient list and the phone cooking slides so both stay in step. */
export function useIngredientChecklist() {
  const [scale, setScale] = useState(1);
  const [checked, setChecked] = useState<Set<number>>(new Set());

  const toggle = useCallback((i: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }, []);

  return { scale, setScale, checked, toggle };
}

export type IngredientChecklist = ReturnType<typeof useIngredientChecklist>;
