
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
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

const signInSchema = z.object({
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
        .min(1, "Please enter your password.")
        .max(128, "Password cannot exceed 128 characters."),
});

type SignInValues = z.infer<typeof signInSchema>;

export default function SignInForm() {
    const router = useRouter();
    const [showPassword, setShowPassword] = useState(false);

    const {
        register,
        handleSubmit,
        setError,
        clearErrors,
        formState: {
            errors,
            isSubmitting,
        },
    } = useForm<SignInValues>({
        resolver: zodResolver(signInSchema),
        mode: "onBlur",
        reValidateMode: "onChange",
        defaultValues: {
            email: "",
            password: "",
        },
    });

    async function onSubmit(values: SignInValues) {
        clearErrors("root");

        try {
            const { data, error } = await authClient.signIn.email({
                email: values.email,
                password: values.password,
            });


            if (error) {
                const isInvalidCredentials =
                    error.code === "INVALID_EMAIL_OR_PASSWORD";

                const message = isInvalidCredentials
                    ? "Invalid email or password."
                    : "We couldn't complete your sign-in. Please try again.";

                setError("root.server", {
                    type: "server",
                    message,
                });

                toast.error(
                    isInvalidCredentials
                        ? "Invalid email or password"
                        : "Sign-in unsuccessful",
                    {
                        description: isInvalidCredentials
                            ? "Please check your email and password."
                            : "Something went wrong. Please try again.",
                    },
                );

                return;
            }


            if (!data?.user) {
                setError("root.server", {
                    type: "server",
                    message:
                        "We couldn't confirm your sign-in. Please try again.",
                });

                toast.error("Unable to confirm sign-in", {
                    description:
                        "Please try again in a moment.",
                });

                return;
            }

            toast.success("Welcome back to PATO.", {
                description: "You're signed in successfully.",
            });

            const destination =
                data.user.role === "admin" ||
                    data.user.role === "super_admin"
                    ? "/admin"
                    : "/";

            router.replace(destination);
            router.refresh();
        } catch {
            setError("root.server", {
                type: "server",
                message:
                    "Something went wrong. Check your internet connection and try again.",
            });

            toast.error("Connection problem", {
                description:
                    "We couldn't reach the sign-in service.",
            });
        }
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="w-full"
        >
            <div className="space-y-8">

                {/* Email */}
                <div className="min-w-0">
                    <label
                        htmlFor="signin-email"
                        className="mb-3 block font-brand text-[10px] font-bold tracking-[0.2em] text-pato-ivory/75"
                    >
                        EMAIL ADDRESS
                        <span className="ml-1 text-pato-olive">*</span>
                    </label>

                    <input
                        id="signin-email"
                        type="email"
                        autoComplete="email"
                        placeholder="Your email address"
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={
                            errors.email
                                ? "signin-email-error"
                                : undefined
                        }
                        {...register("email")}
                        className={`
                            h-12 w-full border-b bg-transparent
                            font-brand text-sm text-pato-ivory
                            outline-none transition-colors
                            placeholder:text-pato-ivory/35
                            focus:border-pato-olive
                            ${errors.email
                                ? "border-red-400"
                                : "border-pato-ivory/25"
                            }
                        `}
                    />

                    {errors.email && (
                        <p
                            id="signin-email-error"
                            role="alert"
                            className="mt-2 font-brand text-xs text-red-300"
                        >
                            {errors.email.message}
                        </p>
                    )}
                </div>

                {/* Password */}
                <div className="min-w-0">
                    <div className="mb-3 flex items-center justify-between gap-3">
                        <label
                            htmlFor="signin-password"
                            className="font-brand text-[10px] font-bold tracking-[0.2em] text-pato-ivory/75"
                        >
                            PASSWORD
                            <span className="ml-1 text-pato-olive">*</span>
                        </label>

                        <span className="font-brand text-[9px] tracking-[0.12em] text-pato-ivory/35">
                            YOUR PRIVATE KEY
                        </span>
                    </div>

                    <div
                        className={`
                            flex h-12 items-center border-b
                            ${errors.password
                                ? "border-red-400"
                                : "border-pato-ivory/25"
                            }
                        `}
                    >
                        <input
                            id="signin-password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            aria-invalid={Boolean(errors.password)}
                            aria-describedby={
                                errors.password
                                    ? "signin-password-error"
                                    : undefined
                            }
                            {...register("password")}
                            className="h-full min-w-0 flex-1 bg-transparent font-brand text-sm text-pato-ivory outline-none placeholder:text-pato-ivory/35"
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
                            className="ml-2 grid size-9 shrink-0 place-items-center text-pato-ivory/60 transition-colors hover:text-pato-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pato-olive"
                        >
                            {showPassword ? (
                                <EyeOff size={17} />
                            ) : (
                                <Eye size={17} />
                            )}
                        </button>
                    </div>

                    {errors.password && (
                        <p
                            id="signin-password-error"
                            role="alert"
                            className="mt-2 font-brand text-xs text-red-300"
                        >
                            {errors.password.message}
                        </p>
                    )}
                </div>

                {/* Server error */}
                {errors.root?.server && (
                    <div
                        role="alert"
                        className="border-l-2 border-red-400 bg-red-400/10 px-4 py-3"
                    >
                        <p className="font-brand text-xs leading-5 text-red-200">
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
                        justify-between bg-pato-ivory px-6
                        font-brand text-xs font-bold tracking-[0.15em]
                        text-pato-forest transition-colors duration-300
                        hover:bg-pato-olive
                        focus-visible:outline-2
                        focus-visible:outline-offset-4
                        focus-visible:outline-pato-ivory
                        disabled:cursor-not-allowed disabled:opacity-65
                    "
                >
                    <span>
                        {isSubmitting
                            ? "RETURNING TO PATO..."
                            : "ENTER YOUR PATO SPACE"}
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

                {/* Registration link */}
                <p className="text-center font-brand text-xs leading-6 text-pato-ivory/55">
                    New to this perspective?{" "}
                    <Link
                        href="/sign-up"
                        className="font-bold text-pato-ivory underline underline-offset-4 transition-colors hover:text-pato-olive"
                    >
                        Create your PATO account
                    </Link>
                </p>
            </div>
        </form>
    );
}
