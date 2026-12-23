"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BUDGET_RANGES,
  PROPERTY_TYPES,
  isPropertyPubliclyVisible,
  type Property,
  type PropertyType,
} from "@/types/database";
import { PropertyCard } from "./PropertyCard";
import { cn } from "@/lib/utils/format";
import { useLivePropertiesRaw } from "@/components/providers/LiveDataProvider";
import { filterAndSortProperties } from "@/lib/data/filters";

interface PropertiesCatalogProps {
  properties: Property[];
  total: number;
  locations: string[];
  usingDemoData: boolean;
  pageSize: number;
  allowedTypes?: PropertyType[];
}

export function PropertiesCatalog({
  properties,
  total,
  locations,
  pageSize,
  allowedTypes,
}: PropertiesCatalogProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const liveRawProperties = useLivePropertiesRaw();
  const [isPending, startTransition] = useTransition();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const currentSearch = searchParams.get("search") ?? "";
  const currentLocation = searchParams.get("location") ?? "All";
  const currentType = searchParams.get("type") ?? "All";
  const currentMinPrice = searchParams.get("minPrice") ?? "";
  const currentMaxPrice = searchParams.get("maxPrice") ?? "";
  const currentBudget = searchParams.get("budget") ?? "";
  const currentStatus = searchParams.get("status") ?? "";
  const currentFeatured = searchParams.get("featured") === "true";
  const currentSort = (searchParams.get("sort") ?? "featured") as
    | "featured"
    | "newest"
    | "price_asc"
    | "price_desc";
  const currentPage = Number(searchParams.get("page") ?? "1") || 1;

  let activeProperties = properties.filter(isPropertyPubliclyVisible);
  let activeTotal = total;
  let activeLocations = locations;

  if (liveRawProperties !== null) {
    const visibleLive = liveRawProperties.filter(isPropertyPubliclyVisible);
    const scopedByAllowed =
      allowedTypes && allowedTypes.length > 0
        ? visibleLive.filter((p) => allowedTypes.includes(p.property_type))
        : visibleLive;

    activeLocations = Array.from(
      new Set(scopedByAllowed.map((p) => p.location).filter(Boolean))
    ).sort();

    const minNum = currentMinPrice ? Number(currentMinPrice) : undefined;
    const maxNum = currentMaxPrice ? Number(currentMaxPrice) : undefined;
    const computed = filterAndSortProperties(scopedByAllowed, {
      search: currentSearch || undefined,
      location: currentLocation,
      propertyType: currentType as PropertyType | "All",
      propertyTypes: allowedTypes,
      availability: currentStatus || undefined,
      budgetRange: currentBudget || undefined,
      minPrice: minNum !== undefined && !Number.isNaN(minNum) ? minNum : undefined,
      maxPrice: maxNum !== undefined && !Number.isNaN(maxNum) ? maxNum : undefined,
      featuredOnly: currentFeatured,
      sort: currentSort,
      page: currentPage,
      pageSize,
    });
    activeProperties = computed.filtered;
    activeTotal = computed.total;
  }

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [prevSearch, setPrevSearch] = useState(currentSearch);
  if (prevSearch !== currentSearch) {
    setPrevSearch(currentSearch);
    setSearchInput(currentSearch);
  }

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, val]) => {
      if (val === null || val === "" || val === "All" || val === "false") {
        next.delete(key);
      } else {
        next.set(key, val);
      }
    });
    if (resetPage) {
      next.delete("page");
    }
    const qs = next.toString();
    startTransition(() => {
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  };

  const clearAllFilters = () => {
    setSearchInput("");
    startTransition(() => {
      router.push(pathname, { scroll: false });
    });
  };

  const hasActiveFilters = Boolean(
    currentSearch ||
      (currentLocation && currentLocation !== "All") ||
      (currentType && currentType !== "All") ||
      currentMinPrice ||
      currentMaxPrice ||
      currentBudget ||
      currentFeatured
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ search: searchInput.trim() || null });
  };

  const totalPages = Math.max(1, Math.ceil(activeTotal / pageSize));

  const typeOptions = allowedTypes && allowedTypes.length > 0 ? allowedTypes : PROPERTY_TYPES;

  const FilterControls = (
    <div className="space-y-5">
      {/* Location */}
      <div>
        <label
          htmlFor="filter-location"
          className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#737373] mb-2"
        >
          Location
        </label>
        <select
          id="filter-location"
          value={currentLocation}
          onChange={(e) => updateParams({ location: e.target.value })}
          className="w-full rounded-2xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
        >
          <option value="All">All Coimbatore Locations</option>
          {activeLocations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Property Type */}
      <div>
        <label
          htmlFor="filter-type"
          className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#737373] mb-2"
        >
          Property Type
        </label>
        <select
          id="filter-type"
          value={currentType}
          onChange={(e) => updateParams({ type: e.target.value })}
          className="w-full rounded-2xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
        >
          <option value="All">All Property Types</option>
          {typeOptions.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      {/* Budget Preset */}
      <div>
        <label
          htmlFor="filter-budget"
          className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#737373] mb-2"
        >
          Budget Range
        </label>
        <select
          id="filter-budget"
          value={currentBudget}
          onChange={(e) =>
            updateParams({
              budget: e.target.value || null,
              minPrice: null,
              maxPrice: null,
            })
          }
          className="w-full rounded-2xl border border-[#E2E8F0] bg-[#F4F7FA] px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
        >
          {BUDGET_RANGES.map((b) => (
            <option key={b.value || "all"} value={b.value}>
              {b.label}
            </option>
          ))}
        </select>
      </div>

      {/* Min / Max Price */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#737373] mb-2">
          Custom Price Range (₹)
        </span>
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="number"
            min={0}
            placeholder="Min ₹"
            value={currentMinPrice}
            onChange={(e) =>
              updateParams({
                minPrice: e.target.value || null,
                budget: null,
              })
            }
            className="w-full rounded-2xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-2 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
          />
          <input
            type="number"
            min={0}
            placeholder="Max ₹"
            value={currentMaxPrice}
            onChange={(e) =>
              updateParams({
                maxPrice: e.target.value || null,
                budget: null,
              })
            }
            className="w-full rounded-2xl border border-[#E2E8F0] bg-[#F4F7FA] px-3 py-2 text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
          />
        </div>
      </div>

      {/* Featured Toggle */}
      <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F4F7FA] px-4 py-3 cursor-pointer">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-[#111111]">
          <Sparkles className="h-4 w-4 text-[#0284C7]" />
          <span>Featured Only</span>
        </span>
        <input
          type="checkbox"
          checked={currentFeatured}
          onChange={(e) =>
            updateParams({ featured: e.target.checked ? "true" : null })
          }
          className="h-4 w-4 accent-[#0284C7]"
        />
      </label>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-[#E2E8F0] bg-white hover:border-[#0284C7] hover:text-[#0284C7] py-2.5 text-sm font-medium text-[#111111] transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Clear All Filters</span>
        </button>
      )}
    </div>
  );

  return (
    <div>
      {/* Top Search & Sort Bar */}
      <div className="rounded-[24px] bg-[#F4F7FA] border border-[#E2E8F0] p-4 sm:p-5 mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <form
            onSubmit={handleSearchSubmit}
            className="flex-1 flex items-center gap-2 rounded-full bg-white border border-[#E2E8F0] pl-4 pr-2 py-1.5 focus-within:ring-2 focus-within:ring-[#38BDF8]"
          >
            <Search className="h-4 w-4 text-[#737373] shrink-0" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by location, villa, plot, or keyword..."
              className="w-full bg-transparent text-[15px] text-[#111111] placeholder:text-[#737373] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-5 py-2 text-sm font-medium transition-colors shrink-0"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 rounded-full bg-white border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-[#111111]"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#0284C7]" />
              <span>Filters</span>
            </button>

            <div className="flex items-center gap-2">
              <label
                htmlFor="sort-select"
                className="text-xs font-medium uppercase tracking-[0.1em] text-[#737373]"
              >
                Sort
              </label>
              <select
                id="sort-select"
                value={currentSort}
                onChange={(e) =>
                  updateParams({ sort: e.target.value }, false)
                }
                className="rounded-full border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]"
              >
                <option value="featured">Featured First</option>
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Meta & Demo Notice */}
        <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-[#737373]">
            Showing{" "}
            <span className="font-semibold text-[#111111]">{activeProperties.length}</span>{" "}
            of <span className="font-semibold text-[#111111]">{activeTotal}</span>{" "}
            {activeTotal === 1 ? "property" : "properties"}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-medium text-[#0284C7] hover:underline"
              >
                Clear All Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: Sidebar Filters + Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[290px_1fr] gap-8 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block sticky top-28 rounded-[28px] bg-white border border-[#E2E8F0] p-6">
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#E2E8F0]">
            <h2 className="text-base font-semibold text-[#111111]">
              Filter Properties
            </h2>
            <SlidersHorizontal className="h-4 w-4 text-[#0284C7]" />
          </div>
          {FilterControls}
        </aside>

        {/* Results Grid */}
        <div>
          {isPending ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="rounded-[28px] border border-[#E2E8F0] bg-white overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#F4F7FA]" />
                  <div className="p-6 space-y-3">
                    <div className="h-3 w-28 rounded bg-[#F4F7FA]" />
                    <div className="h-6 w-3/4 rounded bg-[#F4F7FA]" />
                    <div className="h-4 w-full rounded bg-[#F4F7FA]" />
                  </div>
                </div>
              ))}
            </div>
          ) : activeProperties.length === 0 ? (
            <div className="rounded-[28px] border border-[#E2E8F0] bg-[#F4F7FA] p-12 text-center">
              <h3 className="text-2xl font-medium text-[#111111]">
                No matching properties found
              </h3>
              <p className="mt-2 text-[15px] text-[#737373] max-w-md mx-auto">
                Try broadening your price range, location, or property type
                filters to explore more opportunities in Coimbatore.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-6 py-3 text-sm font-medium transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Clear All Filters</span>
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {activeProperties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-12 flex items-center justify-center gap-2">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => updateParams({ page: String(p) }, false)}
                        className={cn(
                          "h-10 min-w-10 px-3 rounded-full text-sm font-medium transition-colors",
                          p === currentPage
                            ? "bg-[#090D12] text-white"
                            : "bg-[#F4F7FA] text-[#111111] border border-[#E2E8F0] hover:border-[#38BDF8]"
                        )}
                      >
                        {p}
                      </button>
                    )
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-[#090D12]/60 backdrop-blur-sm lg:hidden flex justify-end"
            onClick={() => setMobileFiltersOpen(false)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm h-full bg-white p-6 overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E2E8F0]">
                <h2 className="text-lg font-semibold text-[#111111]">
                  Filter Properties
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F4F7FA]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {FilterControls}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="mt-6 w-full rounded-full bg-[#38BDF8] text-[#090D12] py-3 text-sm font-medium"
              >
                Apply &amp; View Results
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
