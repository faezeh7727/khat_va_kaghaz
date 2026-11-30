"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowPathIcon,
  BookOpenIcon,
  ChatBubbleLeftRightIcon,
  PencilSquareIcon,
  UsersIcon,
} from "@heroicons/react/24/outline";
import Authservice from "@/services/Authservice";
import PostEditorService from "@/services/PostEditorService";
import CommentReportService from "@/services/CommentReportService";

const numberFormat = new Intl.NumberFormat("fa-IR");

const queueItems = [
  {
    key: "posts",
    title: "نوشته‌های منتظر بررسی",
    description: "مقاله‌های ارسال‌شده برای انتشار و بازبینی نگارشی",
    emptyTitle: "صف بررسی خالی است",
    emptyText: "نوشتهٔ تازه‌ای برای بررسی نرسیده است.",
    href: "/admin/posts",
    icon: BookOpenIcon,
  },
  {
    key: "reports",
    title: "گزارش‌های دیدگاه",
    description: "دیدگاه‌هایی که به رسیدگی نیاز دارند",
    emptyTitle: "گزارشی در صف نیست",
    emptyText: "گزارش تازه‌ای برای بررسی ثبت نشده است.",
    href: "/admin/comments",
    icon: ChatBubbleLeftRightIcon,
  },
  {
    key: "applications",
    title: "درخواست‌های نویسندگی",
    description: "درخواست‌های تازه برای پیوستن به نویسندگان",
    emptyTitle: "درخواستی در صف نیست",
    emptyText: "درخواست‌های تازهٔ نویسندگی اینجا نمایش داده می‌شوند.",
    href: "/admin/author-applications",
    icon: PencilSquareIcon,
  },
  {
    key: "users",
    title: "کاربران",
    description: "مدیریت نقش‌ها و دسترسی کاربران سایت",
    emptyTitle: "مدیریت کاربران",
    emptyText: "نقش کاربران را از فهرست مدیریت کاربران تنظیم کنید.",
    href: "/admin/users",
    icon: UsersIcon,
  },
];

const countServices = [
  () => PostEditorService.getPendingReview(),
  () => CommentReportService.getPending(),
  () => Authservice.getPendingAuthorApplications(),
];

