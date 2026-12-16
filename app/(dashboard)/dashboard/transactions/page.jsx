import { Suspense } from "react";
import TransactionsWidget from "../../components/TransactionsWidget";

export const metadata = {
  title: "Transactions",
};

export default function Page() {
  return (
    <div className="flex flex-col flex-1 min-h-0">
      <Suspense fallback={null}>
        <TransactionsWidget showSearch={true} showFilters={true} />
      </Suspense>
    </div>
  );
}
