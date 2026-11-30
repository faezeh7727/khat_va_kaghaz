import AdminCommentReportsClient from "./AdminCommentReportsClient";
import { createPageMetadata } from "@/utils/pageMetadata";

export const metadata = createPageMetadata({ title: "گزارش دیدگاه‌ها", robots: { index: false, follow: false } });

export default function AdminCommentsPage() {
  return <AdminCommentReportsClient />;
}
