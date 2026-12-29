export type Run = {
  capture?: string;
  inputMode?: string;
  exit?: number;
  promptHash: string;
  promptText?: string;
  assetHash?: string;
  usageReports?: number;
  turnAcceptedSeconds?: number;
  firstUsageSeconds?: number;
  lastUsageSeconds?: number;
  workerLimit?: number;
  hostCores?: number;
  hostLoad1?: number;
  hostLoad1Max?: number;
  hostLoadOverride?: boolean;
  attempt?: number;
  id: string;
  company: string;
  model: string;
  name: string;
  agent: string;
  agentVersion?: string;
  engineHash?: string;
  started: string;
  effort: string;
  prompt: string;
  iteration: number;
  seconds: number;
  wallSeconds?: number;
  wallSecondsEstimated?: boolean;
  wallClockAdjusted?: boolean;
  timingComparable?: boolean;
  timingNote?: string;
  limitSeconds?: number;
  firstOutput?: number;
  partialUsage?: boolean;
  savedSeconds?: number;
  total: number | null;
  input: number | null;
  output: number | null;
  cached: number | null;
  reasoning: number | null;
  calls: number | null;
  protocol?: string;
  variant?: string;
  sharedDraft?: string;
  selectedStage?: string;
  requestBudgets?: {
    stage: string;
    tokenLimit: number;
    thinkingBudget: number;
  }[];
  cost: number | null;
  estimate?: string;
  missing?: boolean;
  interruption?: string;
  lines: number;
  bytes: number;
  sha256: string;
  test?: {
    canvasMs?: number;
    visibleMs?: number;
    fps?: number;
    minFps?: number;
    performanceReliable?: boolean;
    captureMode?: string;
    checks?: {
      name: string;
      startup?: { attempts: number; failures: number; errorHashes: string[] };
      status: "passed" | "failed" | "inconclusive";
      testedAt?: string;
    }[];
    draws?: number;
    triangles?: number;
    errors: number;
    audio?: { checked: boolean; stopChecked: boolean; testedAt?: string };
    firstError?: string;
    browser: string;
  };
};
export type Prompt = {
  collection: string;
  rules: string;
  idea?: string;
  controls?: boolean;
  panel?: [number, number];
  assetHash?: string;
  game: boolean;
  asset?: string;
  class: string;
  subclass: string;
  style?: string;
  id: string;
  name: string;
  text: string;
  hash: string;
};
export const families = ["luna", "terra", "sol", "astra"] as const;
export type Family = (typeof families)[number];
export type ProgressState =
  "verified" | "saved" | "running" | "queued" | "held";
export type EarlierAttempt = Pick<
  Run,
  "seconds" | "input" | "output" | "cost" | "partialUsage"
> & { outcome: string };
export type HeldTotals = {
  count: number;
  timed: number;
  seconds: number;
  reported: number;
  input: number;
  output: number;
  partial: number;
  priced: number;
  partialPrices: number;
  cost: number;
};
export type Matrix = {
  heldBreakdown?: Record<string, Partial<Record<Family, HeldTotals>>>;
  earlierAttempts?: Record<string, EarlierAttempt[]>;
  updated: string;
  paused?: boolean;
  models: Record<Family, string>;
  states: Record<string, Partial<Record<Family, ProgressState>>>;
  retries: number;
  firstDelivery?: {
    prompts: string[];
    outcomes: Record<
      Family,
      { finished: number; deadline: number; held: number }
    >;
  };
  attempts?: Record<
    Family,
    {
      finished: number;
      firstPass: number;
      failed: number;
      retried: number;
      timedOut: number;
      seconds: number;
      reported: number;
      partial: number;
      tokens: number;
      priced: number;
      cost: number;
    }
  >;
};
export type Archive = {
  prompts: Prompt[];
  runs: Run[];
  progress: Matrix;
  reports?: Record<string, string>;
};
