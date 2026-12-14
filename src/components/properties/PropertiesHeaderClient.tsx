"use client";

import { TextReveal } from "@/components/animations/TextReveal";
import { ScrollReveal } from "@/components/animations/ScrollReveal";
import { useLiveCopy } from "@/components/providers/LiveDataProvider";

export function PropertiesHeaderClient() {
  const copy = useLiveCopy();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_2.2fr] gap-6 lg:gap-12 items-start mb-10">
      <ScrollReveal immediate>
        <span className="vv-tag">{copy.properties_tag}</span>
      </ScrollReveal>
      <div>
        <TextReveal
          as="h1"
          immediate
          text={`${copy.properties_title_line1}\n${copy.properties_title_line2}`}
          highlightWords={["Coimbatore"]}
          className="text-[38px] sm:text-[54px] lg:text-[64px] font-medium leading-[1.06] tracking-[-0.03em] text-[#111111]"
        />
        <ScrollReveal immediate delay={0.18}>
          <p className="mt-4 text-[17px] sm:text-[18px] leading-[1.6] text-[#737373] max-w-2xl">
            {copy.properties_subtitle}
          </p>
        </ScrollReveal>
      </div>
    </div>
  );
}
