export type SecurityType =
  | "US_GOV_0_12M"
  | "US_GOV_1_3Y"
  | "US_GOV_3_7Y"
  | "US_GOV_7_11Y"
  | "US_GOV_OVER_11Y"
  | "MUNICIPAL"
  | "CORPORATE_INVESTMENT_GRADE"
  | "CORPORATE_NON_INVESTMENT_GRADE"
  | "EQUITY_LISTED"
  | "EQUITY_OTC"
  | "MUTUAL_FUND"
  | "OPTIONS"
  | "OTHER";

export interface HaircutScheduleEntry {
  securityType: SecurityType;
  label: string;
  haircutRate: number;
  description: string;
  ruleReference: string;
}

export const HAIRCUT_SCHEDULE: HaircutScheduleEntry[] = [
  {
    securityType: "US_GOV_0_12M",
    label: "U.S. Gov't — 0 to 12 Months",
    haircutRate: 0.0,
    description: "Treasury bills, notes, and bonds with maturity ≤ 12 months",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(A)",
  },
  {
    securityType: "US_GOV_1_3Y",
    label: "U.S. Gov't — 1 to 3 Years",
    haircutRate: 0.015,
    description: "Treasury notes and bonds with maturity > 1 year, ≤ 3 years",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(B)",
  },
  {
    securityType: "US_GOV_3_7Y",
    label: "U.S. Gov't — 3 to 7 Years",
    haircutRate: 0.03,
    description: "Treasury notes and bonds with maturity > 3 years, ≤ 7 years",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(C)",
  },
  {
    securityType: "US_GOV_7_11Y",
    label: "U.S. Gov't — 7 to 11 Years",
    haircutRate: 0.045,
    description: "Treasury bonds with maturity > 7 years, ≤ 11 years",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(D)",
  },
  {
    securityType: "US_GOV_OVER_11Y",
    label: "U.S. Gov't — Over 11 Years",
    haircutRate: 0.06,
    description: "Treasury bonds with maturity > 11 years",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(E)",
  },
  {
    securityType: "MUNICIPAL",
    label: "Municipal Securities",
    haircutRate: 0.07,
    description: "State and local government securities",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(F)",
  },
  {
    securityType: "CORPORATE_INVESTMENT_GRADE",
    label: "Corporate Debt — Investment Grade",
    haircutRate: 0.15,
    description: "Investment-grade corporate bonds (BBB- / Baa3 or better)",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(G)",
  },
  {
    securityType: "CORPORATE_NON_INVESTMENT_GRADE",
    label: "Corporate Debt — Non-Investment Grade",
    haircutRate: 0.30,
    description: "High-yield / below-investment-grade corporate bonds",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(H)",
  },
  {
    securityType: "EQUITY_LISTED",
    label: "Equities — Listed / NASDAQ",
    haircutRate: 0.15,
    description: "Exchange-listed and NASDAQ-traded equity securities",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(J)",
  },
  {
    securityType: "EQUITY_OTC",
    label: "Equities — OTC / Non-Marketable",
    haircutRate: 0.25,
    description: "OTC and non-readily-marketable equity securities",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(K)",
  },
  {
    securityType: "MUTUAL_FUND",
    label: "Mutual Funds",
    haircutRate: 0.15,
    description: "Redeemable investment company shares (mutual funds)",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(L)",
  },
  {
    securityType: "OPTIONS",
    label: "Options",
    haircutRate: 0.25,
    description: "Listed and OTC options on securities and indices",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(M)",
  },
  {
    securityType: "OTHER",
    label: "Other Securities",
    haircutRate: 0.30,
    description: "Securities not otherwise classified",
    ruleReference: "Rule 15c3-1(c)(2)(vi)(N)",
  },
];

export const HAIRCUT_RATE: Record<SecurityType, number> = Object.fromEntries(
  HAIRCUT_SCHEDULE.map((e) => [e.securityType, e.haircutRate])
) as Record<SecurityType, number>;

export const HAIRCUT_LABEL: Record<SecurityType, string> = Object.fromEntries(
  HAIRCUT_SCHEDULE.map((e) => [e.securityType, e.label])
) as Record<SecurityType, string>;

export const MINIMUM_NET_CAPITAL = 250_000; // $250,000 per Rule 15c3-1(a)
export const MAX_AI_RATIO = 15; // 15:1 aggregate indebtedness limit
