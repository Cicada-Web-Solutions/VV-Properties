import {
  BUDGET_RANGES,
  isPropertyPubliclyVisible,
  normalizeAvailabilityStatus,
  type Property,
  type PropertyFilterParams,
} from "@/types/database";

export function filterAndSortProperties(
  items: Property[],
  filters: PropertyFilterParams
): { filtered: Property[]; total: number } {
  // Public catalog surfaces only published, non-sold-out projects
  // (Ongoing, Prelaunch, Upcoming); Sold Out and Drafts remain strictly hidden.
  let result = items.filter(isPropertyPubliclyVisible);

  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        (p.micro_location?.toLowerCase().includes(q) ?? false) ||
        p.property_type.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q)
    );
  }

  if (filters.location && filters.location !== "All") {
    const loc = filters.location.toLowerCase();
    result = result.filter((p) => p.location.toLowerCase().includes(loc));
  }

  if (filters.propertyType && filters.propertyType !== "All") {
    result = result.filter((p) => p.property_type === filters.propertyType);
  }

  if (filters.propertyTypes && filters.propertyTypes.length > 0) {
    result = result.filter((p) =>
      filters.propertyTypes!.includes(p.property_type)
    );
  }

  if (filters.availability && filters.availability !== "All") {
    const targetStatus = normalizeAvailabilityStatus(filters.availability);
    result = result.filter(
      (p) => normalizeAvailabilityStatus(p.availability_status) === targetStatus
    );
  }

  if (filters.featuredOnly) {
    result = result.filter((p) => p.is_featured);
  }

  let minP = filters.minPrice;
  let maxP = filters.maxPrice;

  if (filters.budgetRange) {
    const preset = BUDGET_RANGES.find((b) => b.value === filters.budgetRange);
    if (preset) {
      if (minP === undefined && preset.min !== undefined) minP = preset.min;
      if (maxP === undefined && preset.max !== undefined) maxP = preset.max;
    }
  }

  if (minP !== undefined && !Number.isNaN(minP)) {
    result = result.filter((p) => p.price !== null && p.price >= minP!);
  }
  if (maxP !== undefined && !Number.isNaN(maxP)) {
    result = result.filter((p) => p.price !== null && p.price <= maxP!);
  }

  const sort = filters.sort ?? "featured";
  result.sort((a, b) => {
    if (sort === "price_asc") {
      return (
        (a.price ?? Number.MAX_SAFE_INTEGER) -
        (b.price ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sort === "price_desc") {
      return (b.price ?? -1) - (a.price ?? -1);
    }
    if (sort === "newest") {
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    // featured first, then newest
    if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const total = result.length;
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, filters.pageSize ?? 12);
  const start = (page - 1) * pageSize;

  return {
    filtered: result.slice(start, start + pageSize),
    total,
  };
}
