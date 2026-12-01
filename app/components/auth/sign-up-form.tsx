
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    useForm,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
    ArrowRight,
    Eye,
    EyeOff,
    LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

const signUpSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(2, "Please enter at least 2 characters.")
            .max(80, "Your name is too long."),

        email: z
            .string()
            .trim()
            .toLowerCase()
            .pipe(
                z.email({
                    error: "Please enter a valid email address.",
                }),
            ),

        password: z
            .string()
            .min(8, "Password must contain at least 8 characters.")
            .max(128, "Password cannot exceed 128 characters."),

        confirmPassword: z.string(),

        acceptTerms: z
            .boolean()
            .refine(
                (value) => value,
                "Please accept the Terms and Privacy Policy.",
            ),
    })
    .refine(
        (values) => values.password === values.confirmPassword,
        {
            message: "Your passwords do not match.",
            path: ["confirmPassword"],
        },
    );

type SignUpValues = z.infer<typeof signUpSchema>;

type FieldProps = {
    label: string;
    name: "name" | "email";
    placeholder: string;
    type?: string;
    autoComplete: string;
    register: ReturnType<
        typeof useForm<SignUpValues>
    >["register"];
    error?: string;
};

function Field({
    label,
    name,
    placeholder,
    type = "text",
    autoComplete,
    register,
    error,
}: FieldProps) {
    const inputId = `signup-${name}`;

    return (
        <div className="min-w-0">
            <label
                htmlFor={inputId}
                className="mb-2 block font-brand text-[10px] font-bold tracking-[0.19em] text-pato-forest"
            >
                {label}
                <span className="ml-1 text-[#8A654A]">*</span>
            </label>

            <input
                id={inputId}
                type={type}
                autoComplete={autoComplete}
                placeholder={placeholder}
                aria-invalid={Boolean(error)}
                aria-describedby={
                    error ? `${inputId}-error` : undefined
                }
                {...register(name)}
                className={`
          h-12 w-full border-b bg-transparent
          font-brand text-sm text-pato-forest
          outline-none transition-colors
          placeholder:text-[#77745F]/65
          focus:border-pato-forest
          ${error
                        ? "border-red-700"
                        : "border-pato-forest/25"
                    }
        `}
            />

            {error && (
                <p
                    id={`${inputId}-error`}
                    role="alert"
                    className="mt-2 font-brand text-xs text-red-800"
                >
                    {error}
                </p>
            )}
        </div>
    );
}

