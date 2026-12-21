"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { showToast } from "@/components/admin/Toast";
import ConfirmDialog from "@/components/admin/ConfirmDialog";
import BlogEditor, { type BlogFormState } from "@/components/admin/BlogEditor";
import { clearDraft } from "@/lib/use-local-draft";
import type { BlogPost } from "@/lib/types";
import { Trash2 } from "lucide-react";

export default function AdminEditBlogPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [post, setPost] = useState<BlogPost | null>(null);

  useEffect(() => {
    fetchPost();
  }, [slug]);

  async function fetchPost() {
    try {
      const res = await fetch(`/api/admin/blogs/${slug}`);
      if (!res.ok) {
        showToast("Blog post not found", "error");
        router.push("/en/admin/blogs");
        return;
      }
      setPost(await res.json());
    } catch {
      showToast("Failed to load blog post", "error");
      router.push("/en/admin/blogs");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(form: BlogFormState) {
    if (!form.title.trim()) {
      showToast("Title is required", "error");
      return;
    }
    if (!form.content.trim()) {
      showToast("Content is required", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/blogs/${slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        clearDraft(slug);
        showToast("Blog post updated");
        // If the slug changed, follow the post to its new URL.
        if (form.slug && form.slug !== slug) {
          router.push(`/en/admin/blogs/${form.slug}`);
        }
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to update blog post", "error");
      }
    } catch {
      showToast("Failed to update blog post", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    try {
      const res = await fetch(`/api/admin/blogs/${slug}`, { method: "DELETE" });
      if (res.ok) {
        clearDraft(slug);
        showToast("Blog post deleted");
        router.push("/en/admin/blogs");
      } else {
        showToast("Failed to delete blog post", "error");
      }
    } catch {
      showToast("Failed to delete blog post", "error");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Blog Post</h1>
          <p className="mt-1 text-sm text-gray-500">Update blog post details</p>
        </div>
        <button
          onClick={() => setShowDelete(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </button>
      </div>

      {post && (
        <BlogEditor
          mode="edit"
          initial={post}
          draftKey={slug}
          saving={saving}
          onSubmit={handleSubmit}
          onCancel={() => router.push("/en/admin/blogs")}
        />
      )}

      <ConfirmDialog
        open={showDelete}
        title="Delete Blog Post"
        message="Are you sure you want to delete this blog post? This action cannot be undone."
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  );
}
