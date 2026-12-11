"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  Send,
} from "lucide-react";
import {
  enquirySchema,
  type EnquiryFormValues,
} from "@/lib/validations/schemas";
import { BUDGET_RANGES, PROPERTY_TYPES } from "@/types/database";
import { buildWhatsAppUrl, cn } from "@/lib/utils/format";
import { firebaseRepo } from "@/lib/firebase/repository";
import { isFirebaseConfigured } from "@/lib/firebase/config";

interface EnquiryFormProps {
  propertyId?: string | null;
  propertyTitle?: string | null;
  defaultPropertyType?: string;
  defaultLocation?: string;
  whatsappNumber?: string;
  sourcePage?: string;
  compact?: boolean;
  dark?: boolean;
}

export function EnquiryForm({
  propertyId = null,
  propertyTitle = null,
  defaultPropertyType = "",
  defaultLocation = "",
  whatsappNumber = "",
  sourcePage = "/",
  compact = false,
  dark = false,
}: EnquiryFormProps) {
  const [submitState, setSubmitState] = useState<{
    status: "idle" | "success" | "error";
    message?: string;
    submittedValues?: EnquiryFormValues;
  }>({ status: "idle" });

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      property_id: propertyId,
      property_title: propertyTitle,
      interested_property_type: defaultPropertyType,
      preferred_location: defaultLocation,
      budget_range: "",
      message: propertyTitle
        ? `I am interested in "${propertyTitle}". Please share details and site visit availability.`
        : "",
      source_page: sourcePage,
    },
  });

  const watchedName = useWatch({ control, name: "name" });
  const watchedType = useWatch({ control, name: "interested_property_type" });
  const watchedLoc = useWatch({ control, name: "preferred_location" });
  const watchedBudget = useWatch({ control, name: "budget_range" });

  const onSubmit = async (values: EnquiryFormValues) => {
    setSubmitState({ status: "idle" });
    try {
      const payloadData = {
        ...values,
        email: values.email || null,
        property_id: propertyId ?? null,
        property_title: propertyTitle ?? null,
        interested_property_type: values.interested_property_type || null,
        preferred_location: values.preferred_location || null,
        budget_range: values.budget_range || null,
        message: values.message || "",
        source_page: sourcePage,
      };

      const result = await firebaseRepo.createEnquiry(payloadData);

      setSubmitState({
        status: "success",
        message:
          isFirebaseConfigured && result.persisted
            ? "Thank you. Your enquiry has been saved to Firebase and received by our Coimbatore team."
            : "Thank you. Your enquiry has been saved in Admin Preview Mode. Configure Firebase keys in .env.local to sync across devices.",
        submittedValues: values,
      });
      reset({
        name: "",
        phone: "",
        email: "",
        property_id: propertyId,
        property_title: propertyTitle,
        interested_property_type: defaultPropertyType,
        preferred_location: defaultLocation,
        budget_range: "",
        message: "",
        source_page: sourcePage,
      });
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      setSubmitState({
        status: "error",
        message: code.includes("permission-denied")
          ? "Enquiry submission was blocked by Firestore security rules. Please contact us via WhatsApp or phone while we resolve this."
          : err instanceof Error && err.message
          ? `Unable to submit enquiry: ${err.message}`
          : "Network error while sending your enquiry. Please try again.",
      });
    }
  };

  const waMessage = [
    `Hello V.V Properties,`,
    watchedName ? `Name: ${watchedName}` : null,
    propertyTitle ? `Property: ${propertyTitle}` : null,
    watchedType ? `Type: ${watchedType}` : null,
    watchedLoc ? `Preferred Location: ${watchedLoc}` : null,
    watchedBudget ? `Budget: ${watchedBudget}` : null,
    `Please share property details and site visit options.`,
  ]
    .filter(Boolean)
    .join("\n");

  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber?.trim() || "+919994889227",
    waMessage
  );

  const inputBase = cn(
    "w-full rounded-2xl border px-4 py-3 text-[15px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#38BDF8]",
    dark
      ? "bg-white/5 border-white/15 text-white placeholder:text-white/45"
      : "bg-[#F4F7FA] border-[#E2E8F0] text-[#111111] placeholder:text-[#737373]"
  );

  const labelBase = cn(
    "block text-[12px] font-medium uppercase tracking-[0.1em] mb-1.5",
    dark ? "text-white/75" : "text-[#111111]"
  );

  if (submitState.status === "success") {
    return (
      <div
        className={cn(
          "rounded-[24px] p-6 sm:p-8 border",
          dark
            ? "bg-white/5 border-[#38BDF8]/40 text-white"
            : "bg-[#F4F7FA] border-[#38BDF8]/50 text-[#111111]"
        )}
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 text-[#0284C7] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-xl font-medium">Enquiry Submitted</h3>
            <p
              className={cn(
                "mt-1.5 text-[15px]",
                dark ? "text-white/75" : "text-[#737373]"
              )}
            >
              {submitState.message}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setSubmitState({ status: "idle" })}
                className="rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-5 py-2.5 text-sm font-medium transition-colors"
              >
                Send Another Enquiry
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#1FA855] text-white px-5 py-2.5 text-sm font-medium hover:opacity-95 transition-opacity"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Continue on WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {propertyTitle && (
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm border",
            dark
              ? "bg-[#38BDF8]/10 border-[#38BDF8]/30 text-[#E0F2FE]"
              : "bg-[#E0F2FE]/60 border-[#38BDF8]/40 text-[#090D12]"
          )}
        >
          Enquiring about:{" "}
          <span className="font-semibold">{propertyTitle}</span>
        </div>
      )}

      <div
        className={cn(
          "grid gap-4",
          compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
        )}
      >
        <div>
          <label htmlFor="enq-name" className={labelBase}>
            Full Name *
          </label>
          <input
            id="enq-name"
            type="text"
            placeholder="Your full name"
            className={inputBase}
            {...register("name")}
          />
          {errors.name && (
            <p className="mt-1 text-xs text-red-500">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="enq-phone" className={labelBase}>
            Phone / WhatsApp *
          </label>
          <input
            id="enq-phone"
            type="tel"
            placeholder="+91 98XXX XXXXX"
            className={inputBase}
            {...register("phone")}
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-red-500">{errors.phone.message}</p>
          )}
        </div>
      </div>

      <div
        className={cn(
          "grid gap-4",
          compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
        )}
      >
        <div>
          <label htmlFor="enq-email" className={labelBase}>
            Email Address
          </label>
          <input
            id="enq-email"
            type="email"
            placeholder="you@example.com"
            className={inputBase}
            {...register("email")}
          />
          {errors.email && (
            <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
          )}
        </div>

        {!propertyTitle && (
          <div>
            <label htmlFor="enq-type" className={labelBase}>
              Property Type
            </label>
            <select
              id="enq-type"
              className={inputBase}
              {...register("interested_property_type")}
            >
              <option value="">Select property type</option>
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type} className="text-[#111111]">
                  {type}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!propertyTitle && (
        <div
          className={cn(
            "grid gap-4",
            compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
          )}
        >
          <div>
            <label htmlFor="enq-loc" className={labelBase}>
              Preferred Location
            </label>
            <input
              id="enq-loc"
              type="text"
              placeholder="e.g. Saibaba Colony, Saravanampatti"
              className={inputBase}
              {...register("preferred_location")}
            />
          </div>

          <div>
            <label htmlFor="enq-budget" className={labelBase}>
              Budget Range
            </label>
            <select
              id="enq-budget"
              className={inputBase}
              {...register("budget_range")}
            >
              {BUDGET_RANGES.map((range) => (
                <option
                  key={range.value || "all"}
                  value={range.value ? range.label : ""}
                  className="text-[#111111]"
                >
                  {range.value ? range.label : "Select budget range"}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div>
        <label htmlFor="enq-msg" className={labelBase}>
          Message
        </label>
        <textarea
          id="enq-msg"
          rows={compact ? 3 : 4}
          placeholder="Tell us about your requirements, timeline, or preferred site visit date..."
          className={inputBase}
          {...register("message")}
        />
        {errors.message && (
          <p className="mt-1 text-xs text-red-500">{errors.message.message}</p>
        )}
      </div>

      {submitState.status === "error" && (
        <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-sm text-red-700">
          {submitState.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#38BDF8] hover:bg-[#0284C7] text-[#090D12] hover:text-white px-7 py-3.5 text-[15px] font-medium transition-all duration-300 disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Submitting...</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>Submit Enquiry</span>
            </>
          )}
        </button>

        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-[15px] font-medium border transition-colors",
              dark
                ? "border-white/20 text-white hover:border-[#1FA855] hover:bg-[#1FA855]"
                : "border-[#E2E8F0] bg-white text-[#111111] hover:border-[#1FA855] hover:bg-[#1FA855] hover:text-white"
            )}
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp Enquiry</span>
          </a>
        )}
      </div>
    </form>
  );
}
