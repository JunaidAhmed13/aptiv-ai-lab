import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="w-full max-w-none flex-1 px-5 py-7 sm:px-8 lg:px-10 xl:px-12">
          {children}
        </main>
      </div>
    </div>
  );
}
