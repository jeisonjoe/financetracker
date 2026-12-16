import {
  IoHelpCircleOutline,
  IoSettingsOutline,
  IoCloudUploadOutline,
} from "react-icons/io5";

export const nav = [
  {
    name: "Home",
    url: "/dashboard",
    matches: ["/dashboard", "/dashboard/insights"],
  },
  {
    name: "Activity",
    url: "/dashboard/transactions",
    matches: ["/dashboard/transactions", "/dashboard/debts"],
  },
  {
    name: "Plan",
    url: "/dashboard/planning",
    matches: ["/dashboard/planning", "/dashboard/budgets", "/dashboard/categories"],
  },
  {
    name: "Wealth",
    url: "/dashboard/wallets",
    matches: ["/dashboard/wallets"],
  },
];

export const ROUTE_TITLES = {
  "/dashboard": "Home",
  "/dashboard/insights": "Insights",
  "/dashboard/transactions": "Activity",
  "/dashboard/debts": "Debts & Splits",
  "/dashboard/planning": "Plan",
  "/dashboard/budgets": "Budgets",
  "/dashboard/categories": "Categories",
  "/dashboard/wallets": "Wealth",
  "/dashboard/preferences": "Preferences",
  "/import": "Import Data",
  "/help": "Help",
};

export const navBottom = [
  {
    name: "Import Data",
    url: "/import",
    icon: IoCloudUploadOutline,
  },
  {
    name: "Preferences",
    url: "/dashboard/preferences",
    icon: IoSettingsOutline,
  },
  {
    name: "Help",
    url: "/help",
    icon: IoHelpCircleOutline,
  },
];