export default function SignUpForm() {
    const router = useRouter();

    const [showPassword, setShowPassword] =
        useState(false);

    const [showConfirmPassword, setShowConfirmPassword] =
        useState(false);

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: {
            errors,
            isSubmitting,
        },
    } = useForm<SignUpValues>({
        resolver: zodResolver(signUpSchema),
        mode: "onBlur",
        reValidateMode: "onChange",
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
            acceptTerms: false,
        },
    });

    async function onSubmit(values: SignUpValues) {
        clearErrors("root");

        try {
            const { data, error } =
                await authClient.signUp.email({
                    name: values.name.trim(),
                    email: values.email,
                    password: values.password,
                    callbackURL: "/",
                });

            if (error) {
                if (error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
                    setError("email", {
                        type: "server",
                        message: "An account with this email already exists.",
                    });

                    toast.error("Email already registered", {
                        description: "Please sign in or use a different email address.",
                    });

                    return;
                }

                setError("root.server", {
                    type: "server",
                    message:
                        "We couldn't create your account. Please try again.",
                });

                toast.error("Registration unsuccessful", {
                    description:
                        "Please check your details and try again.",
                });

                return;
            }

            if (!data?.user) {
                setError("root.server", {
                    type: "server",
                    message:
                        "We couldn't confirm your registration. Please try again.",
                });

                return;
            }

            toast.success("Welcome to PATO.", {
                description:
                    "Your account has been created successfully.",
            });

            router.replace("/");
            router.refresh();
        } catch {
            setError("root.server", {
                type: "server",
                message:
                    "Something went wrong. Check your internet connection and try again.",
            });

            toast.error("Connection problem", {
                description:
                    "We couldn't reach the registration service.",
            });
        }
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="w-full"
        >
            <div className="space-y-7">
                <Field
                    label="FULL NAME"
                    name="name"
                    placeholder="How should we call you?"
                    autoComplete="name"
                    register={register}
                    error={errors.name?.message}
                />

                <Field
                    label="EMAIL ADDRESS"
                    name="email"
                    type="email"
                    placeholder="Your email address"
                    autoComplete="email"
                    register={register}
                    error={errors.email?.message}
                />

                <div className="grid gap-7 sm:grid-cols-2">
                    {/* Password */}
                    <div className="min-w-0">
                        <label
                            htmlFor="signup-password"
                            className="mb-2 block font-brand text-[10px] font-bold tracking-[0.19em] text-pato-forest"
                        >
                            CREATE PASSWORD
                            <span className="ml-1 text-[#8A654A]">*</span>
                        </label>

                        <div
                            className={`
                flex h-12 items-center border-b
                ${errors.password
                                    ? "border-red-700"
                                    : "border-pato-forest/25"
                                }
              `}
                        >
                            <input
                                id="signup-password"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                placeholder="Minimum 8 characters"
                                aria-invalid={Boolean(errors.password)}
                                aria-describedby={
                                    errors.password
                                        ? "signup-password-error"
                                        : "signup-password-hint"
                                }
                                {...register("password")}
                                className="h-full min-w-0 flex-1 bg-transparent font-brand text-sm text-pato-forest outline-none placeholder:text-[#77745F]/65"
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowPassword((current) => !current)
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                                aria-pressed={showPassword}
                                className="ml-2 grid size-9 shrink-0 place-items-center text-pato-forest/65 transition-colors hover:text-pato-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pato-forest"
                            >
                                {showPassword ? (
                                    <EyeOff size={17} />
                                ) : (
                                    <Eye size={17} />
                                )}
                            </button>
                        </div>

                        {errors.password ? (
                            <p
                                id="signup-password-error"
                                role="alert"
                                className="mt-2 font-brand text-xs text-red-800"
                            >
                                {errors.password.message}
                            </p>
                        ) : (
                            <p
                                id="signup-password-hint"
                                className="mt-2 font-brand text-[10px] text-[#77745F]"
                            >
                                Use at least 8 characters.
                            </p>
                        )}
                    </div>

                    {/* Confirm password */}
                    <div className="min-w-0">
                        <label
                            htmlFor="signup-confirm-password"
                            className="mb-2 block font-brand text-[10px] font-bold tracking-[0.19em] text-pato-forest"
                        >
                            CONFIRM PASSWORD
                            <span className="ml-1 text-[#8A654A]">*</span>
                        </label>

                        <div
                            className={`
                flex h-12 items-center border-b
                ${errors.confirmPassword
                                    ? "border-red-700"
                                    : "border-pato-forest/25"
                                }
              `}
                        >
                            <input
                                id="signup-confirm-password"
                                type={
                                    showConfirmPassword ? "text" : "password"
                                }
                                autoComplete="new-password"
                                placeholder="Enter it again"
                                aria-invalid={Boolean(
                                    errors.confirmPassword,
                                )}
                                aria-describedby={
                                    errors.confirmPassword
                                        ? "signup-confirm-error"
                                        : undefined
                                }
                                {...register("confirmPassword")}
                                className="h-full min-w-0 flex-1 bg-transparent font-brand text-sm text-pato-forest outline-none placeholder:text-[#77745F]/65"
                            />

                            <button
                                type="button"
                                onClick={() =>
                                    setShowConfirmPassword(
                                        (current) => !current,
                                    )
                                }
                                aria-label={
                                    showConfirmPassword
                                        ? "Hide confirmation password"
                                        : "Show confirmation password"
                                }
                                aria-pressed={showConfirmPassword}
                                className="ml-2 grid size-9 shrink-0 place-items-center text-pato-forest/65 transition-colors hover:text-pato-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pato-forest"
                            >
                                {showConfirmPassword ? (
                                    <EyeOff size={17} />
                                ) : (
                                    <Eye size={17} />
                                )}
                            </button>
                        </div>

                        {errors.confirmPassword && (
                            <p
                                id="signup-confirm-error"
                                role="alert"
                                className="mt-2 font-brand text-xs text-red-800"
                            >
                                {errors.confirmPassword.message}
                            </p>
                        )}
                    </div>
                </div>

                {/* Terms and privacy */}
                <div>
                    <label className="flex cursor-pointer items-start gap-3">
                        <input
                            type="checkbox"
                            {...register("acceptTerms")}
                            className="mt-1 size-4 shrink-0 accent-[#041005]"
                        />

                        <span className="font-brand text-xs leading-6 text-pato-forest/75">
                            I agree to PATO's{" "}
                            <Link
                                href="/terms-and-conditions"
                                target="_blank"
                                className="font-semibold text-pato-forest underline underline-offset-4 hover:text-[#68734B]"
                            >
                                Terms & Conditions
                            </Link>{" "}
                            and{" "}
                            <Link
                                href="/privacy-policy"
                                target="_blank"
                                className="font-semibold text-pato-forest underline underline-offset-4 hover:text-[#68734B]"
                            >
                                Privacy Policy
                            </Link>
                            .
                        </span>
                    </label>

                    {errors.acceptTerms && (
                        <p
                            role="alert"
                            className="mt-2 font-brand text-xs text-red-800"
                        >
                            {errors.acceptTerms.message}
                        </p>
                    )}
                </div>

                {/* Server errors */}
                {errors.root?.server && (
                    <div
                        role="alert"
                        className="border-l-2 border-red-700 bg-red-950/5 px-4 py-3"
                    >
                        <p className="font-brand text-xs leading-5 text-red-800">
                            {errors.root.server.message}
                        </p>
                    </div>
                )}

                {/* Submit */}
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="
            group flex min-h-14 w-full items-center
            justify-between bg-pato-forest px-6
            font-brand text-xs font-bold tracking-[0.15em]
            text-pato-ivory transition-colors duration-300
            hover:bg-[#182C17]
            focus-visible:outline-2
            focus-visible:outline-offset-4
            focus-visible:outline-pato-forest
            disabled:cursor-not-allowed disabled:opacity-65
          "
                >
                    <span>
                        {isSubmitting
                            ? "CREATING YOUR ACCOUNT..."
                            : "CREATE MY PATO ACCOUNT"}
                    </span>

                    {isSubmitting ? (
                        <LoaderCircle
                            size={19}
                            className="animate-spin"
                        />
                    ) : (
                        <ArrowRight
                            size={19}
                            className="transition-transform duration-300 group-hover:translate-x-1"
                        />
                    )}
                </button>

                <p className="text-center font-brand text-xs text-[#77745F]">
                    Already have a PATO account?{" "}
                    <Link
                        href="/sign-in"
                        className="font-bold text-pato-forest underline underline-offset-4 transition-colors hover:text-[#68734B]"
                    >
                        Sign in
                    </Link>
                </p>
            </div>
        </form>
    );
}