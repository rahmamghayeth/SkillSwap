import { Router } from "express";
import { listUsers, updateUser } from "../controllers/admin.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { listUsersSchema, updateUserSchema, userIdParamsSchema } from "../validators/admin.validator.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/users", validate({ query: listUsersSchema }), listUsers);
router.put("/users/:id", validate({ params: userIdParamsSchema, body: updateUserSchema }), updateUser);

export default router;
