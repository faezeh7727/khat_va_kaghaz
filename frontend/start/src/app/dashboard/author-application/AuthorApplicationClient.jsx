"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, CheckCircleIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import Authservice from "@/services/Authservice";
import SubmitButtun from "@/ui/SubmitButtun";

export default function AuthorApplicationClient() {
  const router = useRouter();
  const { user, status } = useAuth();
  const [application, setApplication] = useState(undefined);
  const [motivation, setMotivation] = useState("");
  const [writingSample, setWritingSample] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (status === "rejected") router.replace("/signin");
    else if (user?.role === "AUTHOR") router.replace("/dashboard");
  }, [router, status, user]);
  useEffect(() => {
    if (!user || user.role === "AUTHOR") return;
    let active = true;
    Authservice.getMyAuthorApplication().then((result) => { if (active) setApplication(result); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (motivation.trim().length < 30) return setError("دربارهٔ انگیزه‌تان دست‌کم ۳۰ نویسه بنویسید.");
    if (writingSample.trim().length < 100) return setError("نمونه‌نوشته باید دست‌کم ۱۰۰ نویسه باشد.");
    setSaving(true);
    try {
      const created = await Authservice.submitAuthorApplication({ motivation: motivation.trim(), writingSample: writingSample.trim() });
      setApplication(created);
      toast.success("درخواست نویسندگی برای بررسی ارسال شد.");
    } catch (submitError) { setError(submitError.message); }
    finally { setSaving(false); }
  }

  if (!user || status === "pending" || loading) return <main className="profile-page dashboard-page" dir="rtl"><p className="profile-loading" role="status">در حال بارگذاری درخواست…</p></main>;
  if (user.role === "AUTHOR") return null;
  return (
    <main className="profile-page dashboard-page author-application-page" dir="rtl">
      <header className="author-page-heading"><div><span className="dashboard-kicker">پیوستن به تحریریه</span><h1>درخواست نویسندگی</h1><p>از علاقه‌تان به ادبیات و ایده‌ای که می‌خواهید با خوانندگان در میان بگذارید بنویسید.</p></div><Link className="author-back-link" href="/dashboard"><ArrowRightIcon aria-hidden="true" /> بازگشت به داشبورد</Link></header>
      {error && <p className="author-posts-message is-error" role="alert">{error}</p>}
      {application?.status === "pending" ? (
        <section className="author-application-result"><span><CheckCircleIcon aria-hidden="true" /></span><h2>درخواستت به تحریریه رسید</h2><p>پس از بررسی، نتیجه در همین بخش نمایش داده می‌شود.</p><small>ارسال‌شده در {new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(new Date(application.createdAt))}</small></section>
      ) : (
        <form className="author-application-form" onSubmit={submit}>
          <div className="author-application-form-heading"><PencilSquareIcon aria-hidden="true" /><div><h2>{application?.status === "rejected" ? "ارسال درخواست تازه" : "صدای نوشتاری‌ات را معرفی کن"}</h2><p>درخواست و نمونه‌نوشته فقط برای بررسی تحریریه استفاده می‌شوند.</p></div></div>
          {application?.status === "rejected" && application.reviewNote && <aside className="review-feedback-note"><strong>یادداشت ادمین</strong><p>{application.reviewNote}</p></aside>}
          <label htmlFor="writer-motivation">چرا می‌خواهید نویسندهٔ خط و کاغذ شوید؟</label>
          <textarea id="writer-motivation" value={motivation} onChange={(event) => setMotivation(event.target.value)} minLength={30} maxLength={2000} rows={5} required aria-describedby="writer-motivation-help" />
          <small id="writer-motivation-help">بین ۳۰ تا ۲۰۰۰ نویسه</small>
          <label htmlFor="writer-sample">نمونه‌نوشته</label>
          <textarea id="writer-sample" value={writingSample} onChange={(event) => setWritingSample(event.target.value)} minLength={100} maxLength={5000} rows={10} required aria-describedby="writer-sample-help" />
          <small id="writer-sample-help">متنی از نوشتهٔ خودتان، بین ۱۰۰ تا ۵۰۰۰ نویسه</small>
          <footer><span>درخواست پس از بررسی ادمین نتیجه می‌گیرد.</span><SubmitButtun className="author-action-button" pending={saving}>{saving ? "در حال ارسال…" : "ارسال درخواست"}</SubmitButtun></footer>
        </form>
      )}
    </main>
  );
}
