const createHttpError = require("http-errors");
const { StatusCodes: HttpStatus } = require("http-status-codes");
const { AuthorApplicationModel } = require("../../models/authorApplication");
const { UserModel } = require("../../models/user");

class AuthorApplicationController {
  async submit(req, res) {
    if (req.user.role === "AUTHOR") throw createHttpError.Conflict("حساب شما در حال حاضر دسترسی نویسندگی دارد.");
    const motivation = String(req.body?.motivation || "").trim();
    const writingSample = String(req.body?.writingSample || "").trim();
    if (motivation.length < 30 || motivation.length > 2000) throw createHttpError.BadRequest("توضیح درخواست باید بین ۳۰ تا ۲۰۰۰ نویسه باشد.");
    if (writingSample.length < 100 || writingSample.length > 5000) throw createHttpError.BadRequest("نمونه‌نوشته باید بین ۱۰۰ تا ۵۰۰۰ نویسه باشد.");
    const existing = await AuthorApplicationModel.findOne({ user: req.user._id, status: "pending" });
    if (existing) throw createHttpError.Conflict("یک درخواست نویسندگی در حال بررسی دارید.");
    let application;
    try {
      application = await AuthorApplicationModel.create({ user: req.user._id, motivation, writingSample });
    } catch (error) {
      if (error.code === 11000) throw createHttpError.Conflict("یک درخواست نویسندگی در حال بررسی دارید.");
      throw error;
    }
    return res.status(HttpStatus.CREATED).json({ statusCode: HttpStatus.CREATED, data: { application } });
  }

  async mine(req, res) {
    const application = await AuthorApplicationModel.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    return res.status(HttpStatus.OK).json({ statusCode: HttpStatus.OK, data: { application } });
  }

  async listPending(req, res) {
    const applications = await AuthorApplicationModel.find({ status: "pending" })
      .populate("user", "name email username avatar biography createdAt")
      .sort({ createdAt: 1 });
    return res.status(HttpStatus.OK).json({ statusCode: HttpStatus.OK, data: { applications } });
  }

  async review(req, res) {
    const { action, note = "" } = req.body || {};
    if (!["approve", "reject"].includes(action)) throw createHttpError.BadRequest("تصمیم درخواست معتبر نیست.");
    if (action === "reject" && String(note).trim().length < 3) throw createHttpError.BadRequest("برای رد درخواست، توضیحی بنویسید.");
    if (String(note).length > 1000) throw createHttpError.BadRequest("توضیح بیش از حد طولانی است.");
    const application = await AuthorApplicationModel.findOne({ _id: req.params.id, status: "pending" });
    if (!application) throw createHttpError.NotFound("درخواست در انتظار بررسی پیدا نشد.");
    if (action === "approve") {
      const user = await UserModel.findByIdAndUpdate(application.user, { $set: { role: "AUTHOR" } }, { new: true });
      if (!user) throw createHttpError.NotFound("کاربر درخواست‌دهنده پیدا نشد.");
      application.status = "approved";
    } else application.status = "rejected";
    application.reviewNote = String(note).trim();
    application.reviewedBy = req.user._id;
    application.reviewedAt = new Date();
    await application.save();
    return res.status(HttpStatus.OK).json({ statusCode: HttpStatus.OK, data: { application } });
  }
}

module.exports = { AuthorApplicationController: new AuthorApplicationController() };
