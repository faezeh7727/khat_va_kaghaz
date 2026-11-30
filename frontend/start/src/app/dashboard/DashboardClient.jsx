"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  BookOpenIcon,
  PencilIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "@/context/AuthContext";
import Authservice from "@/services/Authservice";
import ProfileStats from "../profile/_components/ProfileStats";
import DashboardHistory from "./_components/DashboardHistory";
import WeeklyReadingStreak from "./_components/WeeklyReadingStreak";
import RecommendedArticle from "./_components/RecommendedArticle";
import AuthorApplicationCard from "./_components/AuthorApplicationCard";
import AdminDashboardOverview from "./_components/AdminDashboardOverview";

const roleNames = { READER: "خواننده", AUTHOR: "نویسنده", ADMIN: "مدیر" };
const roleDescriptions = {
  READER: "مطالعه‌ها، نوشته‌های ذخیره‌شده و نظرهایت را از اینجا دنبال کن.",
  AUTHOR: "وضعیت نوشته‌ها و بازخوردی که از خوانندگان گرفته‌اند اینجاست.",
  ADMIN: "آمار کلی سایت و دسترسی‌های مدیریتی از این بخش در دسترس است.",
};
export default function DashboardClient() {
  const router = useRouter();
  const { user, status } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (status === "rejected") router.replace("/signin");
  }, [router, status]);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    Authservice.getDashboard()
      .then((data) => { if (active) setDashboard(data); })
      .catch(() => { if (active) setHasError(true); });
    return () => { active = false; };
  }, [user]);

  if (!user) {
    return <main className="profile-page dashboard-page" dir="rtl"><p className="profile-loading" role="status">در حال بارگذاری داشبورد...</p></main>;
  }

  const role = dashboard?.role || user.role || "READER";
  const stats = dashboard?.stats;
  const displayName = user.name || user.username || "کاربر";
  if (role === "ADMIN") {
    return <AdminDashboardOverview stats={stats} isLoading={!dashboard && !hasError} hasError={hasError} />;
  }

  return (
    <main className="profile-page dashboard-page" dir="rtl">
      <section className="dashboard-welcome" aria-labelledby="dashboard-title">
        <div className="dashboard-welcome-copy">
          <div className="dashboard-welcome-labels">
            <span className="dashboard-kicker">حساب کاربری</span>
            <span className="dashboard-role-badge">{roleNames[role] || roleNames.READER}</span>
          </div>
          <h1 id="dashboard-title">داشبورد، <span>{displayName}</span></h1>
          <p>{roleDescriptions[role] || roleDescriptions.READER}</p>
        </div>
        <div className="dashboard-avatar" aria-label={`تصویر پروفایل ${displayName}`}>
          {user.avatarUrl
            ? <Image src={user.avatarUrl} alt="" width={64} height={64} unoptimized />
            : <span>{displayName.trim().charAt(0)}</span>}
        </div>
        <div className="dashboard-welcome-footer">
          <span className="dashboard-email" dir="ltr">{user.email}</span>
          <Link className="dashboard-profile-link" href="/profile">
            مشاهده و ویرایش پروفایل
            <ArrowLeftIcon aria-hidden="true" />
          </Link>
        </div>
      </section>

      <ProfileStats
        role={role}
        stats={stats}
        createdAt={user.createdAt}
        isLoading={!dashboard && !hasError}
        hasError={hasError}
      />

      {role === "AUTHOR" && (
        <nav className="dashboard-author-actions" aria-label="ابزار نویسنده">
          <Link className="dashboard-author-link dashboard-author-link-posts" href="/dashboard/posts">
            <BookOpenIcon aria-hidden="true" />
            <span>نوشته‌های من</span>
            {stats?.posts != null && <span className="dashboard-author-count">{new Intl.NumberFormat("fa-IR").format(stats.posts)}</span>}
          </Link>
          <Link className="dashboard-author-link dashboard-author-link-new" href="/dashboard/posts/new">
            <span>نوشتن مطلب تازه</span>
            <PencilIcon aria-hidden="true" />
          </Link>
        </nav>
      )}

      {role === "READER" && <AuthorApplicationCard />}

      {role !== "ADMIN" && (
        <>
          <WeeklyReadingStreak
            activity={role === "AUTHOR" ? dashboard?.writingActivity || [] : dashboard?.readingActivity || []}
            mode={role === "AUTHOR" ? "writing" : "reading"}
            isLoading={!dashboard && !hasError}
          />

          <DashboardHistory
            role={role}
            stats={stats}
            createdAt={user.createdAt}
            recentReads={dashboard?.recentReads || []}
            isLoading={!dashboard && !hasError}
            hasError={hasError}
          />

          <RecommendedArticle
            recommendation={dashboard?.recommendedPost || null}
            recommendations={dashboard?.recommendedPosts || []}
            interests={user.interests || []}
            isLoading={!dashboard && !hasError}
            hasError={hasError}
          />
        </>
      )}
    </main>
  );
}
