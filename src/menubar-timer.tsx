import { Icon, MenuBarExtra, open, showHUD } from "@raycast/api";
import {
  autoStopIfExpired,
  formatDuration,
  formatElapsed,
  getActiveTimer,
  getTimeLogs,
  stopActiveTimer,
} from "./storage";
import { useEffect, useState } from "react";
import type { ActiveTimer, TimeLog } from "./types";

export default function MenubarTimer() {
  const [timer, setTimer] = useState<ActiveTimer | null | undefined>(undefined);
  const [elapsed, setElapsed] = useState(0);
  const [recentLogs, setRecentLogs] = useState<TimeLog[]>([]);

  async function loadTimer() {
    const autoStopped = await autoStopIfExpired();
    if (autoStopped) {
      await showHUD(
        `⏱ Auto-stopped (ran too long): ${autoStopped.taskLabel} — ${formatDuration(autoStopped.duration)}`,
      );
    }

    const active = await getActiveTimer();
    setTimer(active);

    if (active) {
      setElapsed(
        Math.floor((Date.now() - new Date(active.startTime).getTime()) / 1000),
      );
    }

    const logs = await getTimeLogs();
    setRecentLogs(logs.slice(0, 5));
  }

  useEffect(() => {
    loadTimer();
  }, []);

  // Tick elapsed time every second while timer is active
  useEffect(() => {
    if (!timer) return;
    const interval = setInterval(() => {
      setElapsed((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timer]);

  async function handleStop() {
    const log = await stopActiveTimer();
    if (log) {
      await showHUD(
        `Saved: ${log.taskLabel} — ${formatDuration(log.duration)}`,
      );
    }
    setTimer(null);
    setElapsed(0);
    const logs = await getTimeLogs();
    setRecentLogs(logs.slice(0, 5));
  }

  // Not loaded yet — render nothing to avoid flicker
  if (timer === undefined) return null;

  const isActive = timer !== null;

  return (
    <MenuBarExtra
      icon={{ source: "extension-icon.png" }}
      title={isActive ? formatElapsed(elapsed) : undefined}
      tooltip={
        isActive
          ? `${timer.projectName} — ${timer.taskLabel}`
          : "No timer running"
      }
    >
      {isActive ? (
        <>
          <MenuBarExtra.Section
            title={`${timer.projectName} — ${timer.taskLabel}`}
          >
            <MenuBarExtra.Item
              title="Stop Timer"
              icon={Icon.Stop}
              shortcut={{ modifiers: ["cmd"], key: "." }}
              onAction={handleStop}
            />
          </MenuBarExtra.Section>
        </>
      ) : (
        <MenuBarExtra.Section title="No timer running">
          <MenuBarExtra.Item
            title="Start Time Tracking"
            icon={Icon.Play}
            onAction={() =>
              open("raycast://extensions/erno_szabo/et-time-tracker/time-track")
            }
          />
        </MenuBarExtra.Section>
      )}

      {recentLogs.length > 0 && (
        <MenuBarExtra.Section title="Recent">
          {recentLogs.map((log) => {
            const date = new Date(log.startTime).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });
            return (
              <MenuBarExtra.Item
                key={log.id}
                title={log.taskLabel}
                subtitle={`${log.projectName} · ${date} · ${formatDuration(log.duration)}`}
                icon={Icon.Circle}
              />
            );
          })}
        </MenuBarExtra.Section>
      )}

      <MenuBarExtra.Section>
        <MenuBarExtra.Item
          title="View All Logs"
          icon={Icon.List}
          onAction={() =>
            open("raycast://extensions/erno_szabo/et-time-tracker/view-logs")
          }
        />
        <MenuBarExtra.Item
          title="Manage Projects"
          icon={Icon.Person}
          onAction={() =>
            open(
              "raycast://extensions/erno_szabo/et-time-tracker/manage-projects",
            )
          }
        />
      </MenuBarExtra.Section>
    </MenuBarExtra>
  );
}
