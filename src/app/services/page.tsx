import type { Metadata } from "next";
import { ServicesViewClient } from "@/components/services/ServicesViewClient";

export const metadata: Metadata = {
  title: "Construction & Development Services",
  description:
    "Explore V.V Properties' real estate development and building services in Coimbatore: Turnkey Construction, DTCP & LPA Approvals, Legal Liaison, Deed Registration, Rent & Lease, and Property Management Consultancy.",
  alternates: { canonical: "/services" },
};

export default function ServicesPage() {
  return <ServicesViewClient />;
}
