
import { z } from "zod";

const phoneSchema = z
    .string()
    .trim()
    .min(7, "Enter a valid phone number.")
    .max(20, "Phone number is too long.")
    .regex(/^[+()\d\s-]+$/, "Enter a valid phone number.");

const addressSchema = z.object({
    fullName: z
        .string()
        .trim()
        .min(2, "Full name must contain at least 2 characters.")
        .max(100),

    phone: phoneSchema,
    alternatePhone: phoneSchema.optional().or(z.literal("")),

    addressLine1: z
        .string()
        .trim()
        .min(5, "Enter a complete street address.")
        .max(180),

    addressLine2: z.string().trim().max(180).optional(),
    landmark: z.string().trim().max(120).optional(),

    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),

    postalCode: z
        .string()
        .trim()
        .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),

    countryCode: z.literal("IN").default("IN"),
});

export const checkoutRequestSchema = z
    .object({
        email: z
            .string()
            .trim()
            .toLowerCase()
            .pipe(z.email("Enter a valid email address.")),

        address: addressSchema,
    })
    .strict();

export const checkoutIdempotencyKeySchema = z
    .string()
    .uuid("Invalid checkout request key.");

export type CheckoutRequestInput = z.infer<
    typeof checkoutRequestSchema
>;

export type CheckoutAddressInput = z.infer<
    typeof addressSchema
>;
