import {
  IoHelpCircleOutline,
  IoSettingsOutline,
  IoCloudUploadOutline,
} from "react-icons/io5";

export const navGroups = [
  {
    label: "Overview",
    items: [
      {
        name: "Home",
        url: "/dashboard",
        matches: ["/dashboard"],
      },
      {
        name: "Insights",
        url: "/dashboard/insights",
        matches: ["/dashboard/insights"],
      },
    ],
  },
  {
    label: "Money",
    items: [
      {
        name: "Activity",
        url: "/dashboard/transactions",
        matches: ["/dashboard/transactions"],
      },
      {
        name: "Accounts",
        url: "/dashboard/wallets",
        matches: ["/dashboard/wallets"],
      },
      {
        name: "Debts & Splits",
        url: "/dashboard/debts",
        matches: ["/dashboard/debts"],
      },
    ],
  },
  {
    label: "Plan",
    items: [
      {
        name: "Plan & Autopilot",
        url: "/dashboard/planning",
        matches: ["/dashboard/planning"],
      },
      {
        name: "Budgets",
        url: "/dashboard/budgets",
        matches: ["/dashboard/budgets"],
      },
      {
        name: "Categories",
        url: "/dashboard/categories",
        matches: ["/dashboard/categories"],
      },
    ],
  },
];

export const nav = navGroups.flatMap((group) => group.items);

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
