import {
  LayoutDashboard,
  Newspaper,
  TrendingUp,
  Lightbulb,
  Clapperboard,
  CalendarDays,
  BarChart3,
  Brain,
  Target,
  Link2,
  CreditCard,
  Settings,
  Shield,
} from "lucide-react";

export const NAV_GROUPS = [
  {
    label: "Create",
    items: [
      { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/trends", label: "Trend radar", icon: TrendingUp },
      { to: "/research", label: "Topic research", icon: Newspaper },
      { to: "/ideas", label: "Ideas", icon: Lightbulb },
      { to: "/studio", label: "Video studio", icon: Clapperboard },
    ],
  },
  {
    label: "Publish",
    items: [
      { to: "/calendar", label: "Calendar", icon: CalendarDays },
      { to: "/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Grow",
    items: [
      { to: "/coach", label: "Growth Coach", icon: Brain },
      { to: "/competitors", label: "Competitors", icon: Target },
    ],
  },
  {
    label: "Workspace",
    items: [
      { to: "/accounts", label: "Connected accounts", icon: Link2 },
      { to: "/billing", label: "Billing", icon: CreditCard },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

export const ADMIN_ITEM = { to: "/admin", label: "Admin", icon: Shield };

export const MOBILE_TABS = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/trends", label: "Trends", icon: TrendingUp },
  { to: "/studio", label: "Studio", icon: Clapperboard },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
];