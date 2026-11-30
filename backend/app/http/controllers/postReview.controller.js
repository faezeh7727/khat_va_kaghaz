const createHttpError = require("http-errors");
const path = require("path");
const mongoose = require("mongoose");
const { StatusCodes: HttpStatus } = require("http-status-codes");
const { PostModel } = require("../../models/post");
const { CategoryModel } = require("../../models/category");
const { validateAddNewPost } = require("../validators/post/post.schema");

const editableFields = ["title", "slug", "briefText", "keyPoint", "quote", "type", "category", "tags", "text", "readingTime", "related"];

function parseJSON(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return value; }
}

function normalizeCoverImage(body, existingCover) {
  const input = parseJSON(body.coverImage, undefined);
  if (input) return input;
  if (body.fileUploadPath && body.filename) {
    const upload = path.join(body.fileUploadPath, body.filename).replace(/\\/g, "/");
    return { light: upload, dark: upload };
  }
  return existingCover;
}

function coverUrls(image) {
  const toUrl = (value) => {
    if (!value) return null;
    if (/^https?:\/\//i.test(value) || value.startsWith("/")) return value;
    return `${process.env.SERVER_URL}/${value}`;
  };
  if (!image) return null;
  if (typeof image === "string") {
    const url = toUrl(image);
    return { light: url, dark: url };
  }
  return { light: toUrl(image.light), dark: toUrl(image.dark) };
}

class PostReviewController {
  async submitForReview(req, res) {
    const post = await PostModel.findById(req.params.id);
    if (!post) throw createHttpError.NotFound("نوشته پیدا نشد.");
    if (req.user.role !== "ADMIN" && String(post.author) !== String(req.user._id)) {
      throw createHttpError.Forbidden("فقط نویسنده می‌تواند نوشتهٔ خودش را ویرایش کند.");
    }

    const base = post.status === "published" ? (post.pendingRevision || post.toObject()) : post.toObject();
    const data = {};
    for (const field of editableFields) {
      if (req.body[field] === undefined) continue;
      data[field] = ["tags", "related"].includes(field)
        ? parseJSON(req.body[field], req.body[field])
        : req.body[field];
    }
    const coverImage = normalizeCoverImage(req.body, base.coverImage || post.coverImage);
    const requestedStatus = req.body.status || "pending_review";
    if (!["draft", "pending_review", "published"].includes(requestedStatus)) {
      throw createHttpError.BadRequest("وضعیت نوشته معتبر نیست.");
    }
    const status = requestedStatus === "draft" ? "draft" : "pending_review";
    const values = { ...base, ...data, coverImage };
    if (status === "draft" && !values.slug) values.slug = `draft-${new mongoose.Types.ObjectId()}`;
    const normalized = {
      title: values.title || "",
      slug: values.slug || "",
      category: String(values.category?._id || values.category || ""),
      briefText: values.briefText || "",
      keyPoint: values.keyPoint || "",
      quote: values.quote || "",
      text: values.text || "",
      coverImage,
      readingTime: values.readingTime,
      type: values.type || "free",
      tags: Array.isArray(values.tags) ? values.tags.map(String) : values.tags,
      related: Array.isArray(values.related) ? values.related.map((item) => String(item?._id || item)) : values.related,
      status,
    };
    await validateAddNewPost(normalized);
    const slugConflict = await PostModel.exists({ slug: normalized.slug, _id: { $ne: post._id } });
    if (slugConflict) throw createHttpError.Conflict("این نشانی قبلاً برای نوشتهٔ دیگری استفاده شده است.");
    const revision = Object.fromEntries([...editableFields, "coverImage"].map((field) => [field, normalized[field]]));
    if (post.status === "published") {
      post.pendingRevision = revision;
      post.reviewStatus = status === "pending_review" ? "pending_review" : "none";
      if (status === "pending_review") post.submittedAt = new Date();
    } else {
      Object.assign(post, revision);
      post.status = status;
      post.reviewStatus = "none";
      if (status === "pending_review") post.submittedAt = new Date();
    }
    await post.save();
    return res.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      data: { post, message: status === "pending_review" ? "نوشته برای بررسی ارسال شد." : "پیش‌نویس ذخیره شد." },
    });
  }

  async listPending(req, res) {
    const posts = await PostModel.find({ $or: [{ status: "pending_review" }, { reviewStatus: "pending_review" }] })
      .populate("author", "name email avatar")
      .populate("category", "title slug")
      .sort({ submittedAt: 1, updatedAt: 1 });
    const pendingCategoryIds = posts.map((post) => post.pendingRevision?.category).filter(Boolean);
    const pendingCategories = pendingCategoryIds.length
      ? await CategoryModel.find({ _id: { $in: pendingCategoryIds } }, { title: 1, slug: 1 }).lean()
      : [];
    const categoryById = new Map(pendingCategories.map((category) => [String(category._id), category]));
    for (const post of posts) {
      if (post.pendingRevision?.category) {
        post.pendingRevision.categoryTitle = categoryById.get(String(post.pendingRevision.category))?.title || "دسته‌بندی حذف‌شده";
      }
      if (post.pendingRevision) post.pendingRevision.coverImageUrl = coverUrls(post.pendingRevision.coverImage);
    }
    return res.status(HttpStatus.OK).json({ statusCode: HttpStatus.OK, data: { posts } });
  }

  async review(req, res) {
    const { action, note = "" } = req.body || {};
    if (!["approve", "request_changes", "reject"].includes(action)) throw createHttpError.BadRequest("تصمیم بررسی معتبر نیست.");
    if (action !== "approve" && String(note).trim().length < 3) throw createHttpError.BadRequest("برای این تصمیم، توضیحی کوتاه بنویسید.");
    if (String(note).length > 2000) throw createHttpError.BadRequest("توضیح بررسی بیش از حد طولانی است.");
    const post = await PostModel.findById(req.params.id);
    if (!post) throw createHttpError.NotFound("نوشته پیدا نشد.");
    if (post.status !== "pending_review" && post.reviewStatus !== "pending_review") throw createHttpError.Conflict("این نوشته دیگر در صف بررسی نیست.");
    const isRevision = post.status === "published" && post.pendingRevision;
    post.reviewNote = String(note).trim();
    post.reviewedBy = req.user._id;
    post.reviewedAt = new Date();
    if (action === "approve") {
      if (isRevision) Object.assign(post, post.pendingRevision);
      post.status = "published";
      post.reviewStatus = "none";
      post.pendingRevision = null;
      post.reviewNote = "";
    } else if (action === "request_changes") {
      if (isRevision) post.reviewStatus = "changes_requested";
      else post.status = "changes_requested";
    } else if (isRevision) post.reviewStatus = "rejected";
    else post.status = "rejected";
    await post.save();
    return res.status(HttpStatus.OK).json({ statusCode: HttpStatus.OK, data: { post } });
  }
}

module.exports = { PostReviewController: new PostReviewController() };
