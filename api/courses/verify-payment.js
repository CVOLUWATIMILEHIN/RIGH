import {
  applyApiSecurityHeaders,
  safeJsonParseBody,
  sendMaskedError
} from "../_security.js";

export default async function handler(req, res) {
  applyApiSecurityHeaders(req, res, "POST, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return sendMaskedError(res, 405, "Request method not allowed.");
  }

  try {
    const body = safeJsonParseBody(req.body);
    if (!body) {
      return sendMaskedError(res, 400, "Invalid request format.");
    }

    const { courseId, userEmail, paymentReference } = body;
    if (!courseId || !userEmail || !paymentReference) {
      return sendMaskedError(res, 400, "Missing required payment verification details.");
    }

    const cleanRef = String(paymentReference).trim();
    if (!/^[a-zA-Z0-9._-]{4,128}$/.test(cleanRef)) {
      return sendMaskedError(res, 400, "Invalid payment reference format.");
    }

    const paystackSecretKey = (process.env.PAYSTACK_SECRET_KEY || "").trim();
    if (!paystackSecretKey) {
      return sendMaskedError(
        res,
        503,
        "Online payment verification is not yet configured. Please use bank transfer verification or contact support."
      );
    }

    const paystackRes = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(cleanRef)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${paystackSecretKey}`,
          "Content-Type": "application/json"
        }
      }
    );

    const paystackData = await paystackRes.json().catch(() => null);
    if (!paystackRes.ok || !paystackData?.status || paystackData?.data?.status !== "success") {
      return sendMaskedError(
        res,
        400,
        "Payment could not be verified. Please double-check your payment reference or try again."
      );
    }

    return res.status(200).json({
      status: "success",
      verified: true,
      reference: cleanRef,
      message: "Payment verified successfully."
    });
  } catch (error) {
    return sendMaskedError(
      res,
      500,
      "Unable to verify payment right now. Please try again shortly.",
      "VerifyPayment",
      error
    );
  }
}
