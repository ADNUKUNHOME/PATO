import { z } from "zod";

export const adjustInventorySchema = z
    .object({
        variantId: z
            .string()
            .trim()
            .min(1, "Product variant is required."),

        type: z.enum([
            "STOCK_IN",
            "STOCK_OUT",
            "RETURN",
            "ADJUSTMENT",
        ]),

        quantity: z
            .number()
            .int()
            .positive("Quantity must be greater than zero.")
            .optional(),

        newQuantity: z
            .number()
            .int()
            .nonnegative("Stock quantity cannot be negative.")
            .optional(),

        reason: z
            .string()
            .trim()
            .max(500, "Reason must not exceed 500 characters.")
            .optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
        if (data.type === "ADJUSTMENT") {
            if (data.newQuantity === undefined) {
                ctx.addIssue({
                    code: "custom",
                    path: ["newQuantity"],
                    message: "New stock quantity is required for an adjustment.",
                });
            }

            if (data.quantity !== undefined) {
                ctx.addIssue({
                    code: "custom",
                    path: ["quantity"],
                    message: "Use newQuantity for stock adjustments.",
                });
            }

            if (!data.reason) {
                ctx.addIssue({
                    code: "custom",
                    path: ["reason"],
                    message: "A reason is required for stock adjustments.",
                });
            }
        } else {
            if (data.quantity === undefined) {
                ctx.addIssue({
                    code: "custom",
                    path: ["quantity"],
                    message: "Quantity is required.",
                });
            }

            if (data.newQuantity !== undefined) {
                ctx.addIssue({
                    code: "custom",
                    path: ["newQuantity"],
                    message: "Use quantity for this movement type.",
                });
            }

            if (data.type === "STOCK_OUT" && !data.reason) {
                ctx.addIssue({
                    code: "custom",
                    path: ["reason"],
                    message: "A reason is required when removing stock.",
                });
            }
        }
    });

export type AdjustInventoryInput = z.infer<
    typeof adjustInventorySchema
>;



export const inventoryListQuerySchema = z
    .object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        search: z.string().trim().max(200).optional(),
        productStatus: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional(),
        gender: z.enum(["MEN", "WOMEN", "UNISEX"]).optional(),
        sortBy: z.enum(["updatedAt", "quantity", "productName"]).default("updatedAt"),
        sortOrder: z.enum(["asc", "desc"]).default("desc"),
    })
    .strict();

export type InventoryListQuery = z.infer<typeof inventoryListQuerySchema>;