// ── Auth ────────────────────────────────────────────────────
export interface Token {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface UserResponse {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  auth_provider: string;
  avatar_url: string | null;
}

// ── Habits ──────────────────────────────────────────────────
export interface Habit {
  id: string;
  name: string;
  description: string | null;
  category: string;
  frequency: string;
  target_value: number;
  unit: string;
  color: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  date: string;
  value: number;
  notes: string | null;
  created_at: string;
}

// ── Dashboard ───────────────────────────────────────────────
export interface DashboardStats {
  total_habits: number;
  active_habits: number;
  today_completion_rate: number;
  current_streak: number;
  best_streak: number;
  weekly_completion_rate: number;
  monthly_completion_rate: number;
}

export interface HabitStreak {
  habit_id: string;
  habit_name: string;
  current_streak: number;
  best_streak: number;
  total_completions: number;
  completion_rate: number;
}

export interface DailySnapshot {
  date: string;
  total_habits: number;
  completed: number;
  completion_rate: number;
}

export interface MonthlyReport {
  month: string;
  total_habits: number;
  avg_daily_completion_rate: number;
  best_day: string;
  worst_day: string;
  habit_streaks: HabitStreak[];
  daily_snapshots: DailySnapshot[];
  improvement_vs_last_month: number | null;
}

// ── OKRs ────────────────────────────────────────────────────
export interface KeyResult {
  id: string;
  objective_id: string;
  title: string;
  target_value: number;
  current_value: number;
  unit: string;
  progress: number;
}

export interface Objective {
  id: string;
  title: string;
  description: string | null;
  period: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  key_results: KeyResult[];
  overall_progress: number;
}

// ── AI Agent ────────────────────────────────────────────────
export interface AIHabit {
  name: string;
  description: string;
  category: string;
  frequency: string;
  target_value: number;
  unit: string;
  color: string;
  priority: string;
}

export interface AIKeyResult {
  title: string;
  target_value: number;
  unit: string;
}

export interface AIObjective {
  title: string;
  description: string;
  period: string;
  key_results: AIKeyResult[];
}

export interface AIMilestone {
  title: string;
  target_date: string;
  description: string;
}

export interface AIPlanData {
  goal_summary: string;
  reasoning: string;
  habits: AIHabit[];
  objectives: AIObjective[];
  milestones: AIMilestone[];
  weekly_schedule: Record<string, string[]>;
  coaching_notes: string;
}

export interface AIPlanResponse {
  id: string;
  user_prompt: string;
  parsed_goal: string;
  plan: AIPlanData;
  status: string;
  version: number;
  created_at: string;
}

export interface AIPlanListItem {
  id: string;
  user_prompt: string;
  parsed_goal: string;
  status: string;
  version: number;
  created_at: string;
}

export interface AIApplyResponse {
  message: string;
  habits_created: number;
  objectives_created: number;
}

export interface AICoachingResponse {
  response: string;
  suggestions: string[];
}