export default function AdminDashboardOverview({ stats, isLoading, hasError }) {
  const [queues, setQueues] = useState({ posts: [], reports: [], applications: [] });
  const [queueErrors, setQueueErrors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeQueue, setActiveQueue] = useState("posts");

  const refreshQueues = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled(countServices.map((getItems) => getItems()));
    setQueues({
      posts: results[0].status === "fulfilled" ? results[0].value : [],
      reports: results[1].status === "fulfilled" ? results[1].value : [],
      applications: results[2].status === "fulfilled" ? results[2].value : [],
    });
    setQueueErrors(results.flatMap((result, index) => result.status === "rejected" ? [queueItems[index].title] : []));
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      const results = await Promise.allSettled(countServices.map((getItems) => getItems()));
      if (!active) return;
      setQueues({
        posts: results[0].status === "fulfilled" ? results[0].value : [],
        reports: results[1].status === "fulfilled" ? results[1].value : [],
        applications: results[2].status === "fulfilled" ? results[2].value : [],
      });
      setQueueErrors(results.flatMap((result, index) => result.status === "rejected" ? [queueItems[index].title] : []));
      setLoading(false);
    };
    load();
    return () => { active = false; };
  }, []);

  const selected = queueItems.find((item) => item.key === activeQueue) || queueItems[0];
  const selectedCount = selected.key === "users" ? stats?.users ?? 0 : queues[selected.key]?.length ?? 0;
  const hasSelectedError = queueErrors.includes(selected.title);
  const SelectedIcon = selected.icon;

  function chooseQueue(key) {
    setActiveQueue(key);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    document.getElementById("admin-workbench")?.scrollIntoView({ behavior, block: "start" });
  }

  return (
    <main className="profile-page dashboard-page admin-dashboard-page" dir="rtl">
      <section className="admin-dashboard-overview" aria-labelledby="admin-overview-title">
        <header className="admin-dashboard-heading">
          <div className="admin-dashboard-heading-main">
            <span className="admin-dashboard-eyebrow">مدیریت سایت</span>
            <h1 id="admin-overview-title">موارد نیازمند رسیدگی</h1>
            <p>صف بررسی‌ها و وضعیت کلی سایت را از اینجا دنبال کنید.</p>
          </div>
          <button className="admin-dashboard-users-link" type="button" onClick={() => chooseQueue("users")}>
            <UsersIcon aria-hidden="true" />
            <span>مدیریت کاربران</span>
            <ArrowLeftIcon aria-hidden="true" />
          </button>
        </header>

        <div className="admin-dashboard-metrics" aria-label="آمار کلی سایت">
          <div className="admin-metric-posts"><span>نوشته‌های سایت</span><strong>{isLoading ? "…" : hasError ? "نامشخص" : numberFormat.format(stats?.posts ?? 0)}</strong></div>
          <div className="admin-metric-users"><span>کاربران</span><strong>{isLoading ? "…" : hasError ? "نامشخص" : numberFormat.format(stats?.users ?? 0)}</strong></div>
          <div className="admin-metric-comments"><span>دیدگاه‌ها</span><strong>{isLoading ? "…" : hasError ? "نامشخص" : numberFormat.format(stats?.comments ?? 0)}</strong></div>
        </div>

        <div className="admin-dashboard-queue" aria-label="صف‌های بررسی">
          {queueItems.slice(0, 3).map(({ key, title, description, icon: Icon }) => {
            const count = queues[key]?.length;
            const failed = queueErrors.includes(title);
            return (
              <button className={`admin-dashboard-queue-row admin-queue-${key}`} type="button" aria-pressed={activeQueue === key} onClick={() => chooseQueue(key)} key={key}>
                <span className="admin-dashboard-queue-icon"><Icon aria-hidden="true" /></span>
                <span className="admin-dashboard-queue-copy">
                  <strong>{title}</strong>
                  <small>{description}</small>
                </span>
                <span className={`admin-dashboard-queue-count${count > 0 ? " has-items" : ""}`} aria-label={failed ? "تعداد در دسترس نیست" : loading ? "در حال دریافت تعداد" : `${numberFormat.format(count ?? 0)} مورد`}>
                  {failed ? "نامشخص" : loading ? "…" : `${numberFormat.format(count ?? 0)} مورد`}
                </span>
                <ArrowLeftIcon className="admin-dashboard-queue-arrow" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </section>

      <section className="admin-workbench" id="admin-workbench" aria-labelledby="admin-workbench-title">
        <header className="admin-workbench-heading">
          <div>
            <span className="admin-dashboard-eyebrow">میز تحریریه و مدیریت</span>
            <h2 id="admin-workbench-title">میزکار و صف‌های عملیاتی</h2>
          </div>
          <span className="admin-workbench-hint">انتخاب بخش فعال</span>
        </header>

        <nav className="admin-workbench-tabs" aria-label="بخش‌های مدیریت">
          {queueItems.map(({ key, title }) => (
            <button
              className={`admin-workbench-tab${activeQueue === key ? " is-active" : ""}`}
              type="button"
              aria-pressed={activeQueue === key}
              onClick={() => setActiveQueue(key)}
              key={key}
            >
              {title === "درخواست‌های نویسندگی" ? "درخواست نویسندگی" : title === "نوشته‌های منتظر بررسی" ? "بررسی نوشته‌ها" : title === "گزارش‌های دیدگاه" ? "گزارش دیدگاه‌ها" : title}
            </button>
          ))}
        </nav>

        <div className="admin-workbench-panel" aria-live="polite">
          <div className="admin-workbench-panel-heading">
            <div>
              <span className={`admin-workbench-kicker admin-workbench-kicker-${selected.key}`}>{selected.key === "users" ? "پنل مدیریت" : "صف رسیدگی"}</span>
              <h3>{selected.title === "نوشته‌های منتظر بررسی" ? "بررسی نوشته‌ها" : selected.title}</h3>
              <p>{selected.key === "posts" ? "متن و مشخصات نوشته را بخوانید و نتیجه را همراه با توضیح ثبت کنید." : selected.key === "reports" ? "گزارش را با متن دیدگاه و دلیل فرستنده بررسی کنید." : selected.key === "applications" ? "انگیزه و نمونه‌نوشته را بررسی کنید و دربارهٔ پیوستن نویسنده تصمیم بگیرید." : "دسترسی کاربران را بر اساس مسئولیت آن‌ها تنظیم کنید."}</p>
            </div>
            <span className="admin-workbench-meta">{selected.key === "users" ? "کاربران و نقش‌ها" : "خط و کاغذ / مدیریت"}</span>
          </div>

          {selected.key === "users" ? (
            <div className="admin-workbench-empty admin-workbench-users admin-workbench-state-users">
              <span className="admin-workbench-empty-icon"><SelectedIcon aria-hidden="true" /></span>
              <h4>مدیریت نقش کاربران</h4>
              <p>{loading ? "در حال دریافت آمار کاربران…" : hasError ? "آمار کاربران در دسترس نیست." : `${numberFormat.format(selectedCount)} کاربر در سایت ثبت شده است. برای تغییر نقش یا دسترسی، فهرست کاربران را باز کنید.`}</p>
              <Link className="admin-workbench-open-link" href={selected.href}>رفتن به مدیریت کاربران <ArrowLeftIcon aria-hidden="true" /></Link>
            </div>
          ) : hasSelectedError ? (
            <div className={`admin-workbench-empty admin-workbench-state-${selected.key}`} role="alert">
              <span className="admin-workbench-empty-icon"><SelectedIcon aria-hidden="true" /></span>
              <h4>دریافت صف انجام نشد</h4>
              <p>برای دیدن وضعیت تازه، دوباره تلاش کنید.</p>
              <button className="admin-workbench-refresh" type="button" onClick={refreshQueues} disabled={loading}>
                <ArrowPathIcon aria-hidden="true" /> بررسی مجدد صف
              </button>
            </div>
          ) : loading ? (
            <div className={`admin-workbench-empty admin-workbench-state-${selected.key}`} role="status">
              <span className="admin-workbench-empty-icon"><SelectedIcon aria-hidden="true" /></span>
              <h4>در حال دریافت صف</h4>
              <p>کمی صبر کنید تا موارد نیازمند رسیدگی بارگذاری شوند.</p>
            </div>
          ) : selectedCount === 0 ? (
            <div className={`admin-workbench-empty admin-workbench-state-${selected.key}`}>
              <span className="admin-workbench-empty-icon"><SelectedIcon aria-hidden="true" /></span>
              <h4>{selected.emptyTitle}</h4>
              <p>{selected.emptyText}</p>
              <button className="admin-workbench-refresh" type="button" onClick={refreshQueues} disabled={loading}>
                <ArrowPathIcon aria-hidden="true" /> بررسی مجدد صف
              </button>
            </div>
          ) : (
            <div className={`admin-workbench-pending admin-workbench-state-${selected.key}`}>
              <span className="admin-workbench-empty-icon"><SelectedIcon aria-hidden="true" /></span>
              <h4>{numberFormat.format(selectedCount)} مورد در صف رسیدگی است</h4>
              <p>برای مشاهدهٔ جزئیات و ثبت نتیجهٔ بررسی، فهرست این بخش را باز کنید.</p>
              <Link className="admin-workbench-open-link" href={selected.href}>مشاهده فهرست <ArrowLeftIcon aria-hidden="true" /></Link>
            </div>
          )}
        </div>
        {queueErrors.length > 0 && <p className="admin-dashboard-inline-error" role="status">دریافت بعضی صف‌ها با مشکل روبه‌رو شد: {queueErrors.join("، ")}</p>}
      </section>
    </main>
  );
}
