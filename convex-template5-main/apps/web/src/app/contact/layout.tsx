import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us — IndiaPay Enterprise HRMS & Payroll",
  description:
    "Get in touch with IndiaPay for product inquiries, statutory compliance questions, enterprise procurement, and partner alliances.",
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
