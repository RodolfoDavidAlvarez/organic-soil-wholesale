export function resolveGuide(guideKey?: string): { source: string; title: string; path: string };
export function captureGuideLead(input: Record<string, unknown>): Promise<{
  ok: boolean;
  bot?: boolean;
  status?: number;
  error?: string;
  emailSent?: boolean;
  guidePath?: string;
  message?: string;
}>;
