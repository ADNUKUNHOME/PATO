"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    ChevronDown,
    MapPin,
    ShieldCheck,
    ShoppingBag,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import {
    useCart,
    type CartItem,
} from "@/app/components/store/cart/cart-provider";

const editorial = Cormorant_Garamond({
    subsets: ["latin"],
    weight: ["400", "500", "600"],
    variable: "--font-brand-editorial",
});

const sans = Manrope({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-brand-sans",
});

const fontVars = `${editorial.variable} ${sans.variable}`;

type DeliveryAddress = {
    id: string;
    label?: string | null;
    fullName: string;
    phone: string;
    alternatePhone?: string | null;
    addressLine1: string;
    addressLine2?: string | null;
    landmark?: string | null;
    city: string;
    state: string;
    postalCode: string;
    countryCode: string;
};

type AddressForm = Omit<DeliveryAddress, "id" | "label">;

const emptyAddress: AddressForm = {
    fullName: "",
    phone: "",
    alternatePhone: "",
    addressLine1: "",
    addressLine2: "",
    landmark: "",
    city: "",
    state: "",
    postalCode: "",
    countryCode: "IN",
};

function formatPrice(amount: string | number, currency = "INR") {
    const value = Number(amount);

    if (!Number.isFinite(value)) return "—";

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(value);
}

function getAddresses(payload: unknown): DeliveryAddress[] {
    if (!payload || typeof payload !== "object") return [];

    const response = payload as {
        data?: unknown;
        addresses?: unknown;
    };

    const data = response.data;

    if (Array.isArray(data)) {
        return data as DeliveryAddress[];
    }

    if (data && typeof data === "object") {
        const nested = data as { addresses?: unknown };

        if (Array.isArray(nested.addresses)) {
            return nested.addresses as DeliveryAddress[];
        }
    }

    if (Array.isArray(response.addresses)) {
        return response.addresses as DeliveryAddress[];
    }

    return [];
}

function addressToForm(address: DeliveryAddress): AddressForm {
    return {
        fullName: address.fullName,
        phone: address.phone,
        alternatePhone: address.alternatePhone ?? "",
        addressLine1: address.addressLine1,
        addressLine2: address.addressLine2 ?? "",
        landmark: address.landmark ?? "",
        city: address.city,
        state: address.state,
        postalCode: address.postalCode,
        countryCode: address.countryCode || "IN",
    };
}

function CartReviewItem({
    item,
    currency,
}: {
    item: CartItem;
    currency: string;
}) {
    return (
        <div className="flex gap-4 border-b border-[#041005]/15 py-5">
            <Link
                href={`/products/${item.product.slug}`}
                className="relative aspect-3/4 w-20 shrink-0 overflow-hidden bg-[#041005]/10 sm:w-24"
            >
                {item.image ? (
                    <Image
                        src={item.image}
                        alt={item.imageAlt ?? item.product.name}
                        fill
                        sizes="96px"
                        unoptimized
                        className="object-cover"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center">
                        <ShoppingBag size={20} strokeWidth={1} />
                    </div>
                )}
            </Link>

            <div className="flex min-w-0 flex-1 justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-[#041005]/50">
                        {item.variant.sku}
                    </p>

                    <Link
                        href={`/products/${item.product.slug}`}
                        className="mt-1 block font-(family-name:--font-brand-editorial) text-xl leading-tight sm:text-2xl"
                    >
                        {item.product.name}
                    </Link>

                    <div className="mt-2 flex flex-wrap gap-3 text-[10px] uppercase tracking-wider text-[#041005]/60">
                        {item.variant.size?.name && (
                            <span>Size: {item.variant.size.name}</span>
                        )}

                        {item.variant.color?.name && (
                            <span>Colour: {item.variant.color.name}</span>
                        )}

                        <span>Qty: {item.quantity}</span>
                    </div>

                    <p className="mt-2 text-xs text-[#041005]/65">
                        {formatPrice(item.variant.price, currency)} / piece
                    </p>
                </div>

                <p className="shrink-0 text-sm font-semibold tabular-nums">
                    {formatPrice(item.lineTotal, currency)}
                </p>
            </div>
        </div>
    );
}

