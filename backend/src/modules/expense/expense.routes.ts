import { Router } from "express";
import { validateBody } from "../../middleware/validate.middleware";
import * as controller from "./expense.controller";
import { expenseSchema } from "./expense.validation";

const router = Router();

router.get("/", controller.list);
router.post("/", validateBody(expenseSchema), controller.create);
router.put("/:id", validateBody(expenseSchema), controller.update);
router.delete("/:id", controller.remove);

export default router;
