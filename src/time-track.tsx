import { Action, ActionPanel, Form, Icon, List, popToRoot, showHUD, showToast, Toast } from "@raycast/api";
import { useEffect, useState } from "react";
import { getActiveTimer, getProjects, setActiveTimer } from "./storage";
import type { ActiveTimer, Project } from "./types";

export default function StartTracking() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeTimer, setActiveTimerState] = useState<ActiveTimer | null>(null);

  useEffect(() => {
    Promise.all([getProjects(), getActiveTimer()]).then(([projs, timer]) => {
      setProjects(projs);
      setActiveTimerState(timer);
      setLoading(false);
    });
  }, []);

  if (selectedProject) {
    return <TaskLabelForm project={selectedProject} />;
  }

  return (
    <List isLoading={loading} searchBarPlaceholder="Search projects...">
      {activeTimer && (
        <List.Section title="Active Timer">
          <List.Item
            title={activeTimer.taskLabel}
            subtitle={activeTimer.projectName}
            icon={{ source: Icon.Clock, tintColor: activeTimer.projectColor }}
            accessories={[{ text: "Timer running — stop it first" }]}
          />
        </List.Section>
      )}
      <List.Section title={activeTimer ? "Projects" : ""}>
        {!loading && projects.length === 0 ? (
          <List.Item
            title="No projects yet"
            subtitle="Open 'Manage Projects' to add one"
            icon={Icon.Plus}
          />
        ) : (
          projects.map((project) => (
            <List.Item
              key={project.id}
              title={project.name}
              icon={{ source: Icon.Circle, tintColor: project.color }}
              actions={
                <ActionPanel>
                  {!activeTimer ? (
                    <Action
                      title="Select Project"
                      icon={Icon.Play}
                      onAction={() => setSelectedProject(project)}
                    />
                  ) : (
                    <Action
                      title="Stop Active Timer First"
                      icon={Icon.Stop}
                      onAction={async () => {
                        await showToast({
                          style: Toast.Style.Failure,
                          title: "A timer is already running",
                          message: "Stop it from the menu bar before starting a new one.",
                        });
                      }}
                    />
                  )}
                </ActionPanel>
              }
            />
          ))
        )}
      </List.Section>
    </List>
  );
}

function TaskLabelForm({ project }: { project: Project }) {
  async function handleSubmit(values: { taskLabel: string }) {
    const label = values.taskLabel.trim();
    if (!label) {
      await showToast({ style: Toast.Style.Failure, title: "Task label is required" });
      return;
    }

    const timer: ActiveTimer = {
      projectId: project.id,
      projectName: project.name,
      projectColor: project.color,
      taskLabel: label,
      startTime: new Date().toISOString(),
    };

    await setActiveTimer(timer);
    await showHUD(`⏱ Tracking: ${label}`);
    await popToRoot();
  }

  return (
    <Form
      navigationTitle={`Track time — ${project.name}`}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Start Tracking" icon={Icon.Play} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Description
        title="Project"
        text={project.name}
      />
      <Form.TextField
        id="taskLabel"
        title="Task"
        placeholder="What are you working on?"
        autoFocus
      />
    </Form>
  );
}
