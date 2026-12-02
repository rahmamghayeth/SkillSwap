import { Router } from "express";
import { getDashboard, listExchanges, listReports, listUsers, updateReport, updateUser } from "../controllers/admin.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { listAdminExchangesSchema, listReportsSchema, listUsersSchema, reportIdParamsSchema, updateReportSchema, updateUserSchema, userIdParamsSchema } from "../validators/admin.validator.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));
router.get("/dashboard", getDashboard);
router.get("/exchanges", validate({ query: listAdminExchangesSchema }), listExchanges);
router.get("/reports", validate({ query: listReportsSchema }), listReports);
router.put("/reports/:id", validate({ params: reportIdParamsSchema, body: updateReportSchema }), updateReport);
router.get("/users", validate({ query: listUsersSchema }), listUsers);
router.put("/users/:id", validate({ params: userIdParamsSchema, body: updateUserSchema }), updateUser);

export default router;
