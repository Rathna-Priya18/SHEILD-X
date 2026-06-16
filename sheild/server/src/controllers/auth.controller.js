import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { query } from "../config/db.js";
import dotenv from "dotenv";

dotenv.config();

/**
 * User Registration
 */
export async function register(req, res) {
  try {
    const { name, phone, email, password, bloodGroup, voiceCodeword } = req.body;

    // Validation
    if (!name || !phone || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    // Hash password
    const hash = await bcrypt.hash(password, 10);

    // Insert user
    const { rows } = await query(
      `INSERT INTO users (name, phone, email, password_hash, blood_group, voice_codeword)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, phone, email, blood_group, created_at`,
      [name, phone, email || null, hash, bloodGroup || null, voiceCodeword || null]
    );

    const user = rows[0];
    const token = jwt.sign({ id: user.id, phone: user.phone }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.status(201).json({
      user,
      token,
      message: "✅ Registration successful",
    });
  } catch (e) {
    if (e.constraint === "users_phone_key") {
      return res.status(409).json({ error: "Phone number already registered" });
    }
    if (e.constraint === "users_email_key") {
      return res.status(409).json({ error: "Email already registered" });
    }
    res.status(400).json({ error: e.message });
  }
}

/**
 * User Login
 */
export async function login(req, res) {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({ error: "Phone and password required" });
    }

    const { rows } = await query(`SELECT * FROM users WHERE phone = $1`, [phone]);
    if (!rows[0]) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user.id, phone: user.phone },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        blood_group: user.blood_group,
      },
      token,
    });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

/**
 * Get current user profile
 */
export async function getProfile(req, res) {
  try {
    const { rows } = await query(`SELECT id, name, phone, email, blood_group, photo_url, created_at FROM users WHERE id = $1`, [req.user.id]);
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

/**
 * Update user profile
 */
export async function updateProfile(req, res) {
  try {
    const { name, email, bloodGroup, voiceCodeword } = req.body;
    const { rows } = await query(
      `UPDATE users SET name=$1, email=$2, blood_group=$3, voice_codeword=$4, updated_at=now()
       WHERE id=$5
       RETURNING id, name, phone, email, blood_group`,
      [name, email, bloodGroup, voiceCodeword, req.user.id]
    );
    res.json(rows[0]);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

/**
 * Logout (token invalidation handled by client)
 */
export async function logout(req, res) {
  res.json({ message: "✅ Logged out" });
}

export default { register, login, getProfile, updateProfile, logout };
