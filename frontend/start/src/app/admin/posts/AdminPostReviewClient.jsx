"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { BookOpenIcon, CheckIcon, ClockIcon, PencilSquareIcon, XMarkIcon } from "@heroicons/react/24/outline";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import PostEditorService from "@/services/PostEditorService";
import AdminNav from "../_components/AdminNav";

const dateFormat = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });

export default function AdminPostReviewClient() {
  const router = useRouter();
  const { user, status } = useAuth();
  const [posts, setPosts] = useState([]);
  const [notes, setNotes] = useState({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "rejected") router.replace("/signin");
    else if (user && user.role !== "ADMIN") router.replace("/profile");
  }, [router, status, user]);

  useEffect(() => {
    if (user?.role !== "ADMIN") return;
    let active = true;
    PostEditorService.getPendingReview().then((result) => { if (active) setPosts(result); })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  async function review(post, action) {
    const note = notes[post._id] || "";
    if (action !== "approve" && note.trim().length < 3) {
      toast.error("برای درخواست اصلاح یا رد، توضیح کوتاهی بنویسید.");
      return;
    }
    setBusyId(post._id);
    try {
      await PostEditorService.reviewPost(post._id, action, note);
      setPosts((current) => current.filter((item) => item._id !== post._id));
      toast.success(action === "approve" ? "نوشته منتشر شد." : action === "request_changes" ? "درخواست اصلاح برای نویسنده ثبت شد." : "نوشته رد شد.");
    } catch (reviewError) {
      toast.error(reviewError.message);
    } finally {
      setBusyId("");
    }
  }

  if (status === "pending" || !user || user.role !== "ADMIN") return <main className="profile-page" dir="rtl"><p className="profile-loading" role="status">در حال بررسی دسترسی…</p></main>;

  return (
    <main className="profile-page dashboard-page admin-review-page" dir="rtl">
      <AdminNav active="/admin/posts" />
      <header className="admin-review-heading"><span className="dashboard-kicker">میز تحریریه</span><h1>بررسی نوشته‌ها</h1><p>متن و مشخصات نوشته را بخوانید و نتیجه را همراه با توضیح ثبت کنید.</p></header>
      {error && <p className="author-posts-message is-error" role="alert">{error}</p>}
      {loading && <p className="profile-loading" role="status">در حال دریافت نوشته‌ها…</p>}
      {!loading && !error && posts.length === 0 && <section className="admin-review-empty"><BookOpenIcon aria-hidden="true" /><h2>صف بررسی خالی است</h2><p>نوشتهٔ تازه‌ای برای بررسی نرسیده است.</p></section>}
      <div className="admin-review-list">
        {posts.map((post) => {
          const content = post.pendingRevision || post;
          return (
            <article className="admin-review-item" key={post._id}>
              <div className="admin-review-item-meta">
                <span><PencilSquareIcon aria-hidden="true" />{post.author?.name || "نویسنده"}</span>
                <span><BookOpenIcon aria-hidden="true" />{content.categoryTitle || content.category?.title || post.category?.title || "بدون دسته‌بندی"}</span>
                <time dateTime={post.submittedAt || post.updatedAt}><ClockIcon aria-hidden="true" />{dateFormat.format(new Date(post.submittedAt || post.updatedAt))}</time>
              </div>
              <h2>{content.title || "بدون عنوان"}</h2>
              <p className="admin-review-summary">{content.briefText}</p>
              {(content.coverImageUrl?.light || post.coverImageUrl?.light) && <Image className="admin-review-cover" src={content.coverImageUrl?.light || post.coverImageUrl.light} alt={`تصویر کاور ${content.title || "نوشته"}`} width={960} height={540} unoptimized />}
              {content.quote && <blockquote>{content.quote}</blockquote>}
              <details className="admin-review-article-text"><summary>خواندن متن کامل</summary><div>{content.text}</div></details>
              <label className="admin-review-note-label" htmlFor={`post-note-${post._id}`}>توضیح برای نویسنده</label>
              <textarea id={`post-note-${post._id}`} value={notes[post._id] || ""} onChange={(event) => setNotes((current) => ({ ...current, [post._id]: event.target.value }))} rows={3} maxLength={2000} placeholder="برای درخواست اصلاح یا رد، نکته‌های لازم را بنویسید." />
              <div className="admin-review-actions">
                <button className="admin-review-button is-approve" type="button" disabled={busyId === post._id} onClick={() => review(post, "approve")}><CheckIcon aria-hidden="true" /> انتشار</button>
                <button className="admin-review-button is-revision" type="button" disabled={busyId === post._id} onClick={() => review(post, "request_changes")}><PencilSquareIcon aria-hidden="true" /> درخواست اصلاح</button>
                <button className="admin-review-button is-reject" type="button" disabled={busyId === post._id} onClick={() => review(post, "reject")}><XMarkIcon aria-hidden="true" /> رد نوشته</button>
              </div>
            </article>
          );
        })}
      </div>
    </main>
  );
}
