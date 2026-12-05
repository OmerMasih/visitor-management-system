import express from "express";
import mongoose from "mongoose";
import AuditLog from "../models/AuditLog.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// GET all audit logs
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

// DELETE one audit log (admin only)
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid audit log ID.",
      });
    }

    const deletedLog = await AuditLog.findById(id);

    if (!deletedLog) {
      return res.status(404).json({
        success: false,
        message: "Audit log not found.",
      });
    }

    await deletedLog.deleteOne();

    // Record who deleted the audit log
    // Record deletion, except when deleting another deletion record
    if (deletedLog.action !== "AUDIT_LOG_DELETED") {
      try {
        await AuditLog.create({
          userId: req.user.id,
          username: req.user.username,
          role: req.user.role,
          action: "AUDIT_LOG_DELETED",
          description: `Deleted an audit log for ${deletedLog.username}. Original action: ${deletedLog.action}.`,
          targetId: deletedLog._id,
          targetType: "AuditLog",
        });
      } catch (auditError) {
        console.error("Log deletion audit error:", auditError);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Audit log deleted successfully.",
    });
  } catch (error) {
    console.error("Delete audit log error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete audit log.",
    });
  }
});

export default router;
