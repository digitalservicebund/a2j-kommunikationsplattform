import { useCallback, useEffect, useState } from "react";
import { useFetcher, useSearchParams } from "react-router";
import type { Verfahren } from "~/domain/entities/verfahren";
import type { LoaderData, VerfahrenLoaderData } from "~/routes/_index";

const getFormData = (
  offset: number,
  searchParams: URLSearchParams,
): FormData => {
  const formData = new FormData();
  formData.set("offset", String(offset));
  // Preserve all current search params
  for (const [key, value] of searchParams) {
    if (key !== "offset") {
      formData.set(key, value);
    }
  }

  return formData;
};

export const useLoadMore = (initialData: VerfahrenLoaderData) => {
  const [searchParams] = useSearchParams();
  const fetcher = useFetcher<LoaderData>();

  const [allItems, setAllItems] = useState<Verfahren[]>(initialData.items);
  const [hasMoreItems, setHasMoreItems] = useState<boolean>(
    initialData.hasMoreItems,
  );

  // Reset when initialData changes (e.g., on a filter change).
  // See: https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [prevInitialData, setPrevInitialData] = useState(initialData);
  if (
    initialData.items !== prevInitialData.items ||
    initialData.hasMoreItems !== prevInitialData.hasMoreItems
  ) {
    setPrevInitialData(initialData);
    setAllItems(initialData.items);
    setHasMoreItems(initialData.hasMoreItems);
  }

  // Append fetched items
  useEffect(() => {
    if (fetcher.state !== "idle" || !fetcher.data?.verfahren) {
      return undefined;
    }

    let cancelled = false;

    const appendItems = async () => {
      const page = await fetcher.data!.verfahren;
      if (cancelled) return;

      setAllItems((prev) => [...prev, ...page.items]);
      setHasMoreItems(page.hasMoreItems);
    };

    // TODO: Consider what happens when fetching fails
    void appendItems();

    return () => {
      cancelled = true;
    };
  }, [fetcher.state, fetcher.data]);

  const handleLoadMore = useCallback(() => {
    if (!hasMoreItems || fetcher.state !== "idle") return;

    const formData = getFormData(allItems.length, searchParams);
    void fetcher.submit(formData, { method: "get" });
  }, [allItems.length, fetcher, hasMoreItems, searchParams]);

  return {
    allItems,
    hasMoreItems,
    isLoading: fetcher.state !== "idle",
    handleLoadMore,
  };
};
