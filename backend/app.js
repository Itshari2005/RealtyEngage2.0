import cors from "cors";
import express from "express";
import morgan from "morgan";

import adminDashboardRoutes from "./routes/adminDashboardRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import enquiryRoutes from "./routes/enquiryRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import maintenanceRoutes from "./routes/maintenanceRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import visitRoutes from "./routes/visitRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import botRoutes from "./routes/botRoutes.js"

const app = express();
// Middlewares
app.use(express.json());
app.use(cors({
  origin: [
    "http://localhost:5173",
    "https://realty-engage-f7v1nmcp3-hari-prashath-m-gs-projects.vercel.app"
  ],
  credentials: true
}));
app.use(morgan("dev"));

// Routes

app.use("/api/admin/dashboard", adminDashboardRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/visits", visitRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/maintenance", maintenanceRoutes);
app.use("/api/users", userRoutes);
app.use("/api/bot", botRoutes);


export default app;
