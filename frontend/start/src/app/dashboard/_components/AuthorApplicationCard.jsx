"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import Authservice from "@/services/Authservice";

const labels = { pending: "در انتظار بررسی", approved: "تأییدشده", rejected: "نیازمند درخواست تازه" };

export default function AuthorApplicationCard() {
  const [application, setApplication] = useState(undefined);
  useEffect(() => {
    let active = true;
    Authservice.getMyAuthorApplication().then((result) => { if (active) setApplication(result); }).catch(() => { if (active) setApplication(null); });
    return () => { active = false; };
  }, []);
  if (application === undefined) return <p className="profile-loading" role="status">در حال بررسی درخواست نویسندگی…</p>;
  return (
    <section className="author-application-entry">
      <span className="author-application-entry-icon"><PencilSquareIcon aria-hidden="true" /></span>
      <div><span className="dashboard-kicker">میز تحریریه</span><h2>دوست دارید در خط و کاغذ بنویسید؟</h2><p>{application ? `وضعیت درخواست شما: ${labels[application.status] || application.status}.` : "نمونه‌ای از نوشته و انگیزه‌تان را برای پیوستن به نویسندگان بفرستید."}</p>{application?.status === "rejected" && application.reviewNote && <small>یادداشت ادمین: {application.reviewNote}</small>}</div>
      {application?.status !== "pending" && application?.status !== "approved" && <Link href="/dashboard/author-application">{application?.status === "rejected" ? "ارسال درخواست تازه" : "درخواست نویسندگی"}<ArrowLeftIcon aria-hidden="true" /></Link>}
    </section>
  );
}
