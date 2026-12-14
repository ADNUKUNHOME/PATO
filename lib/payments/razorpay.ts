
import "server-only";

import Razorpay from "razorpay";

let razorpayInstance: Razorpay | null = null;

export function getRazorpayClient() {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
        throw new Error(
            "Razorpay API credentials are not configured.",
        );
    }

    if (!razorpayInstance) {
        razorpayInstance = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
        });
    }

    return razorpayInstance;
}

export function getRazorpayKeyId() {
    const keyId = process.env.RAZORPAY_KEY_ID;

    if (!keyId) {
        throw new Error(
            "Razorpay key ID is not configured.",
        );
    }

    return keyId;
}

export function getRazorpayWebhookSecret() {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
        throw new Error(
            "Razorpay webhook secret is not configured.",
        );
    }

    return secret;
}
