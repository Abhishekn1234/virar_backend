require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const connectDB = require("./src/config/db");
const paymentRoutes = require("./src/routes/paymentRoutes");
const { paymentWebhook } = require("./src/controllers/paymentController");
const asyncHandler = require("./src/utils/asyncHandler");

const app = express();
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins.length
    ? (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
        callback(new Error("Origin is not allowed by CORS"));
      }
    : true,
}));

app.get("/", (req, res) => {
  res.json({ success: true, message: "Virar Organics API is running" });
});

app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    database: connected ? "connected" : "disconnected",
  });
});

app.post(
  "/api/payments/webhook",
  express.raw({ type: "application/json", limit: "1mb" }),
  asyncHandler(paymentWebhook)
);
app.use(express.json({ limit: "1mb" }));
app.use(
  "/api/uploads",
  express.static(path.join(__dirname, "uploads"), {
    dotfiles: "deny",
    immutable: true,
    maxAge: "1y",
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  })
);

app.use("/api/auth", require("./src/routes/authRoutes"));
app.use("/api/users", require("./src/routes/userRoutes"));
app.use("/api/products", require("./src/routes/productRoutes"));
app.use("/api/orders", require("./src/routes/orderRoutes"));
app.use("/api/leads", require("./src/routes/leadRoutes"));
app.use("/api/payments", paymentRoutes);
app.use("/api/dashboard", require("./src/routes/dashboardRoutes"));

app.use((req, res) => {
  res.status(404).json({ success: false, message: "API route not found" });
});

app.use((error, req, res, next) => {
  console.error(error);
  if (error.name === "MulterError") {
    return res.status(400).json({
      success: false,
      message: error.code === "LIMIT_FILE_SIZE"
        ? "Image must be 5 MB or smaller"
        : "Could not upload image",
    });
  }
  const status = error.status ||
    (error.name === "ValidationError" || error.name === "CastError" ? 400 :
      error.code === 11000 ? 409 : 500);
  res.status(status).json({
    success: false,
    message: status === 500 ? "Internal server error" : error.message,
  });
});

async function start() {
  await connectDB();
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

if (require.main === module) {
  start().catch((error) => {
    console.error("Could not start API:", error.message);
    process.exitCode = 1;
  });
}

module.exports = app;
