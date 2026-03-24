from datetime import date, timedelta
from collections import defaultdict

from sqlalchemy.orm import Session

from ..models.habit import Habit, HabitLog
from ..schemas.dashboard import (
    DashboardStats, HabitStreak, DailySnapshot, MonthlyReport,
)


def get_dashboard_stats(db: Session, user_id: str) -> DashboardStats:
    habits = db.query(Habit).filter(Habit.user_id == user_id, Habit.is_active == True).all()
    total_active = len(habits)

    if total_active == 0:
        return DashboardStats(
            total_habits=db.query(Habit).filter(Habit.user_id == user_id).count(),
            active_habits=0,
            today_completion_rate=0,
            current_streak=0,
            best_streak=0,
            weekly_completion_rate=0,
            monthly_completion_rate=0,
        )

    today_str = date.today().isoformat()
    habit_ids = [h.id for h in habits]

    # Today's completion
    today_logs = db.query(HabitLog).filter(
        HabitLog.habit_id.in_(habit_ids),
        HabitLog.date == today_str,
    ).all()
    habit_map = {h.id: h for h in habits}
    today_completed = sum(1 for log in today_logs if _is_completed_lookup(log, habit_map))
    today_rate = (today_completed / total_active * 100) if total_active > 0 else 0

    # Weekly completion
    week_start = (date.today() - timedelta(days=date.today().weekday())).isoformat()
    weekly_rate = _period_completion_rate(db, habit_ids, habit_map, week_start, today_str)

    # Monthly completion
    month_start = date.today().replace(day=1).isoformat()
    monthly_rate = _period_completion_rate(db, habit_ids, habit_map, month_start, today_str)

    # Streaks (overall: all habits completed on a day)
    current_streak, best_streak = _calculate_overall_streak(db, habit_ids, habit_map, total_active)

    return DashboardStats(
        total_habits=db.query(Habit).filter(Habit.user_id == user_id).count(),
        active_habits=total_active,
        today_completion_rate=round(today_rate, 1),
        current_streak=current_streak,
        best_streak=best_streak,
        weekly_completion_rate=round(weekly_rate, 1),
        monthly_completion_rate=round(monthly_rate, 1),
    )


def get_habit_streaks(db: Session, user_id: str) -> list[HabitStreak]:
    habits = db.query(Habit).filter(Habit.user_id == user_id, Habit.is_active == True).all()
    streaks = []
    for habit in habits:
        logs = db.query(HabitLog).filter(
            HabitLog.habit_id == habit.id,
            HabitLog.value >= habit.target_value,
        ).order_by(HabitLog.date.desc()).all()

        log_dates = {log.date for log in logs}
        current, best = _streak_from_dates(log_dates)

        total_logs = db.query(HabitLog).filter(HabitLog.habit_id == habit.id).count()
        completed_count = len(logs)

        streaks.append(HabitStreak(
            habit_id=habit.id,
            habit_name=habit.name,
            current_streak=current,
            best_streak=best,
            total_completions=completed_count,
            completion_rate=round((completed_count / max(total_logs, 1)) * 100, 1),
        ))
    return streaks


