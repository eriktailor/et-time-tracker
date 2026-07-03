import {
  Action,
  ActionPanel,
  Clipboard,
  Form,
  Icon,
  List,
  showHUD,
  showToast,
  Toast,
  useNavigation,
} from "@raycast/api";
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

  async function updateLog(updated: TimeLog) {
    const newLogs = logs.map((l) => (l.id === updated.id ? updated : l));
    await saveTimeLogs(newLogs);
    setLogs(newLogs);
    await showToast({ style: Toast.Style.Success, title: "Entry updated" });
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
                    <Action.Push
                      title="Edit Entry"
                      icon={Icon.Pencil}
                      shortcut={{ modifiers: ["cmd"], key: "e" }}
                      target={<EditLogForm log={log} projects={projects} onSave={updateLog} />}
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

// Accepts formats like "1h 30m", "1h30m", "90m", "1.5h", "1:30", or a bare number (minutes)
function parseDurationInput(input: string): number | null {
  const trimmed = input.trim().toLowerCase();
  if (trimmed === "") return null;

  const hm = trimmed.match(/^(\d+):(\d{1,2})$/);
  if (hm) return parseInt(hm[1], 10) * 3600 + parseInt(hm[2], 10) * 60;

  let totalSeconds = 0;
  let matched = false;

  const hMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*h/);
  if (hMatch) {
    totalSeconds += parseFloat(hMatch[1]) * 3600;
    matched = true;
  }
  const mMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*m/);
  if (mMatch) {
    totalSeconds += parseFloat(mMatch[1]) * 60;
    matched = true;
  }

  if (!matched) {
    const num = parseFloat(trimmed);
    if (!isNaN(num)) {
      totalSeconds = num * 60;
      matched = true;
    }
  }

  return matched ? Math.round(totalSeconds) : null;
}

function EditLogForm({
  log,
  projects,
  onSave,
}: {
  log: TimeLog;
  projects: Project[];
  onSave: (updated: TimeLog) => Promise<void>;
}) {
  const { pop } = useNavigation();
  const [startTime, setStartTime] = useState<Date | null>(new Date(log.startTime));
  const [durationText, setDurationText] = useState(formatDuration(log.duration));

  const parsedDuration = parseDurationInput(durationText);
  const computedEndTime =
    startTime && parsedDuration !== null ? new Date(startTime.getTime() + parsedDuration * 1000) : null;

  async function handleSubmit(values: { projectId: string; taskLabel: string }) {
    if (!startTime) {
      await showToast({ style: Toast.Style.Failure, title: "Start time is required" });
      return;
    }
    const duration = parseDurationInput(durationText);
    if (duration === null || duration <= 0) {
      await showToast({ style: Toast.Style.Failure, title: "Invalid duration", message: "Try e.g. \"1h 30m\" or \"45m\"" });
      return;
    }
    const project = projects.find((p) => p.id === values.projectId);
    const endTime = new Date(startTime.getTime() + duration * 1000);

    const updated: TimeLog = {
      ...log,
      projectId: values.projectId,
      projectName: project?.name ?? log.projectName,
      taskLabel: values.taskLabel,
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      duration,
    };

    await onSave(updated);
    pop();
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Changes" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Dropdown id="projectId" title="Project" defaultValue={log.projectId}>
        {projects.map((p) => (
          <Form.Dropdown.Item key={p.id} value={p.id} title={p.name} icon={{ source: Icon.Circle, tintColor: p.color }} />
        ))}
      </Form.Dropdown>
      <Form.TextField id="taskLabel" title="Task" defaultValue={log.taskLabel} />
      <Form.DatePicker
        id="startTime"
        title="Start Time"
        type={Form.DatePicker.Type.DateTime}
        value={startTime}
        onChange={setStartTime}
      />
      <Form.TextField
        id="duration"
        title="Duration"
        placeholder="e.g. 1h 30m, 45m, 1.5h"
        value={durationText}
        onChange={setDurationText}
        error={parsedDuration === null ? "Couldn't parse duration" : undefined}
      />
      <Form.Description
        title="End Time"
        text={computedEndTime ? computedEndTime.toLocaleString() : "—"}
      />
    </Form>
  );
}
