const COURSE_PRICES = {
  "Full Stack Development": 2499,
  "Data Analytics": 1999,
  "Python Programming": 1499,
  "UI/UX Design": 1799
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { courseName, referralCode } = req.body;
    const basePrice = COURSE_PRICES[courseName];

    if (!basePrice) {
      return res.status(400).json({ error: "Invalid course selected" });
    }

    // Server-side discount calculation
    const code = (referralCode || "").trim().toUpperCase();
    let discountPercent = 0;
    if (code === "COURSETA10") discountPercent = 10;
    else if (code.startsWith("FRIEND") && code.length >= 6) discountPercent = 5;

    const finalAmountINR = Math.max(1, basePrice - Math.round((basePrice * discountPercent) / 100));

    // HTTP Basic Auth with Key ID and Live Key Secret
    const auth = Buffer.from(
      `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");

    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${auth}`
      },
      body: JSON.stringify({
        amount: finalAmountINR * 100, // Amount in paise (minimum 100 paise = ₹1)
        currency: "INR",
        receipt: `courseta_${Date.now()}`
      })
    });

    const order = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: order.error?.description || "Order creation failed" });
    }

    return res.status(200).json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID
    });
  } catch (err) {
    return res.status(500).json({ error: "Server error creating order" });
  }
}
