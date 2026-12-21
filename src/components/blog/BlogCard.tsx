import Link from "next/link";
import type { BlogPost } from "@/lib/types";
import { blogPath } from "@/lib/urls";
import { categoryByName, blogCategoryPath } from "@/lib/blog-categories";

type BlogCardProps = {
  post: BlogPost;
};

export default function BlogCard({ post }: BlogCardProps) {
  const cat = categoryByName(post.category);
  return (
    <article className="group rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col">
      <Link
        href={blogPath(post.slug)}
        className="block aspect-[4/3] bg-gradient-to-br from-blue-50 to-gray-100 overflow-hidden"
        aria-label={post.title}
      >
        {post.images?.[0] ? (
          <img src={post.images[0]} alt={post.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <svg className="w-10 h-10 text-gray-300/40 mt-[38%] mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
        )}
      </Link>
      <div className="p-4 flex flex-col flex-1">
        {cat && (
          <Link
            href={blogCategoryPath(cat.slug)}
            className="self-start mb-2 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100 transition-colors"
          >
            {post.category}
          </Link>
        )}
        <h3 className="text-sm font-semibold text-[#0F2744] group-hover:text-blue-700 transition-colors line-clamp-2 leading-snug">
          <Link href={blogPath(post.slug)}>{post.title}</Link>
        </h3>
        <p className="mt-1.5 text-xs text-gray-400">{post.date}</p>
        <Link
          href={blogPath(post.slug)}
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#0F2744] group-hover:text-blue-700 transition-colors"
        >
          Read Article
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </Link>
      </div>
    </article>
  );
}
