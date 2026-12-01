"use client";

import { useRouter } from "next/navigation";
import CaseEditor from "@/components/admin/CaseEditor";

export default function AdminNewCasePage() {
  const router = useRouter();

  return (
    <CaseEditor
      mode="create"
      onCancel={() => router.push("/admin/cases")}
      onSaved={(slug) => router.push(`/admin/cases/${slug}`)}
    />
  );
}
