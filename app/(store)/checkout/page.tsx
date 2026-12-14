import type { Metadata } from "next";
import CheckoutClient from "./checkout-client";


export const metadata: Metadata = {
    title: "Checkout | PATO",
    description: "Review your selection and delivery details.",
};

export default function CheckoutPage() {
    return <CheckoutClient />;
}