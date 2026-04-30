import express from "express";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Email API Route
  app.post("/api/send-approval-email", async (req, res) => {
    const { email, userName, pitchName, date, time, amount } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    // Check for SMTP configuration
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
      console.warn("SMTP credentials not found. Email logged to console instead.");
      console.log(`[MOCK EMAIL SENT TO ${email}]`, {
        subject: "Maendeleo Stadium - Booking Approved!",
        body: `Hello ${userName}, your booking for ${pitchName} on ${date} at ${time} has been approved. Total amount: KES ${amount}.`
      });
      return res.json({ success: true, message: "Email logged to console (no SMTP config)" });
    }

    try {
      const transporter = nodemailer.createTransport({
        service: "gmail", // You can change this to your preferred service
        auth: {
          user,
          pass,
        },
      });

      const mailOptions = {
        from: `"Maendeleo Stadium" <${user}>`,
        to: email,
        subject: "Booking Approved - Maendeleo Stadium",
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 24px; overflow: hidden;">
            <div style="background-color: #047857; padding: 40px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 24px;">Booking Approved!</h1>
            </div>
            <div style="padding: 40px; color: #1e293b;">
              <p>Hello <strong>${userName}</strong>,</p>
              <p>Great news! Your reservation at Maendeleo Stadium has been officially approved. Here are your booking details:</p>
              
              <div style="background-color: #f8fafc; padding: 24px; border-radius: 16px; margin: 24px 0;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Pitch</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right;">${pitchName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Date</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right;">${date}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Time</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right;">${time}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Amount</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right; color: #047857;">KES ${amount.toLocaleString()}</td>
                  </tr>
                </table>
              </div>

              <p>Please ensure you bring your booking confirmation (or show this email) when you arrive at the stadium.</p>
              <p>See you on the pitch!</p>
              
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">Maendeleo Stadium OS &bull; Seamless Athletic Management</p>
            </div>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
      res.json({ success: true });
    } catch (error) {
      console.error("Email error:", error);
      res.status(500).json({ error: "Failed to send email" });
    }
  });

  // Admin Notification Route
  app.post("/api/notify-admin-booking", async (req, res) => {
    const { userName, userEmail, pitchName, date, time, bookingReason } = req.body;

    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const adminEmail = process.env.ADMIN_EMAIL || user; // Fallback to SMTP user if no admin email set

    if (!user || !pass) {
      console.log(`[MOCK ADMIN NOTIFICATION] New booking request from ${userName} (${userEmail}) for ${pitchName} on ${date} at ${time}. Reason: ${bookingReason}`);
      return res.json({ success: true, message: "Admin notification logged (no SMTP)" });
    }

    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      });

      const mailOptions = {
        from: `"Stadium System" <${user}>`,
        to: adminEmail,
        subject: "New Booking Request Received",
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 20px; padding: 30px;">
            <h2 style="color: #0f172a; margin-top: 0;">New Booking Request</h2>
            <p>A new pitch reservation request has been submitted and is awaiting approval.</p>
            
            <div style="background-color: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
              <p><strong>User:</strong> ${userName} (${userEmail})</p>
              <p><strong>Pitch:</strong> ${pitchName}</p>
              <p><strong>Schedule:</strong> ${date} at ${time}</p>
              ${bookingReason ? `<p><strong>Purpose:</strong> ${bookingReason}</p>` : ''}
            </div>

            <p>Please log in to the admin dashboard to review and process this request.</p>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
      res.json({ success: true });
    } catch (error) {
      console.error("Admin Notification error:", error);
      res.status(500).json({ error: "Failed to notify admin" });
    }
  });

  // Payment Verification Notification Route
  app.post("/api/notify-admin-payment", async (req, res) => {
    const { userName, userEmail, pitchName, amount, receiptUrl } = req.body;

    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const adminEmail = process.env.ADMIN_EMAIL || user;

    if (!user || !pass) {
      console.log(`[MOCK PAYMENT NOTIFICATION] Receipt uploaded by ${userName} for ${pitchName}. Amount: ${amount}. Receipt: ${receiptUrl}`);
      return res.json({ success: true, message: "Payment notification logged (no SMTP)" });
    }

    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      });

      const mailOptions = {
        from: `"Stadium System" <${user}>`,
        to: adminEmail,
        subject: "Payment Verification Required",
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 20px; padding: 30px;">
            <h2 style="color: #0f172a; margin-top: 0;">Payment Verification Needed</h2>
            <p><strong>${userName}</strong> has uploaded a payment receipt for their booking.</p>
            
            <div style="background-color: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
              <p><strong>Pitch:</strong> ${pitchName}</p>
              <p><strong>Amount:</strong> KES ${amount.toLocaleString()}</p>
              <p><strong>Receipt:</strong> <a href="${receiptUrl}" style="color: #047857; font-weight: bold;">View Receipt Document</a></p>
            </div>

            <p>Please log in to the admin dashboard to verify this payment.</p>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
      res.json({ success: true });
    } catch (error) {
      console.error("Payment Notification error:", error);
      res.status(500).json({ error: "Failed to notify admin" });
    }
  });

  // User Booking Status Notification Route (Pending, Confirmed, Rejected)
  app.post("/api/notify-user-booking-status", async (req, res) => {
    const { email, userName, pitchName, date, time, status, adminNotes } = req.body;

    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
      console.log(`[MOCK USER STATUS NOTIFICATION] Booking ${status} for ${userName}. Pitch: ${pitchName}. Notes: ${adminNotes}`);
      return res.json({ success: true, message: "User status notification logged (no SMTP)" });
    }

    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      });

      let statusColor = "#047857"; // Emerald for confirmed/pending
      let statusLabel = "Received";
      
      if (status === 'approved') {
        statusLabel = "Approved";
      } else if (status === 'rejected') {
        statusLabel = "Rejected";
        statusColor = "#e11d48"; // Rose for rejected
      }

      const mailOptions = {
        from: `"Maendeleo Stadium" <${user}>`,
        to: email,
        subject: `Booking ${statusLabel} - Maendeleo Stadium`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 24px; overflow: hidden;">
            <div style="background-color: ${statusColor}; padding: 40px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 24px;">Booking ${statusLabel}</h1>
            </div>
            <div style="padding: 40px; color: #1e293b;">
              <p>Hello <strong>${userName}</strong>,</p>
              <p>
                ${status === 'pending' ? 'Your booking request has been received and is currently under review.' : ''}
                ${status === 'approved' ? 'Great news! Your reservation has been officially approved.' : ''}
                ${status === 'rejected' ? 'We regret to inform you that your booking request could not be approved at this time.' : ''}
              </p>
              
              <div style="background-color: #f8fafc; padding: 24px; border-radius: 16px; margin: 24px 0;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Pitch</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right;">${pitchName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Date</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right;">${date}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Time</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right;">${time}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Status</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right; color: ${statusColor}; text-transform: uppercase;">${status}</td>
                  </tr>
                </table>
              </div>

              ${adminNotes ? `
              <div style="border-left: 4px solid #e2e8f0; padding-left: 16px; margin: 24px 0;">
                <p style="font-size: 12px; color: #64748b; font-weight: bold; text-transform: uppercase; margin-bottom: 8px;">Admin Notes</p>
                <p style="font-style: italic; color: #475569;">"${adminNotes}"</p>
              </div>
              ` : ''}

              <p>Thank you for using Maendeleo Stadium management system.</p>
              
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">Maendeleo Stadium OS &bull; Professional Pitch Management</p>
            </div>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
      res.json({ success: true });
    } catch (error) {
      console.error("User Status Notification error:", error);
      res.status(500).json({ error: "Failed to notify user" });
    }
  });

  // User Payment Status Notification Route
  app.post("/api/notify-user-payment-status", async (req, res) => {
    const { email, userName, pitchName, amount, status } = req.body;

    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!user || !pass) {
      console.log(`[MOCK USER PAYMENT NOTIFICATION] Payment ${status} for ${userName}. Pitch: ${pitchName}. Amount: ${amount}`);
      return res.json({ success: true, message: "User payment notification logged (no SMTP)" });
    }

    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      });

      const isPaid = status === 'paid';
      const subject = isPaid ? "Payment Verified - Maendeleo Stadium" : "Payment Issue - Maendeleo Stadium";
      
      const mailOptions = {
        from: `"Maendeleo Stadium" <${user}>`,
        to: email,
        subject: subject,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 24px; overflow: hidden;">
            <div style="background-color: ${isPaid ? '#047857' : '#e11d48'}; padding: 40px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 24px;">Payment ${isPaid ? 'Verified' : 'Flagged'}</h1>
            </div>
            <div style="padding: 40px; color: #1e293b;">
              <p>Hello <strong>${userName}</strong>,</p>
              <p>${isPaid 
                ? 'Your payment has been successfully verified! Your booking is now fully confirmed.' 
                : 'There was an issue verifying your payment. Please check your dashboard or contact management for more details.'}</p>
              
              <div style="background-color: #f8fafc; padding: 24px; border-radius: 16px; margin: 24px 0;">
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Pitch</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right;">${pitchName}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Amount</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right;">KES ${amount.toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Status</td>
                    <td style="padding: 8px 0; font-weight: bold; text-align: right; color: ${isPaid ? '#047857' : '#e11d48'};">${status.toUpperCase()}</td>
                  </tr>
                </table>
              </div>

              <p>Thank you for choosing Maendeleo Stadium.</p>
              
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">Maendeleo Stadium OS &bull; Seamless Athletic Management</p>
            </div>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
      res.json({ success: true });
    } catch (error) {
      console.error("User Payment Status Notification error:", error);
      res.status(500).json({ error: "Failed to notify user" });
    }
  });

  // Booking Update Notification Route
  app.post("/api/notify-admin-update", async (req, res) => {
    const { userName, userEmail, pitchName, date, time, bookingReason, oldDetails } = req.body;

    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const adminEmail = process.env.ADMIN_EMAIL || user;

    if (!user || !pass) {
      console.log(`[MOCK UPDATE NOTIFICATION] Booking updated by ${userName} for ${pitchName}. New: ${date} at ${time}. Reason: ${bookingReason}`);
      return res.json({ success: true, message: "Update notification logged (no SMTP)" });
    }

    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      });

      const mailOptions = {
        from: `"Stadium System" <${user}>`,
        to: adminEmail,
        subject: "Booking Request Updated",
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 20px; padding: 30px;">
            <h2 style="color: #0f172a; margin-top: 0;">Booking Updated</h2>
            <p><strong>${userName}</strong> has modified their pending booking request.</p>
            
            <div style="background-color: #f1f5f9; padding: 20px; border-radius: 12px; margin: 20px 0;">
              <p><strong>Old Schedule:</strong> ${oldDetails.date} at ${oldDetails.time} (${oldDetails.pitch})</p>
              <hr style="border: 0; border-top: 1px solid #cbd5e1; margin: 15px 0;" />
              <p><strong>New Pitch:</strong> ${pitchName}</p>
              <p><strong>New Schedule:</strong> ${date} at ${time}</p>
              ${bookingReason ? `<p><strong>Update Purpose:</strong> ${bookingReason}</p>` : ''}
            </div>

            <p>Please log in to the admin dashboard to review the changes.</p>
          </div>
        `,
      };

      await transporter.sendMail(mailOptions);
      res.json({ success: true });
    } catch (error) {
      console.error("Update Notification error:", error);
      res.status(500).json({ error: "Failed to notify admin" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
