import { Router } from "express";
import { create, list, markRead } from "../controllers/conversation.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { conversationIdParamsSchema, createConversationSchema, listConversationsSchema } from "../validators/conversation.validator.js";

const router = Router();
router.use(requireAuth);
router.post("/", validate({ body: createConversationSchema }), create);
router.get("/", validate({ query: listConversationsSchema }), list);
router.put("/:id/read", validate({ params: conversationIdParamsSchema }), markRead);

export default router;
