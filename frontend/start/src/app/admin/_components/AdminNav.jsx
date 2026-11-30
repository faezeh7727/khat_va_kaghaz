import Link from "next/link";

const items = [
  ["/admin/posts", "بررسی نوشته‌ها"],
  ["/admin/comments", "گزارش دیدگاه‌ها"],
  ["/admin/author-applications", "درخواست نویسندگی"],
  ["/admin/users", "کاربران"],
];

export default function AdminNav({ active }) {
  return (
    <nav className="admin-review-nav" aria-label="بخش‌های مدیریت">
      {items.map(([href, label]) => (
        <Link key={href} href={href} aria-current={active === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
