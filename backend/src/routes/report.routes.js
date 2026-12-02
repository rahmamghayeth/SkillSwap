import { Router } from "express";
import { create } from "../controllers/report.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { createReportSchema } from "../validators/report.validator.js";

const router = Router();

router.post("/", requireAuth, validate({ body: createReportSchema }), create);

export default router;
