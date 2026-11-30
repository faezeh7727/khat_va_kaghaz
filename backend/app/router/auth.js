const { UserAuthController } = require("../http/controllers/auth.controller");
const expressAsyncHandler = require("express-async-handler");
const { verifyAccessToken } = require("../http/middlewares/auth.middleware");
const { uploadFile } = require("../utils/multer");
const { requireRole } = require("../http/middlewares/authorization.middleware");
const { AuthorApplicationController } = require("../http/controllers/authorApplication.controller");
const router = require("express").Router();

router.post("/signup", expressAsyncHandler(UserAuthController.signup));
router.post("/signin", expressAsyncHandler(UserAuthController.signin));
router.get(
  "/refresh-token",
  expressAsyncHandler(UserAuthController.refreshToken)
);

router.patch(
  "/update",
  verifyAccessToken,
  expressAsyncHandler(UserAuthController.updateProfile)
);
router.post(
  "/upload-avatar",
  verifyAccessToken,
  uploadFile.single("avatar"),
  expressAsyncHandler(UserAuthController.updateAvatar)
);
router.delete(
  "/avatar",
  verifyAccessToken,
  expressAsyncHandler(UserAuthController.deleteAvatar)
);
router.get(
  "/profile",
  verifyAccessToken,
  expressAsyncHandler(UserAuthController.getUserProfile)
);
router.get("/dashboard", verifyAccessToken, expressAsyncHandler(UserAuthController.getDashboard));
router.get("/recommendations", verifyAccessToken, expressAsyncHandler(UserAuthController.getRecommendations));
router.get("/comments", verifyAccessToken, expressAsyncHandler(UserAuthController.getMyComments));
router.post("/author-application", verifyAccessToken, expressAsyncHandler(AuthorApplicationController.submit));
router.get("/author-application/mine", verifyAccessToken, expressAsyncHandler(AuthorApplicationController.mine));
router.get("/author-applications", verifyAccessToken, requireRole("ADMIN"), expressAsyncHandler(AuthorApplicationController.listPending));
router.patch("/author-applications/:id", verifyAccessToken, requireRole("ADMIN"), expressAsyncHandler(AuthorApplicationController.review));
router.get(
  "/author-feedback",
  verifyAccessToken,
  requireRole("AUTHOR"),
  expressAsyncHandler(UserAuthController.getAuthorFeedback)
);
router.post(
  "/writing-time",
  verifyAccessToken,
  requireRole("AUTHOR"),
  expressAsyncHandler(UserAuthController.recordWritingTime)
);
router.patch("/:id/role", verifyAccessToken, requireRole("ADMIN"), expressAsyncHandler(UserAuthController.updateUserRole));
router.get(
  "/list",
  verifyAccessToken,
  requireRole("ADMIN"),
  expressAsyncHandler(UserAuthController.getAllUsers)
);
router.post("/logout", expressAsyncHandler(UserAuthController.logout));

module.exports = {
  userAuthRoutes: router,
};
