import AdminPostReviewClient from "./AdminPostReviewClient";
import { createPageMetadata } from "@/utils/pageMetadata";

export const metadata = createPageMetadata({ title: "بررسی نوشته‌ها", robots: { index: false, follow: false } });

export default function AdminPostsPage() {
  return <AdminPostReviewClient />;
}
