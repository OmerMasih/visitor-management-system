import express from "express";
import AuditLog from "../models/AuditLog.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", authMiddleware, async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.status(200).json({
      success: true,
      count: logs.length,
      logs,
    });
  } catch (error) {
    console.error("Fetch audit logs error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to retrieve audit logs.",
    });
  }
});

export default router;
