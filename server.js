const express = require("express");
const cors = require("cors");
const axios = require("axios");
const path = require("path");
const crypto = require("crypto"); // ספריית ההצפנה המובנית של Node.js
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

// הגשת קבצים סטטיים (ה-HTML וה-JS שלך)
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// === נתיב ה-API המשודרג מול טרנזילה (V2) ===
app.get("/api/get-thtk", async (req, res) => {
  const amount = req.query.amount || "100.00";
  const terminalName = process.env.TRANZILA_TERMINAL;
  const appKey = process.env.TRANZILA_APP_KEY;
  const secret = process.env.TRANZILA_API_SECRET;

  // 1. הגדרת פרמטרים לחתימה קריפטוגרפית (לפי דרישות טרנזילה V2)
  // חותמת זמן - שניות מאז 1970
  const time = Math.floor(Date.now() / 1000).toString();
  // מחרוזת אקראית ייחודית לבקשה (40 Bytes -> 80 תווים ב-Hex)
  const nonce = crypto.randomBytes(40).toString("hex");

  // 2. יצירת ה-HMAC-SHA256
  // מפתח ההצפנה בטרנזילה מורכב מהסוד + הזמן + ה-Nonce
  const hmacKey = secret + time + nonce;
  // חתימה על ה-appKey באמצעות מפתח ההצפנה שהרכבנו
  const accessToken = crypto
    .createHmac("sha256", hmacKey)
    .update(appKey)
    .digest("hex");

  // ה-URL של טרנזילה גרסה 2 (נשלח בבקשת POST כ-JSON)
  const url = "https://api.tranzila.com/v2/handshake/create";

  try {
    const response = await axios.post(
      url,
      {
        terminal_name: terminalName,
        sum: parseFloat(amount),
      },
      {
        headers: {
          "Content-Type": "application/json",
          "X-tranzila-api-app-key": appKey,
          "X-tranzila-api-request-time": time,
          "X-tranzila-api-nonce": nonce,
          "X-tranzila-api-access-token": accessToken,
        },
      },
    );

    const responseData = response.data;

    // ב-V2 טרנזילה מחזירה JSON מסודר
    if (responseData && responseData.thtk) {
      res.status(200).json({ thtk: responseData.thtk });
    } else {
      console.error(
        "Unexpected Tranzila V2 response:",
        JSON.stringify(responseData, null, 2),
      );
    }
  } catch (error) {
    // במידה ויש שגיאת הרשאות או חתימה, זה יודפס כאן
    console.error(
      "Tranzila API V2 Error Details:",
      error.response ? error.response.data : error.message,
    );
    res.status(500).json({ error: "Failed to generate Handshake token V2" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Node.js Backend is running securely (V2) on port ${PORT}`);
});
