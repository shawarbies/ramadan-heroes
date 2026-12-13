
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ChildDashboard from "./child-dashboard";

const COOKIE_NAME = "ramadan_child_session";

export default async function ChildHome() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;

  if (!token) redirect("/kids");

  const supabase = await createClient();

  const { data: sessionData, error: sessionError } =
    await supabase.rpc("get_child_session", {
      p_token: token,
    });

  const child = Array.isArray(sessionData)
    ? sessionData[0]
    : sessionData;

  if (sessionError || !child) redirect("/kids");

  const { data: taskData, error: taskError } =
    await supabase.rpc("get_child_task_dashboard", {
      p_token: token,
    });

  if (taskError) {
    console.error("Child task dashboard error:", taskError.message);
    throw new Error("Unable to load your activities. Please try again.");
  }

  const tasks = (taskData || []).map((task: {
    task_id: string;
    task_key: string;
    category: string;
    title: string;
    description: string;
    icon: string;
    points: number;
    completed: boolean;
    total_stars: number;
    completed_today: number;
    total_today: number;
  }) => ({
    task_id: task.task_id,
    task_key: task.task_key,
    category: task.category,
    title: task.title,
    description: task.description,
    icon: task.icon,
    points: task.points,
    completed: task.completed,
  }));


  console.log("TASKS:", JSON.stringify(tasks, null, 2));
  
  const firstTask = taskData?.[0];

  const totalStars = Number(firstTask?.total_stars || 0);
  const completedToday = Number(firstTask?.completed_today || 0);
  const totalTasks = Number(firstTask?.total_today || 0);

  return (
    <ChildDashboard
      child={{
        display_name: child.display_name,
        avatar: child.avatar,
      }}
      tasks={tasks}
      initialStars={totalStars}
      initialCompleted={completedToday}
      totalTasks={totalTasks}
    />
  );
}
