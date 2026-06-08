export interface Project {
  id: string;
  name: string;
  color: string;
}

export interface TimeLog {
  id: string;
  projectId: string;
  projectName: string;
  taskLabel: string;
  startTime: string;
  endTime: string;
  duration: number; // seconds
}

export interface ActiveTimer {
  projectId: string;
  projectName: string;
  projectColor: string;
  taskLabel: string;
  startTime: string;
}

export const COLORS: { name: string; value: string }[] = [
  { name: "Red", value: "#FF453A" },
  { name: "Orange", value: "#FF9F0A" },
  { name: "Yellow", value: "#FFD60A" },
  { name: "Green", value: "#30D158" },
  { name: "Teal", value: "#5AC8FA" },
  { name: "Blue", value: "#0A84FF" },
  { name: "Indigo", value: "#5E5CE6" },
  { name: "Purple", value: "#BF5AF2" },
  { name: "Pink", value: "#FF375F" },
  { name: "Gray", value: "#98989D" },
];
