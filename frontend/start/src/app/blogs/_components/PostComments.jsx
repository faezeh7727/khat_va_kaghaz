"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { ChatBubbleLeftEllipsisIcon, FlagIcon } from "@heroicons/react/24/outline";
import Modal from "@/ui/Modal";
import SubmitButtun from "@/ui/SubmitButtun";
import CommentReportService from "@/services/CommentReportService";
import { useAuth } from "@/context/AuthContext";
import numberFormatter from "@/utils/numberformater";
import { submitCommentAction } from "../_actions/commentactions";

const initialFormState = { success: false, message: "" };

function CommentDialog({ postId, slug, parentComment, onClose, onSuccess }) {
  const [state, formAction, pending] = useActionState(submitCommentAction, initialFormState);
  const isReply = Boolean(parentComment);

  useEffect(() => {
    if (state.success) onSuccess(state.message);
  }, [onSuccess, state.message, state.success]);

  return (
    <Modal
      title={isReply ? "پاسخ به دیدگاه" : "ثبت دیدگاه جدید"}
      eyebrow="گفت‌وگو دربارهٔ نوشته"
      description={isReply ? `در پاسخ به ${parentComment.user?.name || "کاربر"}` : "نظر و تجربه‌تان را دربارهٔ این نوشته بنویسید."}
      onClose={onClose}
      closeDisabled={pending}
      size="sm"
      className="comment-dialog"
    >
      <form action={formAction} className="reading-comment-form comment-modal-form">
        <input type="hidden" name="postId" value={postId} />
        <input type="hidden" name="slug" value={slug} />
        {parentComment && <input type="hidden" name="parentId" value={parentComment._id} />}
        <label className="reading-comment-label" htmlFor="comment-modal-text">
          {isReply ? "متن پاسخ" : "متن دیدگاه"}
        </label>
        <textarea
          id="comment-modal-text"
          className="reading-comment-input"
          name="text"
          placeholder={isReply ? "پاسخ خود را بنویسید…" : "دیدگاه خود را بنویسید…"}
          minLength={10}
          maxLength={2000}
          rows={5}
          required
          autoFocus
        />
        <div className="reading-comment-form-footer">
          <span className="reading-comment-note">
            <ChatBubbleLeftEllipsisIcon aria-hidden="true" />
            حداقل ۱۰ و حداکثر ۲۰۰۰ نویسه
          </span>
          <SubmitButtun className="reading-comment-submit" pending={pending}>
            {pending ? "در حال ثبت…" : isReply ? "ثبت پاسخ" : "ثبت دیدگاه"}
          </SubmitButtun>
        </div>
        {state.message && !state.success && <p className="comment-form-error" role="alert">{state.message}</p>}
      </form>
    </Modal>
  );
}

function CommentReportDialog({ target, onClose }) {
  const { user } = useAuth();
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await CommentReportService.report(target.commentId, { answerId: target.answerId || undefined, reason, details });
      toast.success("گزارش برای بررسی ارسال شد.");
      onClose();
    } catch (reportError) { setError(reportError.message); }
    finally { setSaving(false); }
  }
  return (
    <Modal title="گزارش دیدگاه" eyebrow="رسیدگی به گفت‌وگو" description="دلیل گزارش را انتخاب کنید تا تحریریه بتواند آن را بررسی کند." onClose={onClose} closeDisabled={saving} size="sm" className="comment-report-dialog">
      {!user ? <p className="comment-report-signin">برای فرستادن گزارش، ابتدا <Link href="/signin">وارد حساب کاربری‌تان شوید</Link>.</p> : (
      <form className="comment-report-form" onSubmit={submit}>
        <label htmlFor="comment-report-reason">دلیل گزارش</label>
        <select id="comment-report-reason" value={reason} onChange={(event) => setReason(event.target.value)}>
          <option value="spam">هرزنامه یا تبلیغ</option><option value="abuse">توهین یا آزار</option><option value="misinformation">اطلاعات نادرست</option><option value="privacy">نقض حریم خصوصی</option><option value="other">دلیل دیگر</option>
        </select>
        <label htmlFor="comment-report-details">توضیح کوتاه، اختیاری</label>
        <textarea id="comment-report-details" value={details} onChange={(event) => setDetails(event.target.value)} rows={3} maxLength={500} />
        {error && <p className="comment-form-error" role="alert">{error}</p>}
        <SubmitButtun className="reading-comment-submit" pending={saving}>{saving ? "در حال ارسال…" : "ارسال گزارش"}</SubmitButtun>
      </form>
      )}
    </Modal>
  );
}

export default function PostComments({ postId, slug, comments = [], commentsCount = 0, postTitle }) {
  const router = useRouter();
  const [dialog, setDialog] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);

  const handleSuccess = useCallback((message) => {
    setDialog(null);
    router.refresh();
    if (message) toast.success(message);
  }, [router]);

  return (
    <section id="comments" className="post-comments reading-article-comments" aria-labelledby="post-comments-title">
      <div className="post-comments-heading">
        <h2 id="post-comments-title">دیدگاه‌ها <span>({numberFormatter(commentsCount)})</span></h2>
        <button type="button" className="post-comment-new-button" onClick={() => setDialog({ parentComment: null })}>
          ثبت دیدگاه جدید
        </button>
      </div>

      {comments.length ? (
        <ol className="post-comments-list">
          {comments.map((comment) => (
            <li key={comment._id} className="post-comment">
              <div className="post-comment-meta">
                <strong>{comment.user?.name || "کاربر"}</strong>
                {comment.createdAt && <time>{comment.createdAt}</time>}
              </div>
              <p>{comment.content?.text}</p>
              {comment.openToComment !== false && (
                <button type="button" className="post-comment-reply-button" onClick={() => setDialog({ parentComment: comment })}>
                  پاسخ به دیدگاه
                </button>
              )}
              <button type="button" className="post-comment-report-button" onClick={() => setReportTarget({ commentId: comment._id })}><FlagIcon aria-hidden="true" />گزارش</button>
              {comment.answers?.length > 0 && (
                <ol className="post-comment-answers">
                  {comment.answers.map((answer) => (
                    <li key={answer._id} className="post-comment-answer">
                      <div className="post-comment-meta">
                        <strong>{answer.user?.name || "کاربر"}</strong>
                        {answer.createdAt && <time>{answer.createdAt}</time>}
                      </div>
                      <p>{answer.content?.text}</p>
                      <button type="button" className="post-comment-report-button" onClick={() => setReportTarget({ commentId: comment._id, answerId: answer._id })}><FlagIcon aria-hidden="true" />گزارش</button>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <div className="post-comments-empty">
          <span className="post-comments-empty-icon" aria-hidden="true">
            <ChatBubbleLeftEllipsisIcon />
          </span>
          <strong>هنوز دیدگاهی برای این نوشته ثبت نشده است.</strong>
          <span>شما اولین نفری باشید که تجربه یا نظر خود دربارهٔ خوانش «{postTitle}» را به اشتراک می‌گذارد.</span>
        </div>
      )}

      {dialog && (
        <CommentDialog
          key={dialog.parentComment?._id || "new-comment"}
          postId={postId}
          slug={slug}
          parentComment={dialog.parentComment}
          onClose={() => setDialog(null)}
          onSuccess={handleSuccess}
        />
      )}
      {reportTarget && <CommentReportDialog target={reportTarget} onClose={() => setReportTarget(null)} />}
    </section>
  );
}
