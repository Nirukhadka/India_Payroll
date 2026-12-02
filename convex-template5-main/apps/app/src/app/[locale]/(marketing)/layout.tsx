import { Footer } from "@/components/marketing/footer";
import { Header } from "@/components/marketing/header";
import { TopAnnouncementBar } from "@/components/marketing/top-announcement-bar";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <TopAnnouncementBar />
      <Header />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
