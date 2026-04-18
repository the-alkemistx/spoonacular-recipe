const express = require("express");
const { query } = require("../config/db");
const { env } = require("../config/env");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    if (env.nodeEnv !== 'test') {
      await query("SELECT 1 AS healthy");
    }
    res.json({
      status: "ok",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

