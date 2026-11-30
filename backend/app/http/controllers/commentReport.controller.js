const createHttpError = require("http-errors");
const mongoose = require("mongoose");
const { StatusCodes: HttpStatus } = require("http-status-codes");
const { CommentModel } = require("../../models/comment");
const { CommentReportModel } = require("../../models/commentReport");

const reasons = ["spam", "abuse", "misinformation", "privacy", "other"];

class CommentReportController {
  async create(req, res) {
    const { id: commentId } = req.params;
    const { answerId = null, reason, details = "" } = req.body || {};
    if (!mongoose.isValidObjectId(commentId) || (answerId && !mongoose.isValidObjectId(answerId))) {
      throw createHttpError.BadRequest("شناسهٔ دیدگاه معتبر نیست.");
    }
    if (!reasons.includes(reason)) throw createHttpError.BadRequest("دلیل گزارش معتبر نیست.");
    if (String(details).length > 500) throw createHttpError.BadRequest("توضیح گزارش نباید بیش از ۵۰۰ نویسه باشد.");
    const comment = await CommentModel.findById(commentId).populate("post", "status");
    if (!comment || comment.post?.status !== "published") throw createHttpError.NotFound("دیدگاه پیدا نشد.");
    const answer = answerId ? comment.answers.id(answerId) : null;
    if (answerId && !answer) throw createHttpError.NotFound("پاسخ پیدا نشد.");
    const targetUser = answer?.user || comment.user;
    if (String(targetUser) === String(req.user._id)) throw createHttpError.BadRequest("نمی‌توانید محتوای خودتان را گزارش کنید.");
    const duplicate = await CommentReportModel.findOne({
      reporter: req.user._id,
      comment: commentId,
      answer: answerId || null,
    });
    if (duplicate) throw createHttpError.Conflict("این مورد را قبلاً گزارش کرده‌اید.");
    let report;
    try {
      report = await CommentReportModel.create({ reporter: req.user._id, comment: commentId, answer: answerId || null, reason, details: String(details).trim() });
    } catch (error) {
      if (error.code === 11000) throw createHttpError.Conflict("این مورد را قبلاً گزارش کرده‌اید.");
      throw error;
    }
    return res.status(HttpStatus.CREATED).json({ statusCode: HttpStatus.CREATED, data: { report } });
  }

  async listPending(req, res) {
    const reports = await CommentReportModel.find({ status: "pending" })
      .populate("reporter", "name username")
      .populate({ path: "comment", populate: [{ path: "user", select: "name username" }, { path: "post", select: "title slug" }, { path: "answers.user", select: "name username" }] })
      .sort({ createdAt: 1 });
    return res.status(HttpStatus.OK).json({ statusCode: HttpStatus.OK, data: { reports } });
  }

  async review(req, res) {
    const { action, note = "" } = req.body || {};
    if (!["dismiss", "hide", "delete"].includes(action)) throw createHttpError.BadRequest("تصمیم رسیدگی معتبر نیست.");
    if (String(note).length > 1000) throw createHttpError.BadRequest("توضیح بیش از حد طولانی است.");
    const report = await CommentReportModel.findOne({ _id: req.params.reportId, status: "pending" });
    if (!report) throw createHttpError.NotFound("گزارش در انتظار رسیدگی پیدا نشد.");
    const comment = await CommentModel.findById(report.comment);
    if (!comment) {
      report.status = "actioned";
    } else if (action === "hide") {
      if (report.answer) {
        const answer = comment.answers.id(report.answer);
        if (answer) answer.status = 0;
      } else comment.status = 0;
      report.status = "actioned";
      await comment.save();
    } else if (action === "delete") {
      if (report.answer) {
        comment.answers.pull({ _id: report.answer });
        await comment.save();
      } else await CommentModel.deleteOne({ _id: comment._id });
      report.status = "actioned";
    } else report.status = "dismissed";
    report.reviewNote = String(note).trim();
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
    await report.save();
    return res.status(HttpStatus.OK).json({ statusCode: HttpStatus.OK, data: { report } });
  }
}

module.exports = { CommentReportController: new CommentReportController() };
