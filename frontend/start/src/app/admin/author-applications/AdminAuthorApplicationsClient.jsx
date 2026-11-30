"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, ClockIcon, PencilSquareIcon, XMarkIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import Authservice from "@/services/Authservice";
import AdminNav from "../_components/AdminNav";

const dateFormat = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });

export default function AdminAuthorApplicationsClient() {
  const router = useRouter();
  const { user, status } = useAuth();
  const [applications, setApplications] = useState([]);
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
    Authservice.getPendingAuthorApplications().then((result) => { if (active) setApplications(result); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  async function review(application, action) {
    const note = notes[application._id] || "";
    if (action === "reject" && note.trim().length < 3) return toast.error("برای رد درخواست، توضیحی کوتاه بنویسید.");
    setBusyId(application._id);
    try {
      await Authservice.reviewAuthorApplication(application._id, action, note);
      setApplications((current) => current.filter((item) => item._id !== application._id));
      toast.success(action === "approve" ? "درخواست تأیید شد و نقش نویسنده فعال شد." : "درخواست رد شد.");
    } catch (reviewError) { toast.error(reviewError.message); }
    finally { setBusyId(""); }
  }

  if (status === "pending" || !user || user.role !== "ADMIN") return <main className="profile-page" dir="rtl"><p className="profile-loading" role="status">در حال بررسی دسترسی…</p></main>;
  return (
    <main className="profile-page dashboard-page admin-review-page" dir="rtl">
      <AdminNav active="/admin/author-applications" />
      <header className="admin-review-heading"><span className="dashboard-kicker">اعضای تحریریه</span><h1>درخواست نویسندگی</h1><p>انگیزه و نمونه‌نوشته را بررسی کنید. با تأیید، دسترسی نویسندگی برای حساب فعال می‌شود.</p></header>
      {error && <p className="author-posts-message is-error" role="alert">{error}</p>}
      {loading && <p className="profile-loading" role="status">در حال دریافت درخواست‌ها…</p>}
      {!loading && !error && applications.length === 0 && <section className="admin-review-empty"><PencilSquareIcon aria-hidden="true" /><h2>درخواستی در صف نیست</h2><p>درخواست‌های تازهٔ نویسندگی اینجا نمایش داده می‌شوند.</p></section>}
      <div className="admin-review-list">
        {applications.map((application) => (
          <article className="admin-review-item" key={application._id}>
            <div className="admin-review-item-meta"><span>{application.user?.name || "کاربر"}</span><span dir="ltr">{application.user?.email}</span><time dateTime={application.createdAt}><ClockIcon aria-hidden="true" />{dateFormat.format(new Date(application.createdAt))}</time></div>
            <h2>چرا می‌خواهید در خط و کاغذ بنویسید؟</h2>
            <p className="admin-review-summary">{application.motivation}</p>
            <details className="admin-review-article-text"><summary>خواندن نمونه‌نوشته</summary><div>{application.writingSample}</div></details>
            <label className="admin-review-note-label" htmlFor={`application-note-${application._id}`}>توضیح برای متقاضی</label>
            <textarea id={`application-note-${application._id}`} value={notes[application._id] || ""} onChange={(event) => setNotes((current) => ({ ...current, [application._id]: event.target.value }))} rows={2} maxLength={1000} placeholder="در صورت رد، دلیل را کوتاه توضیح دهید." />
            <div className="admin-review-actions">
              <button className="admin-review-button is-approve" type="button" disabled={busyId === application._id} onClick={() => review(application, "approve")}><CheckIcon aria-hidden="true" /> تأیید نویسندگی</button>
              <button className="admin-review-button is-reject" type="button" disabled={busyId === application._id} onClick={() => review(application, "reject")}><XMarkIcon aria-hidden="true" /> رد درخواست</button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
