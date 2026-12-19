import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function computeHmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const RAZORPAY_KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET") ?? "";
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!RAZORPAY_KEY_SECRET) {
      return jsonResponse({ error: "Payment verification secret is not configured." }, 503);
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, donation_id, booking_id } =
      await req.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return jsonResponse({ error: "Missing required payment verification parameters." }, 400);
    }

    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Look up matching payment transaction by order ID
    const { data: tx, error: txErr } = await adminClient
      .from("payment_transactions")
      .select("*")
      .eq("gateway_order_id", razorpay_order_id)
      .single();

    if (txErr || !tx) {
      return jsonResponse({ error: "Matching Razorpay order not found." }, 404);
    }

    const expectedSignature = await computeHmacSha256Hex(
      RAZORPAY_KEY_SECRET,
      `${razorpay_order_id}|${razorpay_payment_id}`,
    );

    const isValid = timingSafeEqual(expectedSignature, String(razorpay_signature));
    const verifiedAt = new Date().toISOString();

    if (!isValid) {
      await adminClient
        .from("payment_transactions")
        .update({
          status: "failed",
          gateway_payment_id: razorpay_payment_id,
          gateway_signature: razorpay_signature,
        })
        .eq("id", tx.id);

      if (tx.booking_type === "donation" && (tx.donation_id || donation_id)) {
        await adminClient
          .from("donations")
          .update({ payment_status: "failed", razorpay_payment_id })
          .eq("id", tx.donation_id || donation_id);
      } else if (tx.booking_type === "seva" && (tx.booking_id || booking_id)) {
        await adminClient
          .from("seva_bookings")
          .update({ payment_status: "failed" })
          .eq("id", tx.booking_id || booking_id);
      } else if (tx.booking_type === "darshanam" && (tx.booking_id || booking_id)) {
        await adminClient
          .from("darshanam_bookings")
          .update({ payment_status: "failed" })
          .eq("id", tx.booking_id || booking_id);
      }

      return jsonResponse({ verified: false, error: "Payment signature verification failed." }, 400);
    }

    // Mark payment transaction verified
    await adminClient
      .from("payment_transactions")
      .update({
        status: "verified",
        gateway_payment_id: razorpay_payment_id,
        gateway_signature: razorpay_signature,
        verified_at: verifiedAt,
      })
      .eq("id", tx.id);

    if (tx.booking_type === "seva") {
      const targetId = tx.booking_id || booking_id;
      const { data: updatedSeva, error: updErr } = await adminClient
        .from("seva_bookings")
        .update({ payment_status: "paid", status: "confirmed" })
        .eq("id", targetId)
        .select("*")
        .single();
      if (updErr || !updatedSeva) {
        return jsonResponse({ error: "Failed to confirm Seva booking payment." }, 500);
      }
      return jsonResponse({
        verified: true,
        booking_type: "seva",
        razorpay_payment_id,
        booking: updatedSeva,
      });
    }

    if (tx.booking_type === "darshanam") {
      const targetId = tx.booking_id || booking_id;
      const { data: updatedDar, error: updErr } = await adminClient
        .from("darshanam_bookings")
        .update({ payment_status: "paid", status: "confirmed" })
        .eq("id", targetId)
        .select("*")
        .single();
      if (updErr || !updatedDar) {
        return jsonResponse({ error: "Failed to confirm Darshanam booking payment." }, 500);
      }
      return jsonResponse({
        verified: true,
        booking_type: "darshanam",
        razorpay_payment_id,
        booking: updatedDar,
      });
    }

    // Donation verification & receipt generation
    const targetDonationId = tx.donation_id || donation_id;
    const { data: existingDonation } = await adminClient
      .from("donations")
      .select("*")
      .eq("id", targetDonationId)
      .single();

    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const suffix = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
    const receipt_number =
      existingDonation?.receipt_number ?? `BV-RCPT-${dateStamp}-${suffix}`;

    const { data: updatedDonation, error: updateErr } = await adminClient
      .from("donations")
      .update({
        payment_status: "verified",
        razorpay_payment_id,
        receipt_number,
        verified_at: verifiedAt,
      })
      .eq("id", targetDonationId)
      .select("*")
      .single();

    if (updateErr || !updatedDonation) {
      return jsonResponse({ error: "Failed to record verified donation." }, 500);
    }

    return jsonResponse({
      verified: true,
      booking_type: "donation",
      receipt: {
        id: updatedDonation.id,
        receipt_number: updatedDonation.receipt_number,
        transaction_reference: updatedDonation.transaction_reference,
        razorpay_payment_id: updatedDonation.razorpay_payment_id,
        devotee_name: updatedDonation.devotee_name,
        mobile_number: updatedDonation.mobile_number,
        email: updatedDonation.email,
        category: updatedDonation.category,
        amount: updatedDonation.amount,
        currency: updatedDonation.currency,
        verified_at: updatedDonation.verified_at,
      },
    });
  } catch (err) {
    console.error("Unhandled verify-razorpay-payment error:", err);
    return jsonResponse({ error: "Unexpected error verifying payment." }, 500);
  }
});
