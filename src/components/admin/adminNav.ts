// The admin sidebar's sections and links. Kept apart from AdminSidebar.tsx so
// adding a page is a one-line change here, not growth in the component.
import type { ComponentType } from "react";
import {
  LayoutDashboard,
  Building2,
  BarChart3,
  Sparkles,
  Settings,
  Cpu,
  Users,
  CreditCard,
  Receipt,
  Wifi,
  SlidersHorizontal,
  TrendingUp,
  RefreshCw,
  UserCircle,
  Tag,
  Palette,
  FileBarChart,
  Database,
  Wallet,
  HandCoins,
  Landmark,
  Layers,
  Upload,
  ListChecks,
  CalendarClock,
  CalendarRange,
  Sun,
  Plane,
  ScrollText,
} from "lucide-react";

export type IconComponent = ComponentType<{ size?: number }>;

export type NavItem = {
  href: string;
  label: string;
  icon: IconComponent;
  exact: boolean;
  children?: { href: string; label: string; icon: IconComponent }[];
};

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
      { href: "/admin/reports/monthly", label: "Monthly brief", icon: CalendarRange, exact: true },
      {
        href: "/admin/property",
        label: "Property",
        icon: Building2,
        exact: true,
        children: [
          { href: "/admin/reports/property", label: "Reports", icon: FileBarChart },
          { href: "/admin/property", label: "Units & Tenants", icon: Users },
          { href: "/admin/property/payments", label: "Payments", icon: CreditCard },
          { href: "/admin/property/expenses", label: "Expenses", icon: Receipt },
          { href: "/admin/property/services", label: "Services", icon: Wifi },
          { href: "/admin/property/payees", label: "Payees", icon: UserCircle },
          { href: "/admin/property/service-types", label: "Service Types", icon: Tag },
          { href: "/admin/property/settings", label: "Settings", icon: SlidersHorizontal },
        ],
      },
      {
        href: "/admin/finance",
        label: "Financial Tracker",
        icon: BarChart3,
        exact: false,
        children: [
          { href: "/admin/reports/financial", label: "Reports", icon: FileBarChart },
          { href: "/admin/finance/earnings", label: "Earnings", icon: TrendingUp },
          { href: "/admin/finance/payments", label: "Salaries", icon: Users },
          { href: "/admin/finance/expenses", label: "Expenses", icon: Receipt },
          { href: "/admin/finance/subscriptions", label: "Subscriptions", icon: RefreshCw },
          { href: "/admin/finance/settings", label: "Settings", icon: SlidersHorizontal },
        ],
      },
      {
        href: "/admin/money",
        label: "Money Manager",
        icon: Wallet,
        exact: false,
        children: [
          { href: "/admin/money", label: "Overview", icon: TrendingUp },
          { href: "/admin/money/entries", label: "Ledger", icon: ListChecks },
          { href: "/admin/money/people", label: "People & Loans", icon: HandCoins },
          { href: "/admin/money/accounts", label: "Accounts", icon: Landmark },
          { href: "/admin/money/account-types", label: "Account Types", icon: Layers },
          { href: "/admin/money/categories", label: "Categories", icon: Tag },
          { href: "/admin/money/import", label: "Import CSV", icon: Upload },
        ],
      },
      { href: "/admin/trips", label: "Trips", icon: Plane, exact: false },
      {
        href: "/admin/reports/solar",
        label: "Solar",
        icon: Sun,
        exact: false,
        children: [
          { href: "/admin/reports/solar", label: "Reports", icon: FileBarChart },
          { href: "/admin/settings/solar", label: "Settings", icon: SlidersHorizontal },
        ],
      },
      { href: "/admin/bookings", label: "Bookings", icon: CalendarClock, exact: false },
    ],
  },
  {
    label: "Tools",
    items: [
      { href: "/admin/ai-assistant", label: "AI Assistant", icon: Sparkles, exact: false },
      { href: "/admin/logs", label: "Logs", icon: ScrollText, exact: false },
      { href: "/admin/settings/ai", label: "AI Settings", icon: Cpu, exact: true },
      {
        href: "/admin/settings",
        label: "Settings",
        icon: Settings,
        exact: false,
        children: [
          { href: "/admin/settings", label: "Site Settings", icon: SlidersHorizontal },
          { href: "/admin/settings/appearance", label: "Appearance", icon: Palette },
          { href: "/admin/settings/defaults", label: "Form Defaults", icon: ListChecks },
          { href: "/admin/settings/backup", label: "Backups", icon: Database },
          { href: "/admin/settings/booking", label: "Booking", icon: CalendarClock },
        ],
      },
    ],
  },
];
