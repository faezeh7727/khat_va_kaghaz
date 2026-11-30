const mongoose = require("mongoose");

const AuthorApplicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    motivation: { type: String, required: true, trim: true, minlength: 30, maxlength: 2000 },
    writingSample: { type: String, required: true, trim: true, minlength: 100, maxlength: 5000 },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
    reviewNote: { type: String, trim: true, maxlength: 1000, default: "" },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

AuthorApplicationSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { status: "pending" } }
);

module.exports = { AuthorApplicationModel: mongoose.model("AuthorApplication", AuthorApplicationSchema) };
