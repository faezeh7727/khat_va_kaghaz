const expressAsyncHandler = require("express-async-handler");
const { CommentController } = require("../http/controllers/comment.controller");
const { verifyAccessToken } = require("../http/middlewares/auth.middleware");
const { requireRole } = require("../http/middlewares/authorization.middleware");
const { CommentReportController } = require("../http/controllers/commentReport.controller");
const router = require("express").Router();

router.post(
  "/add",
  verifyAccessToken,
  expressAsyncHandler(CommentController.addNewComment)
);
router.post("/:id/report", verifyAccessToken, expressAsyncHandler(CommentReportController.create));
router.get("/reports/pending", verifyAccessToken, requireRole("ADMIN"), expressAsyncHandler(CommentReportController.listPending));
router.patch("/reports/:reportId", verifyAccessToken, requireRole("ADMIN"), expressAsyncHandler(CommentReportController.review));

router.patch(
  "/update/:id",
  verifyAccessToken,
  requireRole("ADMIN"),
  expressAsyncHandler(CommentController.updateComment)
);
router.get("/list", verifyAccessToken, requireRole("ADMIN"), expressAsyncHandler(CommentController.getAllComments));
router.delete(
  "/remove/:id",
  verifyAccessToken,
  requireRole("ADMIN"),
  expressAsyncHandler(CommentController.removeComment)
);

router.get(
  "/:id",
  verifyAccessToken,
  expressAsyncHandler(CommentController.getOneComment)
);

module.exports = {
  commentRoutes: router,
};
