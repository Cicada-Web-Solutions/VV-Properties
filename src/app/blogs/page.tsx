import type { Metadata } from "next";
import { Suspense } from "react";
import { BlogsShowcase } from "@/components/blogs/BlogsShowcase";
import { getPublishedBlogs } from "@/lib/data/queries";

export const metadata: Metadata = {
  title: "Blogs & Developer Insights",
  description:
    "Architectural field notes, Coimbatore layout guides, construction engineering breakdowns, and DTCP land buying insights from V.V Properties.",
  alternates: { canonical: "/blogs" },
};

async function BlogsLoader() {
  const { blogs } = await getPublishedBlogs();
  return <BlogsShowcase initialBlogs={blogs} />;
}

export default function BlogsPage() {
  return (
    <Suspense
      fallback={
        <div className="pt-28 sm:pt-36 pb-20 vv-wrap">
          <div className="h-6 w-40 rounded-full bg-[#F4F7FA] animate-pulse" />
          <div className="mt-6 h-14 w-2/3 rounded-2xl bg-[#F4F7FA] animate-pulse" />
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-72 rounded-[28px] bg-[#F4F7FA] animate-pulse"
              />
            ))}
          </div>
        </div>
      }
    >
      <BlogsLoader />
    </Suspense>
  );
}
