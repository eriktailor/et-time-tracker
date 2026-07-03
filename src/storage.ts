import { getPreferenceValues, LocalStorage } from "@raycast/api";
import type { ActiveTimer, Project, TimeLog } from "./types";

export async function getProjects(): Promise<Project[]> {
  const raw = await LocalStorage.getItem<string>("projects");
  return raw ? JSON.parse(raw) : [];
}

export async function saveProjects(projects: Project[]): Promise<void> {
  await LocalStorage.setItem("projects", JSON.stringify(projects));
}

export async function getTimeLogs(): Promise<TimeLog[]> {
  const raw = await LocalStorage.getItem<string>("time_logs");
  return raw ? JSON.parse(raw) : [];
}

export async function saveTimeLogs(logs: TimeLog[]): Promise<void> {
  await LocalStorage.setItem("time_logs", JSON.stringify(logs));
}

export async function getActiveTimer(): Promise<ActiveTimer | null> {
  const raw = await LocalStorage.getItem<string>("active_timer");
  return raw ? JSON.parse(raw) : null;
}

export async function setActiveTimer(timer: ActiveTimer | null): Promise<void> {
  if (timer) {
    await LocalStorage.setItem("active_timer", JSON.stringify(timer));
  } else {
    await LocalStorage.removeItem("active_timer");
  }
}

export async function stopActiveTimer(): Promise<TimeLog | null> {
  const timer = await getActiveTimer();
  if (!timer) return null;

  const endTime = new Date().toISOString();
  const duration = Math.floor(
    (new Date(endTime).getTime() - new Date(timer.startTime).getTime()) / 1000,
  );

  const log: TimeLog = {
    id: `${Date.now()}`,
    projectId: timer.projectId,
    projectName: timer.projectName,
    taskLabel: timer.taskLabel,
    startTime: timer.startTime,
    endTime,
    duration,
  };

  const logs = await getTimeLogs();
  await saveTimeLogs([log, ...logs]);
  await setActiveTimer(null);

  return log;
}

export function getMaxSessionSeconds(): number {
  const { maxSessionHours } = getPreferenceValues<{
    maxSessionHours?: string;
  }>();
  const hours = Number(maxSessionHours);
  return (Number.isFinite(hours) && hours > 0 ? hours : 8) * 3600;
}

// Stops the active timer if it has been running longer than the configured
// max session length, so a forgotten timer (e.g. left running through sleep
// or overnight) doesn't silently rack up unbounded hours.
export async function autoStopIfExpired(): Promise<TimeLog | null> {
  const timer = await getActiveTimer();
  if (!timer) return null;

  const elapsed = (Date.now() - new Date(timer.startTime).getTime()) / 1000;
  if (elapsed < getMaxSessionSeconds()) return null;

  return stopActiveTimer();
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
