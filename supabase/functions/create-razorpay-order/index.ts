import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const VALID_DONATION_CATEGORIES = new Set([
  "General Donation",
  "Temple Development",
  "Annadanam",
  "Festival Donations",
  "Custom Donation",
]);

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const RAZORPAY_KEY_ID = Deno.env.get("RAZORPAY_KEY_ID") ?? "";
    const RAZORPAY_KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET") ?? "";
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
      return jsonResponse(
        {
          configured: false,
          setup_required: true,
          error:
            "Razorpay gateway keys are not yet configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Supabase Edge Function secrets to enable Razorpay checkout.",
        },
        503,
      );
    }

    const payload = await req.json();
    const bookingType: "donation" | "seva" | "darshanam" =
      payload.booking_type === "seva" || payload.booking_type === "darshanam"
        ? payload.booking_type
        : "donation";

    const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });

    // Optional authenticated user detection
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      const { data: userData } = await adminClient.auth.getUser(token);
      if (userData?.user?.id) {
        userId = userData.user.id;
      }
    }

    const mode = RAZORPAY_KEY_ID.startsWith("rzp_live_") ? "live" : "test";
    const basicAuth = btoa(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`);

    let amountINR = 0;
    let receiptRef = "";
    let description = "";
    let recordId = "";
    let donationId: string | null = null;
    let prefillName = "";
    let prefillPhone = "";
    let prefillEmail: string | null = null;

    if (bookingType === "seva") {
      const bookingId = String(payload.booking_id ?? "").trim();
      if (!bookingId) {
        return jsonResponse({ error: "Missing Seva booking ID." }, 400);
      }
      const { data: booking, error: fetchErr } = await adminClient
        .from("seva_bookings")
        .select("*")
        .eq("id", bookingId)
        .single();

      if (fetchErr || !booking) {
        return jsonResponse({ error: "Seva booking not found." }, 404);
      }
      if (booking.payment_status === "paid") {
        return jsonResponse({ error: "This Seva booking is already paid." }, 400);
      }
      amountINR = Number(booking.amount_snapshot);
      if (!Number.isFinite(amountINR) || amountINR < 1) {
        return jsonResponse({ error: "No online payment required for this Seva booking." }, 400);
      }
      receiptRef = booking.booking_reference;
      description = `Seva: ${booking.seva_name_snapshot}`;
      recordId = booking.id;
      prefillName = booking.devotee_name;
      prefillPhone = booking.mobile_number;
    } else if (bookingType === "darshanam") {
      const bookingId = String(payload.booking_id ?? "").trim();
      if (!bookingId) {
        return jsonResponse({ error: "Missing Darshanam booking ID." }, 400);
      }
      const { data: booking, error: fetchErr } = await adminClient
        .from("darshanam_bookings")
        .select("*")
        .eq("id", bookingId)
        .single();

      if (fetchErr || !booking) {
        return jsonResponse({ error: "Darshanam booking not found." }, 404);
      }
      if (booking.payment_status === "paid") {
        return jsonResponse({ error: "This Darshanam booking is already paid." }, 400);
      }
      amountINR = Number(booking.amount_snapshot);
      if (!Number.isFinite(amountINR) || amountINR < 1) {
        return jsonResponse(
          { error: "No online payment required for complimentary Darshanam." },
          400,
        );
      }
      receiptRef = booking.booking_reference;
      description = `Darshanam: ${booking.category_name_snapshot}`;
      recordId = booking.id;
      prefillName = booking.devotee_name;
      prefillPhone = booking.mobile_number;
    } else {
      const devotee_name = String(payload.devotee_name ?? "").trim();
      const mobile_number = String(payload.mobile_number ?? "").trim();
      const email = payload.email ? String(payload.email).trim() : null;
      const category = String(payload.category ?? "").trim();
      const amount = Number(payload.amount);
      const notes = payload.notes ? String(payload.notes).trim().slice(0, 500) : null;

      if (devotee_name.length < 2 || devotee_name.length > 120) {
        return jsonResponse({ error: "Please enter a valid devotee name." }, 400);
      }
      if (!/^\+?[0-9\s-]{10,16}$/.test(mobile_number)) {
        return jsonResponse({ error: "Please enter a valid 10-digit Indian mobile number." }, 400);
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return jsonResponse({ error: "Please enter a valid email address." }, 400);
      }
      if (!VALID_DONATION_CATEGORIES.has(category)) {
        return jsonResponse({ error: "Invalid donation category." }, 400);
      }
      if (!Number.isFinite(amount) || amount < 1 || amount > 10000000) {
        return jsonResponse({ error: "Donation amount must be between ₹1 and ₹1,00,00,000." }, 400);
      }

      const randomHex = crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
      const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      receiptRef = `BV-DON-${dateStamp}-${randomHex}`;
      amountINR = amount;
      description = category;
      prefillName = devotee_name;
      prefillPhone = mobile_number;
      prefillEmail = email;

      const { data: donation, error: donErr } = await adminClient
        .from("donations")
        .insert({
          transaction_reference: receiptRef,
          user_id: userId,
          devotee_name,
          mobile_number,
          email,
          category,
          amount,
          currency: "INR",
          payment_method: "razorpay",
          payment_status: "created",
          notes,
        })
        .select("id")
        .single();

      if (donErr || !donation) {
        console.error("Donation insert error:", donErr);
        return jsonResponse({ error: "Failed to initialize donation record." }, 500);
      }
      recordId = donation.id;
      donationId = donation.id;
    }

    const amountPaise = Math.round(amountINR * 100);

    // Create Razorpay Order via REST API (server-side only!)
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: receiptRef,
        notes: {
          temple: "Brundavana Vasudevalayam",
          booking_type: bookingType,
          booking_id: recordId,
          reference: receiptRef,
          devotee_name: prefillName,
          mobile_number: prefillPhone,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      console.error("Razorpay order creation failed:", errText);
      return jsonResponse({ error: "Unable to create payment order with Razorpay." }, 502);
    }

    const rzpOrder = await rzpRes.json();

    if (donationId) {
      await adminClient
        .from("donations")
        .update({ razorpay_order_id: rzpOrder.id })
        .eq("id", donationId);
    }

    await adminClient.from("payment_transactions").insert({
      donation_id: donationId,
      booking_type: bookingType,
      booking_id: recordId,
      gateway: "razorpay",
      gateway_order_id: rzpOrder.id,
      amount: amountINR,
      currency: "INR",
      status: "created",
      mode,
      raw_metadata: { receipt: receiptRef, description },
    });

    return jsonResponse({
      configured: true,
      booking_type: bookingType,
      order_id: rzpOrder.id,
      amount: amountPaise,
      currency: "INR",
      key_id: RAZORPAY_KEY_ID,
      donation_id: donationId,
      booking_id: recordId,
      transaction_reference: receiptRef,
      description,
      prefill: {
        name: prefillName,
        contact: prefillPhone,
        email: prefillEmail,
      },
      mode,
    });
  } catch (err) {
    console.error("Unhandled create-razorpay-order error:", err);
    return jsonResponse({ error: "Unexpected error creating payment order." }, 500);
  }
});
