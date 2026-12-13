export type Severity = "high" | "medium" | "low";

export interface Finding {
  id: string;
  severity: Severity;
  title: string; // short, plain-English problem
  evidence: string; // the measured fact
  impact: string; // why it costs the business customers
  fix: string; // what the agency would do
}

export interface Pass {
  id: string;
  title: string;
}

export interface Screenshots {
  mobile?: string; // data: URI
  desktop?: string;
}

export interface SpeedResult {
  source: "pagespeed" | "timing";
  mobileScore?: number; // 0-100
  desktopScore?: number;
  lcpSeconds?: number;
  responseSeconds: number;
}

export interface AuditResult {
  url: string; // final URL after redirects
  businessName: string;
  platform?: string;
  score: number; // 0-100 overall health
  findings: Finding[];
  passes: Pass[];
  speed: SpeedResult;
  screenshots: Screenshots;
  pageSummary: string; // trimmed visible text for the proposal writer
  checkedAt: string;
}
