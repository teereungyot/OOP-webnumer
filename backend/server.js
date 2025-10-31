const express = require("express");
const cors = require("cors");
const mysql = require("mysql2/promise");

const app = express();
const PORT = 4000;

// --- Database Config ---
const db = mysql.createPool({
  host: "localhost",   
  user: "root",        
  password: "",        
  database: "db_numer" 
});

// เปิดใช้งาน CORS + JSON
app.use(cors());
app.use(express.json());


app.get("/api/bisection", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM bisection ORDER BY RAND() LIMIT 1");
    if (rows.length === 0) {
      return res.status(404).json({ message: "ไม่พบข้อมูลในตาราง bisection" });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error("❌ Database error:", err);
    res.status(500).json({ error: "เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล" });
  }
});


// Route ตรวจสอบเซิร์ฟเวอร์ ---
app.get("/", (req, res) => {
  res.send("✅ Node.js Server Running (GET /api/bisection)");
});

// Start Server ---
app.listen(PORT, () => {
  console.log(`🚀 Server started on http://localhost:${PORT}`);
});