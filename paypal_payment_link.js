// ─────────────────────────────────────────────
//  CONFIG — fill in your PayPal credentials
// ─────────────────────────────────────────────
const CLIENT_ID     = "YOUR_PAYPAL_CLIENT_ID";
const CLIENT_SECRET = "YOUR_PAYPAL_CLIENT_SECRET";

// Toggle between sandbox (testing) and live (real money)
const SANDBOX = true; // Set to false for live payments

const BASE_URL = SANDBOX
  ? "https://api-m.sandbox.paypal.com"
  : "https://api-m.paypal.com";

// ─────────────────────────────────────────────
//  Payment details — edit these
// ─────────────────────────────────────────────
const AMOUNT      = "25.00";             // Amount to charge
const CURRENCY    = "USD";               // Currency code (USD, EUR, GBP, KES, etc.)
const DESCRIPTION = "Payment for services";
const RETURN_URL  = "https://yourwebsite.com/success";  // Buyer lands here after paying
const CANCEL_URL  = "https://yourwebsite.com/cancel";   // Buyer lands here if they cancel


async function getAccessToken() {
  const credentials = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64");
  const res = await fetch(`${BASE_URL}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) throw new Error(`Token error: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return data.access_token;
}


async function createOrder(accessToken) {
  const payload = {
    intent: "CAPTURE",
    purchase_units: [
      {
        amount: {
          currency_code: CURRENCY,
          value: AMOUNT,
        },
        description: DESCRIPTION,
      },
    ],
    payment_source: {
      paypal: {
        experience_context: {
          payment_method_preference: "IMMEDIATE_PAYMENT_REQUIRED",
          brand_name: "My Store",
          locale: "en-US",
          landing_page: "LOGIN",
          user_action: "PAY_NOW",
          return_url: RETURN_URL,
          cancel_url: CANCEL_URL,
        },
      },
    },
  };

  const res = await fetch(`${BASE_URL}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error(`Order error: ${res.status} ${await res.text()}`);
  return res.json();
}


async function main() {
  console.log(`Connecting to PayPal [${SANDBOX ? "SANDBOX" : "LIVE"}]...`);

  // Step 1: Get access token
  const token = await getAccessToken();
  console.log("Access token obtained.");

  // Step 2: Create the order
  const order = await createOrder(token);
  console.log(`\nOrder created! ID: ${order.id}`);

  // Step 3: Extract the approval (payment) link
  const approvalLink = order.links?.find((l) => l.rel === "payer-action")?.href;

  if (approvalLink) {
    console.log("\n" + "=".repeat(60));
    console.log("PAYMENT LINK (G&S):");
    console.log(approvalLink);
    console.log("=".repeat(60));
    console.log(`\nAmount   : ${CURRENCY} ${AMOUNT}`);
    console.log(`Purpose  : ${DESCRIPTION}`);
    console.log("\nShare this link with your buyer. Once they pay,");
    console.log("they will be redirected to your return URL.");
  } else {
    console.log("Could not extract approval link. Full response:");
    console.log(JSON.stringify(order, null, 2));
  }
}

main().catch(console.error);
