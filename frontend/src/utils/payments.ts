import { api } from "../api";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export async function initiatePayment(
  plan: "pro" | "enterprise",
  provider: "razorpay" | "stripe" = "razorpay"
): Promise<void> {
  const order = await api.createOrder(plan, provider);

  if (provider === "stripe" && order.checkout_url) {
    if (order.mock) {
      window.location.href = order.checkout_url;
      return;
    }
    window.location.href = order.checkout_url;
    return;
  }

  if (order.mock) {
    const confirmed = confirm(
      `Demo Mode: Simulate payment of ₹${(order.amount || 0) / 100} for ${order.plan_name} plan?\n\nAdd RAZORPAY_KEY_ID in backend .env for live payments.`
    );
    if (!confirmed) return;
    await api.verifyPayment({
      order_id: order.order_id!,
      payment_id: `pay_mock_${Date.now()}`,
      signature: "mock_signature",
      plan,
    });
    return;
  }

  return new Promise((resolve, reject) => {
    const options = {
      key: order.key_id,
      amount: order.amount,
      currency: order.currency,
      name: "HireAI",
      description: `${order.plan_name} Plan — Monthly Subscription`,
      order_id: order.order_id,
      theme: { color: "#6366f1" },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          await api.verifyPayment({
            order_id: response.razorpay_order_id,
            payment_id: response.razorpay_payment_id,
            signature: response.razorpay_signature,
            plan,
          });
          resolve();
        } catch (e) {
          reject(e);
        }
      },
      modal: {
        ondismiss: () => reject(new Error("Payment cancelled")),
      },
    };
    const rzp = new window.Razorpay(options);
    rzp.open();
  });
}

export function formatAmount(amount: number, currency: string): string {
  if (currency === "INR") return `₹${(amount / 100).toLocaleString("en-IN")}`;
  return `$${(amount / 100).toFixed(0)}`;
}
