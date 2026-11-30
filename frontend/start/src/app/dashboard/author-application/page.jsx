import AuthorApplicationClient from "./AuthorApplicationClient";
import { createPageMetadata } from "@/utils/pageMetadata";

export const metadata = createPageMetadata({ title: "درخواست نویسندگی", robots: { index: false, follow: false } });

export default function AuthorApplicationPage() {
  return <AuthorApplicationClient />;
}
