import twilio from "twilio";
import dotenv from "dotenv";

dotenv.config();

const twilioSid = process.env.TWILIO_SID;
const twilioAuth = process.env.TWILIO_AUTH;
let client = null;

function isValidTwilioSid(sid) {
  return typeof sid === "string" && /^AC[0-9a-fA-F]{32}$/.test(sid);
}

if (isValidTwilioSid(twilioSid) && twilioAuth) {
  client = twilio(twilioSid, twilioAuth);
} else {
  if (twilioSid || twilioAuth) {
    console.warn(
      "⚠️ Twilio client not initialized because credentials are invalid or placeholder values.",
      { TWILIO_SID: twilioSid, TWILIO_AUTH: twilioAuth ? "***" : undefined }
    );
  } else {
    console.log("ℹ️ Twilio client not initialized because no credentials were provided.");
  }
}

/**
 * Send SMS to trusted circle with SOS details
 */
export async function notifyCircle(contacts, message, sosId) {
  const results = [];
  for (const contact of contacts) {
    try {
      if (client) {
        await client.messages.create({
          body: message,
          from: process.env.TWILIO_PHONE,
          to: contact.contact_phone,
        });
        results.push({
          contact: contact.contact_phone,
          status: "sent",
          timestamp: new Date(),
        });
      } else {
        console.log(`📩 [SMS-MOCK] to ${contact.contact_phone}: ${message}`);
        results.push({
          contact: contact.contact_phone,
          status: "sent_mock",
          timestamp: new Date(),
        });
      }
    } catch (e) {
      console.error(`Failed to notify ${contact.contact_phone}:`, e.message);
      results.push({
        contact: contact.contact_phone,
        status: "failed",
        error: e.message,
        timestamp: new Date(),
      });
    }
  }
  return results;
}

/**
 * Alert nearest police station
 */
export async function notifyPolice(station, message, sosId) {
  try {
    if (client && station.phone) {
      await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE,
        to: station.phone,
      });
      return { station: station.name, status: "alerted", timestamp: new Date() };
    } else {
      console.log(`🚓 [POLICE-MOCK] ${station.name} (${station.phone}): ${message}`);
      return { station: station.name, status: "alerted_mock", timestamp: new Date() };
    }
  } catch (e) {
    console.error(`Failed to notify police:`, e.message);
    return { station: station.name, status: "failed", error: e.message };
  }
}

/**
 * Send email notification
 */
export async function sendEmail(to, subject, body) {
  console.log(`📧 [EMAIL] to ${to}: ${subject}\n${body}`);
  // In production, integrate with SendGrid or similar
  return { status: "sent_mock", to, subject };
}

export default { notifyCircle, notifyPolice, sendEmail };
