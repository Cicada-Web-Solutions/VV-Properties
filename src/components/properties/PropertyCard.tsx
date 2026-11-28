import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, MapPin, Maximize2 } from "lucide-react";
import type { Property } from "@/types/database";
import { cn, formatArea, formatPropertyPrice } from "@/lib/utils/format";

export function PropertyCard({ property }: { property: Property }) {
  const coverImage =
    property.cover_image_url ||
    property.images?.find((img) => img.is_cover)?.image_url ||
    property.images?.[0]?.image_url ||
    "/images/villa-duplex.jpg";

  const priceDisplay = formatPropertyPrice(property);
  const areaDisplay = formatArea(property.area_value, property.area_unit);

  const statusTone = {
    Available: "bg-[#E0F2FE] text-[#0284C7] border-[#38BDF8]/40",
    Booked: "bg-amber-50 text-amber-800 border-amber-200",
    Sold: "bg-[#111111] text-white border-[#111111]",
  }[property.availability_status];

  return (
    <Link
      href={`/properties/${property.slug}`}
      className="group relative flex flex-col rounded-[28px] bg-white border border-[#E2E8F0] overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:border-[#38BDF8]/70 hover:shadow-[0_20px_50px_rgba(9,13,18,0.08)]"
    >
      {/* Image Frame */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F7FA]">
        <Image
          src={coverImage}
          alt={property.title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090D12]/55 via-transparent to-[#090D12]/15" />

        {/* Top Badges */}
        <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] border backdrop-blur-sm",
                statusTone
              )}
            >
              {property.availability_status}
            </span>
            {property.is_featured && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-[0.08em] bg-[#38BDF8] text-[#090D12]">
                Featured
              </span>
            )}
          </div>

          {property.is_demo && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-[0.1em] bg-[#090D12]/75 text-white/90 backdrop-blur-sm">
              Sample Preview
            </span>
          )}
        </div>

        {/* Bottom-left Property Type Pill */}
        <div className="absolute bottom-4 left-4">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-[12px] font-medium bg-white/92 text-[#111111] backdrop-blur-sm">
            {property.property_type}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="relative flex flex-1 flex-col justify-between p-6 pr-8">
        <div>
          <div className="flex items-center gap-1.5 text-[13px] font-medium text-[#737373]">
            <MapPin className="h-3.5 w-3.5 text-[#0284C7] shrink-0" />
            <span className="truncate">{property.location}</span>
          </div>

          <h3 className="mt-2 text-[21px] font-medium leading-[1.24] tracking-[-0.015em] text-[#111111] group-hover:text-[#0284C7] transition-colors line-clamp-2">
            {property.title}
          </h3>

          {property.short_description && (
            <p className="mt-2.5 text-[14px] leading-relaxed text-[#737373] line-clamp-2">
              {property.short_description}
            </p>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
              {property.price_on_request ? "Pricing" : "Guide Price"}
            </p>
            <p className="mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-[#111111]">
              {priceDisplay}
            </p>
            {areaDisplay && (
              <p className="mt-1 inline-flex items-center gap-1.5 text-[13px] text-[#737373]">
                <Maximize2 className="h-3 w-3 text-[#0284C7]" />
                <span>{areaDisplay}</span>
              </p>
            )}
          </div>

          {/* Notched Circular Arrow inspired by Builders Pollachi */}
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#38BDF8] text-[#090D12] transition-all duration-300 group-hover:bg-[#0284C7] group-hover:text-white group-hover:rotate-45">
            <ArrowUpRight className="h-5 w-5 stroke-[2.1]" />
          </span>
        </div>
      </div>
    </Link>
  );
}
