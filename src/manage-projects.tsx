import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Form,
  Icon,
  List,
  confirmAlert,
  showToast,
  Toast,
  useNavigation,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { getProjects, saveProjects } from "./storage";
import { COLORS, Project } from "./types";

export default function ManageProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const { push } = useNavigation();

  async function loadProjects() {
    setLoading(true);
    const projs = await getProjects();
    setProjects(projs);
    setLoading(false);
  }

  useEffect(() => {
    loadProjects();
  }, []);

  async function deleteProject(project: Project) {
    const confirmed = await confirmAlert({
      title: `Delete "${project.name}"?`,
      message: "This will not delete its time logs.",
      primaryAction: { title: "Delete", style: Alert.ActionStyle.Destructive },
    });

    if (!confirmed) return;

    const updated = projects.filter((p) => p.id !== project.id);
    await saveProjects(updated);
    setProjects(updated);
    await showToast({ style: Toast.Style.Success, title: "Project deleted" });
  }

  return (
    <List isLoading={loading} searchBarPlaceholder="Search projects...">
      <List.Item
        title="Add New Project"
        icon={{ source: Icon.Plus, tintColor: Color.Green }}
        actions={
          <ActionPanel>
            <Action
              title="Add Project"
              icon={Icon.Plus}
              onAction={() => push(<ProjectForm onSave={loadProjects} />)}
            />
          </ActionPanel>
        }
      />
      {projects.map((project) => (
        <List.Item
          key={project.id}
          title={project.name}
          icon={{ source: Icon.Circle, tintColor: project.color }}
          accessories={[{ text: project.color }]}
          actions={
            <ActionPanel>
              <Action
                title="Edit Project"
                icon={Icon.Pencil}
                onAction={() => push(<ProjectForm project={project} onSave={loadProjects} />)}
              />
              <Action
                title="Delete Project"
                icon={Icon.Trash}
                style={Action.Style.Destructive}
                onAction={() => deleteProject(project)}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}

function ProjectForm({ project, onSave }: { project?: Project; onSave: () => void }) {
  const { pop } = useNavigation();

  async function handleSubmit(values: { name: string; color: string }) {
    const name = values.name.trim();
    if (!name) {
      await showToast({ style: Toast.Style.Failure, title: "Project name is required" });
      return;
    }

    const projects = await getProjects();

    if (project) {
      const updated = projects.map((p) =>
        p.id === project.id ? { ...p, name, color: values.color } : p
      );
      await saveProjects(updated);
    } else {
      const newProject: Project = { id: `${Date.now()}`, name, color: values.color };
      await saveProjects([...projects, newProject]);
    }

    await showToast({
      style: Toast.Style.Success,
      title: project ? "Project updated" : "Project created",
    });

    onSave();
    pop();
  }

  return (
    <Form
      navigationTitle={project ? "Edit Project" : "Add Project"}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={project ? "Save Changes" : "Create Project"}
            icon={project ? Icon.Check : Icon.Plus}
            onSubmit={handleSubmit}
          />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="name"
        title="Name"
        placeholder="e.g. Client Website"
        defaultValue={project?.name ?? ""}
        autoFocus
      />
      <Form.Dropdown id="color" title="Color" defaultValue={project?.color ?? COLORS[0].value}>
        {COLORS.map((c) => (
          <Form.Dropdown.Item
            key={c.value}
            value={c.value}
            title={c.name}
            icon={{ source: Icon.Circle, tintColor: c.value }}
          />
        ))}
      </Form.Dropdown>
    </Form>
  );
}
