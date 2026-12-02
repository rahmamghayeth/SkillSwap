import { Router } from "express";
import { createSkill, deleteSkill, getSkill, listCategories, listSkills, updateSkill } from "../controllers/skill.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.middleware.js";
import { createSkillSchema, listSkillsSchema, skillIdParamsSchema, updateSkillSchema } from "../validators/skill.validator.js";

const router = Router();

router.use(requireAuth);
router.get("/categories", listCategories);
router.post("/", validate({ body: createSkillSchema }), createSkill);
router.get("/", validate({ query: listSkillsSchema }), listSkills);
router.get("/:id", validate({ params: skillIdParamsSchema }), getSkill);
router.put("/:id", validate({ params: skillIdParamsSchema, body: updateSkillSchema }), updateSkill);
router.delete("/:id", validate({ params: skillIdParamsSchema }), deleteSkill);

export default router;
