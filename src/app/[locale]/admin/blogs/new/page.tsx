"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { showToast } from "@/components/admin/Toast";
import BlogEditor, { type BlogFormState } from "@/components/admin/BlogEditor";
import { clearDraft } from "@/lib/use-local-draft";

export default function AdminNewBlogPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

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
      const res = await fetch("/api/admin/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        clearDraft("new");
        showToast("Blog post created");
        router.push("/en/admin/blogs");
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to create blog post", "error");
      }
    } catch {
      showToast("Failed to create blog post", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">New Blog Post</h1>
        <p className="mt-1 text-sm text-gray-500">Create a new blog post</p>
      </div>
      <BlogEditor
        mode="new"
        draftKey="new"
        saving={saving}
        onSubmit={handleSubmit}
        onCancel={() => router.push("/en/admin/blogs")}
      />
    </div>
  );
}
