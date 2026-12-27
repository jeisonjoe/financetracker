export const metadata = {
  title: "FinTrack — Personal Finance, Reconciled",
  description:
    "See where your money actually goes. Separate real expenses from transfers, track UPI spends, plan your cashflow, and stay ahead of every bill.",
};

export default function LandingLayout({ children }) {
  return (
    <div
      className="min-h-screen w-full overflow-x-clip selection:bg-white/15 selection:text-[#F4F4F5]"
      style={{
        backgroundColor: "#0A0A0B",
        color: "#F4F4F5",
        colorScheme: "dark",
      }}
    >
      {children}
    </div>
  );
}
