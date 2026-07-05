const express = require("express");
const cors = require("cors");
const axios = require("axios");
require("dotenv").config(); // קריאת משתני סביבה מהקובץ .env

const app = express();

// הגדרת CORS לאפשר ל-Live Server (צד הלקוח) לתקשר עם שרת ה-Node
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// נתיב ה-API של השרת שלך שמייצר את הטוקן
app.get("/api/get-thtk", async (req, res) => {
  // משיכת נתוני ההזדהות (Credentials) בצד השרת בלבד
  const terminalName =
    process.env.TRANZILA_TERMINAL || "your_test_terminal_name";
  const apiPassword = process.env.TRANZILA_API_PASS || "YOUR_TEST_API_PASSWORD";

  const url = "https://api.tranzila.com/v1/auth/handshake";

  try {
    const response = await axios.post(
      url,
      {
        terminal_name: terminalName,
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiPassword}`,
        },
      },
    );

    // החזרת תשובת ה-API של טרנזילה (הכוללת את ה-thtk) לצד הלקוח
    res.status(200).json(response.data);
  } catch (error) {
    console.error("Error connecting to Tranzila API:", error.message);
    // טיפול בשגיאת תקשורת מול ה-API של טרנזילה
    res.status(500).json({ error: "Failed to generate Handshake token" });
  }
});

app.listen(PORT, () => {
  console.log(`Node.js Backend is running on http://localhost:${PORT}`);
});
