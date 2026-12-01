"use client";

import { useParams, useRouter } from "next/navigation";
import CaseEditor from "@/components/admin/CaseEditor";

export default function AdminCaseEditorPage() {
  const params = useParams<{ locale: string; slug: string }>();
  const router = useRouter();
  const slug = Array.isArray(params.slug)
    ? params.slug[0]
    : (params.slug ?? "");

  return (
    <CaseEditor
      mode="edit"
      slug={slug}
      onCancel={() => router.push("/admin/cases")}
    />
  );
}
