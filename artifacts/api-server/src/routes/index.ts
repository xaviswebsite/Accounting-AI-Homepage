import { Router, type IRouter } from "express";
import healthRouter from "./health";
import positionsRouter from "./positions";
import capitalItemsRouter from "./capital-items";
import reserveItemsRouter from "./reserve-items";
import computationsRouter from "./computations";
import analyticsRouter from "./analytics";
import aiChatRouter from "./ai-chat";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/positions", positionsRouter);
router.use("/capital-items", capitalItemsRouter);
router.use("/reserve-items", reserveItemsRouter);
router.use("/computations", computationsRouter);
router.use(analyticsRouter);
router.use(aiChatRouter);

export default router;
