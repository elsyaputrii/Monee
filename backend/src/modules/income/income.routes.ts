import { Router } from "express";
import { validateBody } from "../../middleware/validate.middleware";
import * as controller from "./income.controller";
import { incomeSchema } from "./income.validation";

const router = Router();

router.get("/", controller.list);
router.post("/", validateBody(incomeSchema), controller.create);
router.put("/:id", validateBody(incomeSchema), controller.update);
router.delete("/:id", controller.remove);

export default router;
