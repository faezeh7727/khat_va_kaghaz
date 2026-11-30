"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChatBubbleLeftRightIcon, ClockIcon, EyeSlashIcon, TrashIcon, XMarkIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import CommentReportService from "@/services/CommentReportService";
import AdminNav from "../_components/AdminNav";

const reasonLabels = { spam: "هرزنامه", abuse: "توهین یا آزار", misinformation: "اطلاعات نادرست", privacy: "نقض حریم خصوصی", other: "دلیل دیگر" };
const dateFormat = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });

export default function AdminCommentReportsClient() {
  const router = useRouter();
  const { user, status } = useAuth();
  const [reports, setReports] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  useEffect(() => {
    if (status === "rejected") router.replace("/signin");
    else if (user && user.role !== "ADMIN") router.replace("/profile");
  }, [router, status, user]);
  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    let active = true;
    CommentReportService.getPending().then((result) => { if (active) setReports(result); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  async function review(report, action) {
    setBusyId(report._id);
    try {
      await CommentReportService.review(report._id, action, notes[report._id] || "");
      setReports((current) => current.filter((item) => item._id !== report._id));
      toast.success(action === "dismiss" ? "گزارش بدون اقدام بسته شد." : action === "hide" ? "دیدگاه پنهان شد." : "دیدگاه حذف شد.");
    } catch (reviewError) { toast.error(reviewError.message); }
    finally { setBusyId(""); }
  }

  if (status === "pending" || !user || user.role !== "ADMIN") return <main className="profile-page" dir="rtl"><p className="profile-loading" role="status">در حال بررسی دسترسی…</p></main>;
  return (
    <main className="profile-page dashboard-page admin-review-page" dir="rtl">
      <AdminNav active="/admin/comments" />
      <header className="admin-review-heading"><span className="dashboard-kicker">گفت‌وگوی خوانندگان</span><h1>گزارش دیدگاه‌ها</h1><p>گزارش را با متن اصلی و دلیل فرستنده بررسی کنید.</p></header>
      {error && <p className="author-posts-message is-error" role="alert">{error}</p>}
      {loading && <p className="profile-loading" role="status">در حال دریافت گزارش‌ها…</p>}
      {!loading && !error && reports.length === 0 && <section className="admin-review-empty"><ChatBubbleLeftRightIcon aria-hidden="true" /><h2>گزارش بازی وجود ندارد</h2><p>گزارش‌های تازه پس از ثبت در اینجا دیده می‌شوند.</p></section>}
      <div className="admin-review-list">
        {reports.map((report) => {
          const comment = report.comment;
          const answer = report.answer ? comment?.answers?.find((item) => String(item._id) === String(report.answer)) : null;
          return (
            <article className="admin-review-item" key={report._id}>
              <div className="admin-review-item-meta">
                <span>{reasonLabels[report.reason] || "گزارش دیدگاه"}</span>
                <span>گزارش از {report.reporter?.name || report.reporter?.username || "کاربر"}</span>
                <time dateTime={report.createdAt}><ClockIcon aria-hidden="true" />{dateFormat.format(new Date(report.createdAt))}</time>
              </div>
              <h2>{comment?.post?.title || "نوشتهٔ حذف‌شده"}</h2>
              <p className="admin-reported-comment">{answer?.content?.text || comment?.content?.text || "متن دیدگاه در دسترس نیست."}</p>
              <p className="admin-reported-author">ثبت‌شده توسط {answer?.user?.name || comment?.user?.name || "خواننده"}</p>
              {report.details && <p className="admin-report-details">توضیح گزارش: {report.details}</p>}
              <label className="admin-review-note-label" htmlFor={`report-note-${report._id}`}>یادداشت رسیدگی، اختیاری</label>
              <textarea id={`report-note-${report._id}`} value={notes[report._id] || ""} onChange={(event) => setNotes((current) => ({ ...current, [report._id]: event.target.value }))} rows={2} maxLength={1000} />
              <div className="admin-review-actions">
                <button className="admin-review-button is-approve" type="button" disabled={busyId === report._id} onClick={() => review(report, "dismiss")}><XMarkIcon aria-hidden="true" /> بدون اقدام</button>
                <button className="admin-review-button is-revision" type="button" disabled={busyId === report._id} onClick={() => review(report, "hide")}><EyeSlashIcon aria-hidden="true" /> پنهان‌کردن</button>
                <button className="admin-review-button is-reject" type="button" disabled={busyId === report._id} onClick={() => review(report, "delete")}><TrashIcon aria-hidden="true" /> حذف دیدگاه</button>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
