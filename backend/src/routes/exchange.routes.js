import { Router } from "express";
import { complete, create, list, update } from "../controllers/exchange.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { completeExchangeParamsSchema, createExchangeSchema, exchangeIdParamsSchema, listExchangesSchema, updateExchangeSchema } from "../validators/exchange.validator.js";

const router = Router();

router.use(requireAuth);
router.post("/", validate({ body: createExchangeSchema }), create);
router.get("/", validate({ query: listExchangesSchema }), list);
router.put("/:id", validate({ params: exchangeIdParamsSchema, body: updateExchangeSchema }), update);
router.put("/:id/complete", validate({ params: completeExchangeParamsSchema }), complete);

export default router;
