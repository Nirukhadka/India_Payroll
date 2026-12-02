import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Talk to Us — Schedule an IndiaPay Demo & Architecture Walkthrough",
  description:
    "Book a personalized walkthrough of IndiaPay's automated Indian payroll, PF/ESI/TDS compliance, and Employee Self-Service portal.",
};

export default function TalkToUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
