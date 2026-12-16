import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BlogDetailView } from "@/components/blogs/BlogDetailView";
import { getBlogBySlug, getPublishedBlogs } from "@/lib/data/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  try {
    const { slug } = await params;
    const blog = await getBlogBySlug(slug);
    if (!blog) {
      return {
        title: "Article Not Found",
      };
    }
    const metaTitle = blog.seo_title?.trim() || blog.title;
    const metaDescription =
      blog.seo_description?.trim() || blog.excerpt || blog.content.slice(0, 160);
    return {
      title: metaTitle,
      description: metaDescription,
      alternates: { canonical: `/blogs/${blog.slug}` },
      openGraph: {
        title: metaTitle,
        description: metaDescription,
        images: blog.images[0] ? [{ url: blog.images[0] }] : undefined,
      },
    };
  } catch {
    return {
      title: "Developer Journal",
    };
  }
}

async function BlogDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ blogs }, blog] = await Promise.all([
    getPublishedBlogs(),
    getBlogBySlug(slug),
  ]);

  if (!blog) {
    notFound();
  }

  return <BlogDetailView initialBlog={blog} initialAllBlogs={blogs} />;
}

export default function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="pt-36 pb-20 vv-wrap max-w-5xl">
          <div className="h-6 w-40 rounded-full bg-[#F4F7FA] animate-pulse" />
          <div className="mt-6 h-12 w-3/4 rounded-2xl bg-[#F4F7FA] animate-pulse" />
          <div className="mt-8 aspect-[16/9] w-full rounded-[28px] bg-[#F4F7FA] animate-pulse" />
        </div>
      }
    >
      <BlogDetailLoader params={params} />
    </Suspense>
  );
}
