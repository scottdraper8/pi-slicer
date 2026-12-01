import type {
  ExtensionAPI,
  ExtensionContext,
  Theme,
  ThemeColor,
} from "@earendil-works/pi-coding-agent";
import {
  type Color,
  type Component,
  colorToRgb,
  rgbColor,
  type TUI,
  truncateToWidth,
  visibleWidth,
} from "@earendil-works/pi-tui";
import { formatGoalElapsed, nextTickDelay } from "./time.js";

const THINKING_COLORS: Record<string, ThemeColor> = {
  off: "thinkingOff",
  minimal: "thinkingMinimal",
  low: "thinkingLow",
  medium: "thinkingMedium",
  high: "thinkingHigh",
  xhigh: "thinkingXhigh",
  max: "thinkingMax",
};
const GOAL_VIEWS: Record<string, { label: string; color: ThemeColor }> = {
  active: { label: "goal active", color: "success" },
  paused: { label: "goal paused", color: "warning" },
  complete: { label: "goal completed", color: "muted" },
  cancelled: { label: "goal cancelled", color: "error" },
};
const GOAL_CHANNEL = "rosetta:goal";
const GOAL_REQUEST_CHANNEL = "rosetta:goal:request";
const LIGHT_TEXT = rgbColor(248, 248, 248);
const DARK_TEXT = rgbColor(28, 28, 28);
const MIN_GAP = 2;

interface GoalSnapshot {
  status: string;
  usedSeconds: number;
  activeSince: number | null;
}

function channel(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(color: Color): number {
  const { r, g, b } = colorToRgb(color);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function pill(theme: Theme, label: string, color: ThemeColor): string {
  const background = theme.colors[color];
  return theme.style(` ${label} `, {
    bg: background,
    fg: relativeLuminance(background) > 0.179 ? DARK_TEXT : LIGHT_TEXT,
  });
}

function parseSnapshot(data: unknown): GoalSnapshot | null {
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  if (typeof record.status !== "string" || !GOAL_VIEWS[record.status]) return null;
  const used =
    typeof record.usedSeconds === "number" && Number.isFinite(record.usedSeconds)
      ? record.usedSeconds
      : 0;
  const since =
    typeof record.activeSince === "number" && Number.isFinite(record.activeSince)
      ? record.activeSince
      : null;
  return { status: record.status, usedSeconds: Math.max(0, used), activeSince: since };
}

function elapsed(goal: GoalSnapshot, now: number): number {
  const open =
    goal.status === "active" && goal.activeSince !== null
      ? Math.max(0, (now - goal.activeSince) / 1000)
      : 0;
  return goal.usedSeconds + open;
}

function fitWidth(text: string, width: number): string {
  const current = visibleWidth(text);
  if (current > width) return truncateToWidth(text, width, "…");
  if (current < width) return text + " ".repeat(width - current);
  return text;
}

function joinFooterLine(left: string, right: string, width: number): string {
  if (!right) return fitWidth(left, width);
  const leftWidth = visibleWidth(left);
  const rightWidth = visibleWidth(right);
  if (leftWidth + MIN_GAP + rightWidth > width) return fitWidth(left, width);
  return left + " ".repeat(width - leftWidth - rightWidth) + right;
}

interface FooterData {
  getGitBranch(): string | null;
  onBranchChange(callback: () => void): () => void;
}

class ThemedFooter implements Component {
  private goal: GoalSnapshot | null = null;
  private tick: ReturnType<typeof setTimeout> | undefined;
  private unsubscribers: Array<() => void> = [];
  private readonly tui: TUI;
  private readonly theme: Theme;
  private readonly footerData: FooterData;
  private readonly getCtx: () => ExtensionContext | null;

  constructor(
    tui: TUI,
    theme: Theme,
    footerData: FooterData,
    getCtx: () => ExtensionContext | null,
    pi: ExtensionAPI,
  ) {
    this.tui = tui;
    this.theme = theme;
    this.footerData = footerData;
    this.getCtx = getCtx;
    this.unsubscribers.push(footerData.onBranchChange(() => this.tui.requestRender()));
    this.unsubscribers.push(
      pi.events.on(GOAL_CHANNEL, (data) => this.setGoal(parseSnapshot(data))),
    );
    pi.events.emit(GOAL_REQUEST_CHANNEL, null);
  }

  private setGoal(goal: GoalSnapshot | null): void {
    this.goal = goal;
    this.schedule();
    this.tui.requestRender();
  }

  private schedule(): void {
    if (this.tick) clearTimeout(this.tick);
    this.tick = undefined;
    const goal = this.goal;
    if (goal?.status !== "active" || goal.activeSince === null) return;
    this.tick = setTimeout(
      () => {
        this.tui.requestRender();
        this.schedule();
      },
      nextTickDelay(elapsed(goal, Date.now())),
    );
    this.tick.unref?.();
  }

  private leftPills(): string {
    const ctx = this.getCtx();
    const theme = this.theme;
    const pills: string[] = [];
    const branch = this.footerData.getGitBranch();
    const cwd = (ctx?.cwd || process.cwd()).split("/").slice(-2).join("/");
    pills.push(pill(theme, branch ? `${cwd}  ${branch}` : cwd, "accent"));

    const model = ctx?.model;
    if (model) pills.push(pill(theme, `${model.provider} ${model.id}`, "customMessageLabel"));

    const thinking = ctx?.thinkingLevel;
    if (thinking && thinking !== "off")
      pills.push(pill(theme, thinking, THINKING_COLORS[thinking] ?? "thinkingText"));

    const usage = ctx?.getContextUsage?.();
    const pct = usage?.percent != null ? Math.round(usage.percent) : null;
    if (pct != null) pills.push(pill(theme, `${pct}%`, pct > 80 ? "error" : "success"));
    return pills.join("");
  }

  private goalPill(maxWidth: number): string {
    const goal = this.goal;
    if (!goal || maxWidth <= 0) return "";
    const view = GOAL_VIEWS[goal.status];
    if (!view) return "";
    const label =
      goal.status === "active"
        ? `${view.label} ${formatGoalElapsed(elapsed(goal, Date.now()))}`
        : view.label;
    const rendered = pill(this.theme, label, view.color);
    return visibleWidth(rendered) <= maxWidth ? rendered : "";
  }

  render(width: number): string[] {
    const safeWidth = Number.isFinite(width) ? Math.max(0, Math.floor(width)) : 0;
    if (safeWidth === 0) return [""];
    let left = "";
    try {
      left = this.leftPills();
    } catch {
      left = "";
    }
    let right = "";
    try {
      right = this.goalPill(safeWidth - visibleWidth(left) - MIN_GAP);
    } catch {
      right = "";
    }
    return [joinFooterLine(left, right, safeWidth)];
  }

  invalidate(): void {}

  dispose(): void {
    if (this.tick) clearTimeout(this.tick);
    this.tick = undefined;
    for (const unsubscribe of this.unsubscribers) unsubscribe();
    this.unsubscribers = [];
  }
}

export default function (pi: ExtensionAPI): void {
  let currentCtx: ExtensionContext | null = null;

  pi.on("session_start", async (_event, ctx) => {
    currentCtx = ctx;
    ctx.ui.setFooter(
      (tui, theme, footerData) => new ThemedFooter(tui, theme, footerData, () => currentCtx, pi),
    );
  });

  pi.on("model_select", (_event, ctx) => {
    currentCtx = ctx;
  });
  pi.on("thinking_level_select", (_event, ctx) => {
    currentCtx = ctx;
  });
  pi.on("turn_end", async (_event, ctx) => {
    currentCtx = ctx;
  });
}
