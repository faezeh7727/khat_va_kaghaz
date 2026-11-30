const mongoose = require("mongoose");

const CommentReportSchema = new mongoose.Schema(
  {
    comment: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", required: true, index: true },
    answer: { type: mongoose.Schema.Types.ObjectId, default: null },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: {
      type: String,
      enum: ["spam", "abuse", "misinformation", "privacy", "other"],
      required: true,
    },
    details: { type: String, trim: true, maxlength: 500, default: "" },
    status: { type: String, enum: ["pending", "dismissed", "actioned"], default: "pending", index: true },
    reviewNote: { type: String, trim: true, maxlength: 1000, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

CommentReportSchema.index({ reporter: 1, comment: 1, answer: 1 }, { unique: true });

module.exports = { CommentReportModel: mongoose.model("CommentReport", CommentReportSchema) };