def get_monthly_report(db: Session, user_id: str, year: int, month: int) -> MonthlyReport:
    habits = db.query(Habit).filter(Habit.user_id == user_id, Habit.is_active == True).all()
    total_habits = len(habits)
    habit_ids = [h.id for h in habits]

    month_str = f"{year:04d}-{month:02d}"
    first_day = date(year, month, 1)
    if month == 12:
        last_day = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        last_day = date(year, month + 1, 1) - timedelta(days=1)

    # Cap at today if in current month
    today = date.today()
    if last_day > today:
        last_day = today

    # Get all logs for the month
    logs = db.query(HabitLog).filter(
        HabitLog.habit_id.in_(habit_ids),
        HabitLog.date >= first_day.isoformat(),
        HabitLog.date <= last_day.isoformat(),
    ).all()

    # Build daily snapshots
    logs_by_date = defaultdict(list)
    for log in logs:
        logs_by_date[log.date].append(log)

    habit_map = {h.id: h for h in habits}
    daily_snapshots = []
    completion_rates = []
    current = first_day
    while current <= last_day:
        d = current.isoformat()
        day_logs = logs_by_date.get(d, [])
        completed = sum(1 for log in day_logs if _is_completed_lookup(log, habit_map))
        rate = (completed / total_habits * 100) if total_habits > 0 else 0
        daily_snapshots.append(DailySnapshot(
            date=d,
            total_habits=total_habits,
            completed=completed,
            completion_rate=round(rate, 1),
        ))
        completion_rates.append((d, rate))
        current += timedelta(days=1)

    avg_rate = sum(r for _, r in completion_rates) / max(len(completion_rates), 1)
    best_day = max(completion_rates, key=lambda x: x[1])[0] if completion_rates else ""
    worst_day = min(completion_rates, key=lambda x: x[1])[0] if completion_rates else ""

    # Comparison with last month
    improvement = None
    if month == 1:
        prev_year, prev_month = year - 1, 12
    else:
        prev_year, prev_month = year, month - 1
    prev_first = date(prev_year, prev_month, 1)
    if prev_month == 12:
        prev_last = date(prev_year + 1, 1, 1) - timedelta(days=1)
    else:
        prev_last = date(prev_year, prev_month + 1, 1) - timedelta(days=1)

    prev_logs = db.query(HabitLog).filter(
        HabitLog.habit_id.in_(habit_ids),
        HabitLog.date >= prev_first.isoformat(),
        HabitLog.date <= prev_last.isoformat(),
    ).all()
    if prev_logs:
        prev_by_date = defaultdict(list)
        for log in prev_logs:
            prev_by_date[log.date].append(log)
        prev_rates = []
        c = prev_first
        while c <= prev_last:
            d = c.isoformat()
            day_logs = prev_by_date.get(d, [])
            comp = sum(1 for l in day_logs if _is_completed_lookup(l, habit_map))
            prev_rates.append((comp / total_habits * 100) if total_habits > 0 else 0)
            c += timedelta(days=1)
        prev_avg = sum(prev_rates) / max(len(prev_rates), 1)
        improvement = round(avg_rate - prev_avg, 1)

    habit_streaks = get_habit_streaks(db, user_id)

    return MonthlyReport(
        month=month_str,
        total_habits=total_habits,
        avg_daily_completion_rate=round(avg_rate, 1),
        best_day=best_day,
        worst_day=worst_day,
        habit_streaks=habit_streaks,
        daily_snapshots=daily_snapshots,
        improvement_vs_last_month=improvement,
    )


# ── Internal helpers ────────────────────────────────────────

def _is_completed_lookup(log: HabitLog, habit_map: dict[str, Habit]) -> bool:
    habit = habit_map.get(log.habit_id)
    if not habit:
        return False
    return log.value >= habit.target_value


def _period_completion_rate(
    db: Session, habit_ids: list[str], habit_map: dict[str, Habit],
    start: str, end: str,
) -> float:
    logs = db.query(HabitLog).filter(
        HabitLog.habit_id.in_(habit_ids),
        HabitLog.date >= start,
        HabitLog.date <= end,
    ).all()

    logs_by_date = defaultdict(list)
    for log in logs:
        logs_by_date[log.date].append(log)

    if not logs_by_date:
        return 0.0

    total_habits = len(habit_map)
    rates = []
    for day_logs in logs_by_date.values():
        completed = sum(1 for log in day_logs if _is_completed_lookup(log, habit_map))
        rates.append((completed / total_habits * 100) if total_habits > 0 else 0)

    return sum(rates) / len(rates)


def _calculate_overall_streak(
    db: Session, habit_ids: list[str], habit_map: dict[str, Habit], total_active: int,
) -> tuple[int, int]:
    """Calculate consecutive days where ALL habits were completed."""
    all_logs = db.query(HabitLog).filter(
        HabitLog.habit_id.in_(habit_ids),
    ).order_by(HabitLog.date.desc()).all()

    completed_by_date = defaultdict(int)
    for log in all_logs:
        if _is_completed_lookup(log, habit_map):
            completed_by_date[log.date] += 1

    # All-completed days
    completed_dates = {d for d, count in completed_by_date.items() if count >= total_active}
    return _streak_from_dates(completed_dates)


def _streak_from_dates(dates: set[str]) -> tuple[int, int]:
    """Return (current_streak, best_streak) from a set of YYYY-MM-DD strings."""
    if not dates:
        return 0, 0

    today = date.today()
    current_streak = 0
    d = today
    while d.isoformat() in dates:
        current_streak += 1
        d -= timedelta(days=1)

    # If today is not in the set, check if yesterday started a streak
    if current_streak == 0:
        d = today - timedelta(days=1)
        while d.isoformat() in dates:
            current_streak += 1
            d -= timedelta(days=1)

    # Best streak: sort all dates and find longest consecutive run
    sorted_dates = sorted(date.fromisoformat(d) for d in dates)
    best = 1
    run = 1
    for i in range(1, len(sorted_dates)):
        if sorted_dates[i] - sorted_dates[i - 1] == timedelta(days=1):
            run += 1
            best = max(best, run)
        else:
            run = 1

    return current_streak, best
