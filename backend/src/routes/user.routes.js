import { Router } from "express";
import { getCurrentUser, getStudentDashboard, getUser, updateCurrentUser } from "../controllers/user.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { currentUserUpdateSchema, userIdParamsSchema } from "../validators/user.validator.js";

const router = Router();

router.use(requireAuth);
router.get("/me", getCurrentUser);
router.get("/me/dashboard", getStudentDashboard);
router.put("/me", validate({ body: currentUserUpdateSchema }), updateCurrentUser);
router.get("/:id", validate({ params: userIdParamsSchema }), getUser);

export default router;