function Field({
    label,
    name,
    value,
    onChange,
    required = false,
    type = "text",
    placeholder,
    autoComplete,
}: {
    label: string;
    name: keyof AddressForm;
    value: string;
    onChange: (name: keyof AddressForm, value: string) => void;
    required?: boolean;
    type?: string;
    placeholder?: string;
    autoComplete?: string;
}) {
    return (
        <label className="block">
            <span className="mb-2 block text-[9px] font-bold uppercase tracking-[0.15em] text-[#041005]/65">
                {label}
                {required && <span className="ml-1 text-[#8B3A2B]">*</span>}
            </span>

            <input
                type={type}
                name={name}
                value={value}
                onChange={(event) => onChange(name, event.target.value)}
                placeholder={placeholder}
                autoComplete={autoComplete}
                required={required}
                className="h-12 w-full border border-[#041005]/25 bg-transparent px-3 text-sm text-[#041005] outline-none transition-colors placeholder:text-[#041005]/35 focus:border-[#68734B]"
            />
        </label>
    );
}

export default function CheckoutClient() {
    const { data: session, isPending: isSessionLoading } =
        authClient.useSession();

    const {
        items,
        itemCount,
        subtotal,
        currency,
        isLoading: isCartLoading,
    } = useCart();

    const isAuthenticated = Boolean(session?.user);
    const customerEmail = session?.user?.email ?? "";

    const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
    const [addressesLoading, setAddressesLoading] = useState(false);
    const [selectedAddressId, setSelectedAddressId] = useState("");
    const [useNewAddress, setUseNewAddress] = useState(false);

    const [email, setEmail] = useState("");
    const [address, setAddress] = useState<AddressForm>(emptyAddress);

    const [step, setStep] = useState<"delivery" | "review">("delivery");
    const [error, setError] = useState("");
    const [isContinuing, setIsContinuing] = useState(false);

    useEffect(() => {
        if (isSessionLoading) return;

        if (customerEmail) {
            setEmail(customerEmail);
        }

        if (!isAuthenticated) {
            setAddresses([]);
            setSelectedAddressId("");
            setUseNewAddress(true);
            return;
        }

        let cancelled = false;

        async function loadAddresses() {
            setAddressesLoading(true);

            try {
                const response = await fetch("/api/users/me/addresses", {
                    method: "GET",
                    credentials: "same-origin",
                    cache: "no-store",
                });

                const payload = await response.json();

                if (!response.ok || payload.success === false) {
                    throw new Error(
                        payload.message || "Unable to load saved addresses.",
                    );
                }

                const result = getAddresses(payload);

                if (cancelled) return;

                setAddresses(result);

                const defaultAddress = result.find(
                    (item) => (item as DeliveryAddress & {
                        isDefault?: boolean;
                    }).isDefault,
                );

                if (defaultAddress) {
                    setSelectedAddressId(defaultAddress.id);
                    setAddress(addressToForm(defaultAddress));
                    setUseNewAddress(false);
                } else if (result.length > 0) {
                    setSelectedAddressId(result[0].id);
                    setAddress(addressToForm(result[0]));
                    setUseNewAddress(false);
                } else {
                    setUseNewAddress(true);
                }
            } catch (loadError) {
                if (!cancelled) {
                    setError(
                        loadError instanceof Error
                            ? loadError.message
                            : "Unable to load saved addresses.",
                    );
                    setUseNewAddress(true);
                }
            } finally {
                if (!cancelled) {
                    setAddressesLoading(false);
                }
            }
        }

        void loadAddresses();

        return () => {
            cancelled = true;
        };
    }, [isSessionLoading, isAuthenticated, customerEmail]);

    const selectedAddress = useMemo(
        () => addresses.find((item) => item.id === selectedAddressId),
        [addresses, selectedAddressId],
    );

    const activeAddress = selectedAddress && !useNewAddress
        ? addressToForm(selectedAddress)
        : address;

    const hasUnavailableItems = items.some(
        (item) =>
            !item.isAvailable ||
            item.quantity > item.availableStock,
    );

    const canContinue =
        !isCartLoading &&
        !isSessionLoading &&
        !isContinuing &&
        items.length > 0 &&
        !hasUnavailableItems;

    function updateAddress(name: keyof AddressForm, value: string) {
        setAddress((current) => ({
            ...current,
            [name]: value,
        }));
    }

    function chooseSavedAddress(item: DeliveryAddress) {
        setSelectedAddressId(item.id);
        setAddress(addressToForm(item));
        setUseNewAddress(false);
        setError("");
    }

    function validateDelivery() {
        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return "Enter a valid email address.";
        }

        const phone = activeAddress.phone.replace(/\D/g, "");

        if (phone.length !== 10) {
            return "Enter a valid 10-digit Indian mobile number.";
        }

        if (
            activeAddress.alternatePhone &&
            activeAddress.alternatePhone.replace(/\D/g, "").length !== 10
        ) {
            return "Enter a valid alternate mobile number.";
        }

        if (!activeAddress.fullName.trim()) {
            return "Enter the recipient's full name.";
        }

        if (!activeAddress.addressLine1.trim()) {
            return "Enter your house number and street address.";
        }

        if (!activeAddress.city.trim() || !activeAddress.state.trim()) {
            return "Enter your city and state.";
        }

        if (!/^\d{6}$/.test(activeAddress.postalCode.trim())) {
            return "Enter a valid 6-digit PIN code.";
        }

        return "";
    }

    function continueToReview(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");

        if (!canContinue) {
            setError("Please resolve unavailable items in your cart.");
            return;
        }

        const validationError = validateDelivery();

        if (validationError) {
            setError(validationError);
            return;
        }

        setIsContinuing(true);

        setAddress((current) => ({
            ...current,
            phone: current.phone.replace(/\D/g, ""),
            alternatePhone: current.alternatePhone?.replace(/\D/g, "") ?? "",
        }));

        setStep("review");
        setIsContinuing(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function editDelivery() {
        setStep("delivery");
        setError("");
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    if (isCartLoading || isSessionLoading) {
        return (
            <main className={`${fontVars} min-h-[70vh] bg-[#DBD3AD] px-5 py-20`}>
                <div className="mx-auto max-w-7xl animate-pulse">
                    <div className="h-3 w-28 bg-[#041005]/15" />
                    <div className="mt-8 h-14 w-72 bg-[#041005]/15" />
                    <div className="mt-12 h-80 bg-[#041005]/10" />
                </div>
            </main>
        );
    }

    if (items.length === 0) {
        return (
            <main className={`${fontVars} flex min-h-[65vh] flex-col items-center justify-center bg-[#DBD3AD] px-5 text-center text-[#041005]`}>
                <ShoppingBag size={34} strokeWidth={1} />
                <h1 className="mt-6 font-(family-name:--font-brand-editorial) text-5xl">
                    Your bag is empty.
                </h1>
                <p className="mt-3 text-sm text-[#041005]/60">
                    Add something you love before checking out.
                </p>
                <Link
                    href="/collections/all"
                    className="mt-8 inline-flex min-h-12 items-center gap-4 bg-[#041005] px-6 text-[9px] font-bold uppercase tracking-[0.16em] text-[#DBD3AD]"
                >
                    Explore collection <ArrowRight size={14} />
                </Link>
            </main>
        );
    }

    return (
        <main className={`${fontVars} relative isolate min-h-screen bg-[#DBD3AD] font-(family-name:--font-brand-sans) text-[#041005]`}>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 opacity-[0.12]"
                style={{
                    backgroundImage:
                        "radial-gradient(#041005 0.5px, transparent 0.5px)",
                    backgroundSize: "7px 7px",
                }}
            />

            <section className="bg-[#041005] px-5 pb-12 pt-9 text-[#DBD3AD] sm:px-8 sm:pb-16 sm:pt-12 lg:px-12">
                <div className="mx-auto max-w-7xl">
                    <div className="flex items-center justify-between">
                        <Link
                            href="/cart"
                            className="inline-flex items-center gap-2 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#DBD3AD]/70 hover:text-[#A5A47A]"
                        >
                            <ArrowLeft size={13} />
                            Back to bag
                        </Link>

                        <span className="text-[9px] font-bold uppercase tracking-[0.25em] text-[#A5A47A]">
                            PATO / CHECKOUT
                        </span>
                    </div>

                    <div className="mt-14 flex flex-col justify-between gap-8 sm:mt-20 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[#A5A47A]">
                                A considered final step
                            </p>

                            <h1 className="mt-5 font-(family-name:--font-brand-editorial) text-6xl leading-[0.9] tracking-[-0.05em] sm:text-8xl">
                                {step === "delivery" ? (
                                    <>
                                        The <span className="italic text-[#A5A47A]">details.</span>
                                    </>
                                ) : (
                                    <>
                                        The <span className="italic text-[#A5A47A]">review.</span>
                                    </>
                                )}
                            </h1>
                        </div>

                        <div className="flex items-center gap-4 text-[9px] font-semibold uppercase tracking-[0.15em]">
                            <span className={step === "delivery" ? "text-[#DBD3AD]" : "text-[#A5A47A]"}>
                                01 Delivery
                            </span>
                            <span className="h-px w-8 bg-[#DBD3AD]/30" />
                            <span className={step === "review" ? "text-[#DBD3AD]" : "text-[#DBD3AD]/40"}>
                                02 Review
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mx-auto grid max-w-7xl items-start gap-10 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_370px] lg:gap-16 lg:px-12">
                <div>
                    {error && (
                        <div
                            role="alert"
                            className="mb-7 border border-[#8B3A2B]/30 bg-[#8B3A2B]/5 px-4 py-3 text-sm text-[#8B3A2B]"
                        >
                            {error}
                        </div>
                    )}

                    {step === "delivery" ? (
                        <form onSubmit={continueToReview}>
                            <div className="flex items-center justify-between border-b border-[#041005]/25 pb-4">
                                <div>
                                    <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#68734B]">
                                        Chapter 01
                                    </p>
                                    <h2 className="mt-2 font-(family-name:--font-brand-editorial) text-3xl sm:text-4xl">
                                        Delivery information
                                    </h2>
                                </div>
                                <MapPin size={21} strokeWidth={1.2} />
                            </div>

                            <div className="mt-8">
                                <h3 className="text-[10px] font-bold uppercase tracking-[0.18em]">
                                    Contact information
                                </h3>

                                <div className="mt-5 max-w-xl">
                                    <label className="block">
                                        <span className="mb-2 block text-[9px] font-bold uppercase tracking-[0.15em] text-[#041005]/65">
                                            Email address *
                                        </span>
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(event) => setEmail(event.target.value)}
                                            required
                                            autoComplete="email"
                                            placeholder="you@example.com"
                                            className="h-12 w-full border border-[#041005]/25 bg-transparent px-3 text-sm outline-none placeholder:text-[#041005]/35 focus:border-[#68734B]"
                                        />
                                    </label>
                                    <p className="mt-2 text-[10px] leading-5 text-[#041005]/50">
                                        We'll use this email for order updates.
                                    </p>
                                </div>
                            </div>

                            {isAuthenticated && (
                                <div className="mt-10">
                                    <div className="flex items-center justify-between border-b border-[#041005]/20 pb-3">
                                        <h3 className="text-[10px] font-bold uppercase tracking-[0.18em]">
                                            Your saved addresses
                                        </h3>
                                        {addressesLoading && (
                                            <span className="text-[10px] text-[#041005]/50">
                                                Loading…
                                            </span>
                                        )}
                                    </div>

                                    {!addressesLoading && addresses.length > 0 && (
                                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                            {addresses.map((item) => {
                                                const active =
                                                    selectedAddressId === item.id &&
                                                    !useNewAddress;

                                                return (
                                                    <button
                                                        key={item.id}
                                                        type="button"
                                                        onClick={() => chooseSavedAddress(item)}
                                                        className={`relative border p-4 text-left transition-colors ${active
                                                            ? "border-[#041005] bg-[#041005]/5"
                                                            : "border-[#041005]/20 hover:border-[#68734B]"
                                                            }`}
                                                    >
                                                        <span className="flex items-center justify-between gap-3">
                                                            <span className="text-[9px] font-bold uppercase tracking-[0.16em]">
                                                                {item.label || "Saved address"}
                                                            </span>
                                                            {active && (
                                                                <Check size={15} />
                                                            )}
                                                        </span>

                                                        <span className="mt-3 block text-sm font-semibold">
                                                            {item.fullName}
                                                        </span>
                                                        <span className="mt-1 block text-xs leading-5 text-[#041005]/60">
                                                            {item.addressLine1}
                                                            {item.addressLine2 && `, ${item.addressLine2}`}
                                                            {`, ${item.city}, ${item.state} ${item.postalCode}`}
                                                        </span>
                                                        <span className="mt-2 block text-xs text-[#041005]/60">
                                                            {item.phone}
                                                        </span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setUseNewAddress(true);
                                            setSelectedAddressId("");
                                            setAddress(emptyAddress);
                                            setError("");
                                        }}
                                        className={`mt-4 flex min-h-12 w-full items-center justify-between border px-4 text-left text-[9px] font-bold uppercase tracking-[0.15em] transition-colors ${useNewAddress
                                            ? "border-[#041005] bg-[#041005]/5"
                                            : "border-[#041005]/20 hover:border-[#68734B]"
                                            }`}
                                    >
                                        Add a new delivery address
                                        <ArrowRight size={14} />
                                    </button>
                                </div>
                            )}

                            {(useNewAddress || !isAuthenticated) && (
                                <div className="mt-10">
                                    <div className="border-b border-[#041005]/20 pb-3">
                                        <h3 className="text-[10px] font-bold uppercase tracking-[0.18em]">
                                            Delivery address
                                        </h3>
                                    </div>

                                    <div className="mt-6 grid gap-5 sm:grid-cols-2">
                                        <div className="sm:col-span-2">
                                            <Field
                                                label="Full name"
                                                name="fullName"
                                                value={address.fullName}
                                                onChange={updateAddress}
                                                required
                                                autoComplete="name"
                                            />
                                        </div>

                                        <Field
                                            label="Mobile number"
                                            name="phone"
                                            value={address.phone}
                                            onChange={updateAddress}
                                            required
                                            type="tel"
                                            placeholder="10-digit mobile number"
                                            autoComplete="tel-national"
                                        />

                                        <Field
                                            label="Alternate mobile number"
                                            name="alternatePhone"
                                            value={address.alternatePhone ?? ""}
                                            onChange={updateAddress}
                                            type="tel"
                                            placeholder="Optional"
                                        />

                                        <div className="sm:col-span-2">
                                            <Field
                                                label="House number and street"
                                                name="addressLine1"
                                                value={address.addressLine1}
                                                onChange={updateAddress}
                                                required
                                                autoComplete="address-line1"
                                            />
                                        </div>

                                        <Field
                                            label="Apartment, area (optional)"
                                            name="addressLine2"
                                            value={address.addressLine2 ?? ""}
                                            onChange={updateAddress}
                                            autoComplete="address-line2"
                                        />

                                        <Field
                                            label="Landmark (optional)"
                                            name="landmark"
                                            value={address.landmark ?? ""}
                                            onChange={updateAddress}
                                        />

                                        <Field
                                            label="City"
                                            name="city"
                                            value={address.city}
                                            onChange={updateAddress}
                                            required
                                            autoComplete="address-level2"
                                        />

                                        <Field
                                            label="State"
                                            name="state"
                                            value={address.state}
                                            onChange={updateAddress}
                                            required
                                            autoComplete="address-level1"
                                        />

                                        <Field
                                            label="PIN code"
                                            name="postalCode"
                                            value={address.postalCode}
                                            onChange={updateAddress}
                                            required
                                            placeholder="6-digit PIN code"
                                            autoComplete="postal-code"
                                        />
                                    </div>

                                    <p className="mt-5 text-[10px] leading-5 text-[#041005]/50">
                                        Delivery is currently available for Indian addresses.
                                    </p>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={!canContinue || addressesLoading}
                                className="mt-10 flex min-h-14 w-full items-center justify-between bg-[#041005] px-6 text-[9px] font-bold uppercase tracking-[0.17em] text-[#DBD3AD] transition-colors hover:bg-[#263B25] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:min-w-64"
                            >
                                Continue to review
                                <ArrowRight size={15} />
                            </button>
                        </form>
                    ) : (
                        <div>
                            <div className="flex items-center justify-between border-b border-[#041005]/25 pb-4">
                                <div>
                                    <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#68734B]">
                                        Chapter 02
                                    </p>
                                    <h2 className="mt-2 font-(family-name:--font-brand-editorial) text-3xl sm:text-4xl">
                                        Review your details
                                    </h2>
                                </div>
                                <Check size={21} strokeWidth={1.2} />
                            </div>

                            <div className="mt-8 border-b border-[#041005]/20 pb-7">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-[10px] font-bold uppercase tracking-[0.18em]">
                                        Delivering to
                                    </h3>
                                    <button
                                        type="button"
                                        onClick={editDelivery}
                                        className="text-[9px] font-bold uppercase tracking-[0.15em] underline underline-offset-4"
                                    >
                                        Edit
                                    </button>
                                </div>

                                <p className="mt-4 text-sm font-semibold">
                                    {activeAddress.fullName}
                                </p>
                                <p className="mt-2 max-w-lg text-xs leading-6 text-[#041005]/65">
                                    {activeAddress.addressLine1}
                                    {activeAddress.addressLine2 && `, ${activeAddress.addressLine2}`}
                                    {activeAddress.landmark && `, ${activeAddress.landmark}`}
                                    {`, ${activeAddress.city}, ${activeAddress.state} - ${activeAddress.postalCode}`}
                                </p>
                                <p className="mt-2 text-xs text-[#041005]/65">
                                    +91 {activeAddress.phone}
                                </p>
                                <p className="mt-1 text-xs text-[#041005]/65">
                                    {email}
                                </p>
                            </div>

                            <div className="mt-8">
                                <div className="flex items-center justify-between border-b border-[#041005]/20 pb-3">
                                    <h3 className="text-[10px] font-bold uppercase tracking-[0.18em]">
                                        Your selection
                                    </h3>
                                    <span className="text-[10px] text-[#041005]/55">
                                        {itemCount} {itemCount === 1 ? "piece" : "pieces"}
                                    </span>
                                </div>

                                {items.map((item) => (
                                    <CartReviewItem
                                        key={item.id}
                                        item={item}
                                        currency={currency}
                                    />
                                ))}
                            </div>

                            <button
                                type="button"
                                onClick={editDelivery}
                                className="mt-8 inline-flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.15em] underline underline-offset-4"
                            >
                                <ArrowLeft size={13} />
                                Back to delivery details
                            </button>
                        </div>
                    )}
                </div>

                <aside className="relative overflow-hidden bg-[#041005] p-6 text-[#DBD3AD] sm:p-8 lg:sticky lg:top-28">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full border border-[#DBD3AD]/10"
                    />

                    <div className="relative">
                        <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#A5A47A]">
                            PATO / Your order
                        </p>

                        <h2 className="mt-4 font-(family-name:--font-brand-editorial) text-4xl">
                            The summary.
                        </h2>

                        <div className="my-7 border-t border-[#DBD3AD]/20" />

                        <div className="flex justify-between gap-4 text-xs">
                            <span className="text-[#DBD3AD]/60">Items</span>
                            <span className="tabular-nums">{itemCount}</span>
                        </div>

                        <div className="mt-5 flex justify-between gap-4 text-xs">
                            <span className="text-[#DBD3AD]/60">Subtotal</span>
                            <span className="tabular-nums">
                                {formatPrice(subtotal, currency)}
                            </span>
                        </div>

                        <div className="mt-5 flex justify-between gap-4 text-xs">
                            <span className="text-[#DBD3AD]/60">Shipping</span>
                            <span className="text-[10px] text-[#DBD3AD]/50">
                                To be confirmed
                            </span>
                        </div>

                        <div className="mt-5 flex justify-between gap-4 text-xs">
                            <span className="text-[#DBD3AD]/60">Taxes</span>
                            <span className="text-[10px] text-[#DBD3AD]/50">
                                To be confirmed
                            </span>
                        </div>

                        <div className="my-7 border-t border-[#DBD3AD]/20" />

                        <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#A5A47A]">
                            Current subtotal
                        </p>

                        <p className="mt-2 font-(family-name:--font-brand-editorial) text-4xl tabular-nums">
                            {formatPrice(subtotal, currency)}
                        </p>

                        {step === "review" && (
                            <div className="mt-7 border border-[#DBD3AD]/20 p-4">
                                <div className="flex items-center gap-2 text-[#A5A47A]">
                                    <ShieldCheck size={16} />
                                    <span className="text-[9px] font-bold uppercase tracking-[0.15em]">
                                        Secure payment
                                    </span>
                                </div>

                                <p className="mt-3 text-[11px] leading-5 text-[#DBD3AD]/60">
                                    Online payment will be available once our secure payment gateway is activated.
                                </p>
                            </div>
                        )}

                        <button
                            type="button"
                            disabled
                            className="mt-7 flex min-h-14 w-full cursor-not-allowed items-center justify-between gap-3 bg-[#DBD3AD] px-5 text-[9px] font-bold uppercase tracking-[0.15em] text-[#041005] opacity-60"
                        >
                            <span>
                                {step === "review"
                                    ? "Payment coming soon"
                                    : "Continue to review"}
                            </span>
                            {step === "review" ? (
                                <ShieldCheck size={15} />
                            ) : (
                                <ChevronDown size={15} />
                            )}
                        </button>

                        <p className="mt-4 text-center text-[10px] leading-5 text-[#DBD3AD]/45">
                            No payment will be collected during this preview.
                        </p>
                    </div>
                </aside>
            </section>

            <section className="mx-auto max-w-7xl border-t border-[#041005]/20 px-5 py-9 sm:px-8 lg:px-12">
                <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
                    <p className="font-(family-name:--font-brand-editorial) text-xl italic">
                        Everyday fashion. A different perspective.
                    </p>
                    <p className="text-[8px] tracking-[0.2em] text-[#041005]/50">
                        PATO®
                    </p>
                </div>
            </section>
        </main>
    );
}