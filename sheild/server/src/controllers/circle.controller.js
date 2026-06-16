import { query } from "../config/db.js";

/**
 * Get trusted circle contacts
 */
export async function getCircle(req, res) {
  try {
    const { rows } = await query(
      `SELECT * FROM trusted_circle WHERE user_id = $1 ORDER BY priority, created_at`,
      [req.user.id]
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

/**
 * Add contact to trusted circle
 */
export async function addContact(req, res) {
  try {
    const { contactName, contactPhone, contactEmail, relation, priority } = req.body;

    if (!contactName || !contactPhone) {
      return res.status(400).json({ error: "Name and phone required" });
    }

    const { rows } = await query(
      `INSERT INTO trusted_circle (user_id, contact_name, contact_phone, contact_email, relation, priority)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [req.user.id, contactName, contactPhone, contactEmail || null, relation, priority || 1]
    );

    res.status(201).json(rows[0]);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

/**
 * Update contact
 */
export async function updateContact(req, res) {
  try {
    const { contactName, contactPhone, contactEmail, relation, priority } = req.body;
    const { rows } = await query(
      `UPDATE trusted_circle 
       SET contact_name=$1, contact_phone=$2, contact_email=$3, relation=$4, priority=$5
       WHERE id=$6 AND user_id=$7
       RETURNING *`,
      [contactName, contactPhone, contactEmail, relation, priority, req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Contact not found" });
    }

    res.json(rows[0]);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

/**
 * Delete contact from circle
 */
export async function deleteContact(req, res) {
  try {
    const { rows } = await query(
      `DELETE FROM trusted_circle WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: "Contact not found" });
    }

    res.json({ message: "✅ Contact deleted", deletedId: rows[0].id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}

export default { getCircle, addContact, updateContact, deleteContact };
