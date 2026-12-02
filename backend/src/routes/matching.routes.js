import { Router } from "express";
import { listMatches } from "../controllers/matching.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { matchingQuerySchema } from "../validators/matching.validator.js";

const router = Router();

router.use(requireAuth);
router.get("/", validate({ query: matchingQuerySchema }), listMatches);

export default router;
