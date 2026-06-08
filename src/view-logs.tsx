import { Action, ActionPanel, Clipboard, Icon, List, showHUD, showToast, Toast } from "@raycast/api";
import { useEffect, useState } from "react";
import { getProjects, getTimeLogs, formatDuration, saveTimeLogs } from "./storage";
import type { Project, TimeLog } from "./types";

export default function ViewLogs() {
  const [logs, setLogs] = useState<TimeLog[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadData() {
    const [fetchedLogs, fetchedProjects] = await Promise.all([getTimeLogs(), getProjects()]);
    setLogs(fetchedLogs);
    setProjects(fetchedProjects);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function deleteLog(id: string) {
    const updated = logs.filter((l) => l.id !== id);
    await saveTimeLogs(updated);
    setLogs(updated);
    await showToast({ style: Toast.Style.Success, title: "Entry deleted" });
  }

  const projectMap = Object.fromEntries(projects.map((p) => [p.id, p]));

  // Group logs by date (most recent first)
  const grouped: Record<string, TimeLog[]> = {};
  for (const log of logs) {
    const date = new Date(log.startTime).toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(log);
  }

  const sections = Object.entries(grouped);

  function formatLogEntry(log: TimeLog): string {
    const date = new Date(log.startTime).toLocaleDateString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const startTime = new Date(log.startTime).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const endTime = new Date(log.endTime).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `[${date}] ${log.projectName} — ${log.taskLabel} (${startTime}–${endTime}, ${formatDuration(log.duration)})`;
  }

  async function copyAllLogs() {
    if (logs.length === 0) {
      await showToast({ style: Toast.Style.Failure, title: "No logs to copy" });
      return;
    }
    const text = logs.map(formatLogEntry).join("\n");
    await Clipboard.copy(text);
    await showHUD("Copied all logs");
  }

  return (
    <List isLoading={loading} searchBarPlaceholder="Search logs...">
      {logs.length === 0 && !loading && (
        <List.EmptyView
          title="No time logs yet"
          description="Start tracking to see your logs here"
          icon={Icon.Clock}
        />
      )}
      {sections.map(([date, dateLogs]) => (
        <List.Section key={date} title={date}>
          {dateLogs.map((log) => {
            const project = projectMap[log.projectId];
            const color = project?.color ?? "#98989D";
            const startTime = new Date(log.startTime).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            });
            const endTime = new Date(log.endTime).toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <List.Item
                key={log.id}
                title={log.taskLabel}
                subtitle={log.projectName}
                icon={{ source: Icon.Circle, tintColor: color }}
                accessories={[
                  { text: `${startTime}–${endTime}` },
                  { tag: { value: formatDuration(log.duration), color } },
                ]}
                actions={
                  <ActionPanel>
                    <Action
                      title="Copy Entry"
                      icon={Icon.Clipboard}
                      onAction={async () => {
                        await Clipboard.copy(formatLogEntry(log));
                        await showHUD("Copied to clipboard");
                      }}
                    />
                    <Action
                      title="Copy All Logs"
                      icon={Icon.List}
                      onAction={copyAllLogs}
                    />
                    <Action
                      title="Delete Entry"
                      icon={Icon.Trash}
                      style={Action.Style.Destructive}
                      shortcut={{ modifiers: ["ctrl"], key: "x" }}
                      onAction={() => deleteLog(log.id)}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ))}
    </List>
  );
}
