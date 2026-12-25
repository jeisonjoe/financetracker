import DashboardLayout from "@/app/(dashboard)/layout";

export const metadata = {
  title: "Import Data",
};

export default function ImportLayout({ children }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
