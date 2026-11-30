import AdminAuthorApplicationsClient from "./AdminAuthorApplicationsClient";
import { createPageMetadata } from "@/utils/pageMetadata";

export const metadata = createPageMetadata({ title: "درخواست نویسندگی", robots: { index: false, follow: false } });

export default function AdminAuthorApplicationsPage() {
  return <AdminAuthorApplicationsClient />;
}
