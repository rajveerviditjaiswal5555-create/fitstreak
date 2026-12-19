import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity as ActivityIcon, ArrowRight, Award, Bell, CalendarDays, Check, ChevronRight,
  CircleHelp, Clock3, Download, Flame, Footprints, Goal as GoalIcon, Heart, House, Lightbulb, ListFilter,
  Menu, MoreHorizontal, Plus, Search, Settings as SettingsIcon, Sparkles, Target, TrendingUp, Trophy, X,
} from "lucide-react";
import { format } from "date-fns";
import ActivityForm from "./components/ActivityForm";
import ConfirmDialog from "./components/ConfirmDialog";
import { calculateCurrentStreak, calculateWeeklySummary, createActivity, filterActivities, hasThreeDayInactivity, sortActivitiesNewestFirst } from "./lib/fitness";
import { dateLabel, shortDateLabel, todayKey } from "./lib/dates";
import { loadActivities, loadGoal, loadPreferences, saveActivities, saveGoal, savePreferences } from "./lib/storage";
import { ACTIVITY_TYPES, type Activity, type ActivityDraft, type AppPreferences, type Page } from "./types";

const WeeklyTrendChart = lazy(() => import("./components/Charts").then((module) => ({ default: module.WeeklyTrendChart })));
const ActivityDistributionChart = lazy(() => import("./components/Charts").then((module) => ({ default: module.ActivityDistributionChart })));

type ToastMessage = { text: string; tone: "success" | "info" };

const NAV_ITEMS: Array<{ label: Page; icon: typeof House }> = [
  { label: "Dashboard", icon: House },
  { label: "History", icon: ActivityIcon },
  { label: "Goals", icon: GoalIcon },
  { label: "Insights", icon: Lightbulb },
  { label: "Settings", icon: SettingsIcon },
];

function App() {
  const [activities, setActivities] = useState<Activity[]>(() => loadActivities());
  const [goal, setGoal] = useState(() => loadGoal());
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [page, setPage] = useState<Page>("Dashboard");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Activity | "all" | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [searchText, setSearchText] = useState("");
  const [filterActivity, setFilterActivity] = useState("All activities");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");
  const [goalInput, setGoalInput] = useState(String(goal));
  const [goalError, setGoalError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const summary = useMemo(() => calculateWeeklySummary(activities, goal), [activities, goal]);
  const sortedActivities = useMemo(() => sortActivitiesNewestFirst(activities), [activities]);
  const currentStreak = useMemo(() => calculateCurrentStreak(activities), [activities]);
  useEffect(() => saveActivities(activities), [activities]);
  useEffect(() => saveGoal(goal), [goal]);
  useEffect(() => savePreferences(preferences), [preferences]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3300);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function openAddForm() {
    setEditing(null);
    setFormOpen(true);
  }

  function saveActivity(draft: ActivityDraft) {
    if (editing) {
      setActivities((items) => items.map((item) => item.id === editing.id ? { ...item, ...draft, source: "user" } : item));
      setToast({ text: "Activity updated. Your progress is all caught up.", tone: "success" });
    } else {
      setActivities((items) => [createActivity(draft), ...items]);
      setToast({ text: "Activity saved. Nice work showing up!", tone: "success" });
    }
    setFormOpen(false);
    setEditing(null);
  }

  function editActivity(activity: Activity) {
    setEditing(activity);
    setFormOpen(true);
  }

  function confirmDelete() {
    if (deleteTarget === "all") {
      setActivities([]);
      setToast({ text: "All activity records have been cleared.", tone: "info" });
    } else if (deleteTarget) {
      setActivities((items) => items.filter((item) => item.id !== deleteTarget.id));
      setToast({ text: "Activity removed.", tone: "info" });
    }
    setDeleteTarget(null);
  }

  function updateGoal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextGoal = Number(goalInput);
    if (!Number.isInteger(nextGoal) || nextGoal < 30 || nextGoal > 10000) {
      setGoalError("Choose a whole-number goal between 30 and 10,000 minutes.");
      return;
    }
    setGoal(nextGoal);
    setGoalInput(String(nextGoal));
    setGoalError("");
    setToast({ text: "Weekly goal updated. You’ve got this!", tone: "success" });
  }

  function exportData() {
    const backup = { exportedAt: new Date().toISOString(), weeklyGoal: goal, activities };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fitstreak-backup-${todayKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setToast({ text: "Your FitStreak backup has been downloaded.", tone: "success" });
  }

  const matchingActivities = useMemo(() => filterActivities(sortedActivities, {
    query: searchText,
    activity: filterActivity,
    startDate: filterStart,
    endDate: filterEnd,
  }), [sortedActivities, searchText, filterActivity, filterStart, filterEnd]);

  const clearFilters = () => {
    setSearchText("");
    setFilterActivity("All activities");
    setFilterStart("");
    setFilterEnd("");
  };

  const pageTitle = page === "Dashboard" ? "Your movement, in a moment." : page;

  return (
    <div className={`app-shell ${preferences.reduceMotion ? "reduce-motion" : ""}`}>
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Footprints size={22} strokeWidth={2.5} /></div>
          <span>fitstreak<span className="brand-period">.</span></span>
          <button className="icon-button mobile-menu-close" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)}><X size={19} /></button>
        </div>

        <div className="workspace-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {NAV_ITEMS.map(({ label, icon: Icon }) => (
            <button className={`nav-item ${page === label ? "active" : ""}`} key={label} onClick={() => { setPage(label); setMobileMenuOpen(false); }}>
              <Icon size={18} strokeWidth={page === label ? 2.2 : 1.8} />
              <span>{label}</span>
              {label === "History" && <span className="nav-count">{activities.length}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-tip">
          <div className="tip-icon"><Heart size={17} fill="currentColor" /></div>
          <strong>Progress, not perfection.</strong>
          <p>Every little bit of movement counts. Keep going at your own pace.</p>
        </div>
        <div className="sidebar-footer"><span className="privacy-dot" /> Your data stays on this device</div>
      </aside>

      {mobileMenuOpen && <button className="mobile-scrim" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)} />}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu-trigger" aria-label="Open navigation" onClick={() => setMobileMenuOpen(true)}><Menu size={21} /></button>
            <div className="breadcrumb"><span>FitStreak</span><ChevronRight size={14} /><strong>{page}</strong></div>
          </div>
          <div className="topbar-right">
            <div className="today-pill"><span className="today-pulse" />{format(new Date(), "EEEE, MMM d")}</div>
            <div className="avatar" aria-label="Your private activity space" title="Your private activity space">S</div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow page-eyebrow">{page === "Dashboard" ? format(new Date(), "EEEE, MMMM d").toUpperCase() : "YOUR PERSONAL ACTIVITY SPACE"}</div>
              <h1>{pageTitle}</h1>
              <p>{page === "Dashboard" ? "A little movement adds up. Here’s how you’re doing this week." : pageSubheading(page)}</p>
            </div>
            <button className="button button-primary header-add" onClick={openAddForm}><Plus size={17} /> Log activity</button>
          </div>

          {page === "Dashboard" && (
            <Dashboard
              activities={activities}
              goal={goal}
              summary={summary}
              streak={currentStreak}
              onAdd={openAddForm}
              onNavigate={setPage}
              onEdit={editActivity}
            />
          )}

          {page === "History" && (
            <History
              activities={matchingActivities}
              totalCount={activities.length}
              searchText={searchText}
              onSearch={setSearchText}
              filterActivity={filterActivity}
              onFilterActivity={setFilterActivity}
              filterStart={filterStart}
              onFilterStart={setFilterStart}
              filterEnd={filterEnd}
              onFilterEnd={setFilterEnd}
              onClear={clearFilters}
              onEdit={editActivity}
              onDelete={setDeleteTarget}
              onAdd={openAddForm}
            />
          )}

          {page === "Goals" && <Goals goal={goal} goalInput={goalInput} setGoalInput={setGoalInput} goalError={goalError} onSubmit={updateGoal} summary={summary} onAdd={openAddForm} />}
          {page === "Insights" && <Insights activities={activities} goal={goal} summary={summary} streak={currentStreak} />}
          {page === "Settings" && <Settings count={activities.length} reduceMotion={preferences.reduceMotion} onReduceMotionChange={(reduceMotion) => setPreferences((previous) => ({ ...previous, reduceMotion }))} onExport={exportData} onClear={() => setDeleteTarget("all")} />}

          <footer className="page-footer"><span>Made for your everyday kind of active.</span><span><span className="privacy-dot" /> Private by design</span></footer>
        </div>
      </main>

      {formOpen && <ActivityForm initial={editing ?? undefined} onSave={saveActivity} onClose={() => { setFormOpen(false); setEditing(null); }} />}
      {deleteTarget && (
        <ConfirmDialog
          title={deleteTarget === "all" ? "Clear your activity history?" : "Delete this activity?"}
          message={deleteTarget === "all" ? "This removes every saved activity from this device. Your weekly goal will stay as it is." : "This activity will be permanently removed from your history and weekly progress."}
          confirmLabel={deleteTarget === "all" ? "Clear all activities" : "Delete activity"}
          onConfirm={confirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
      {toast && <div className={`toast toast-${toast.tone}`} role="status"><span className="toast-check"><Check size={15} /></span>{toast.text}<button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={15} /></button></div>}
    </div>
  );
}

function pageSubheading(page: Page) {
  const descriptions: Record<Page, string> = {
    Dashboard: "A little movement adds up. Here’s how you’re doing this week.",
    History: "Every walk, stretch and game — all in one place.",
    Goals: "Small, realistic targets. Progress that feels like yours.",
    Insights: "Patterns, little wins and thoughtful nudges from your activity.",
    Settings: "Your data belongs to you. Make yourself at home.",
  };
  return descriptions[page];
}

function Dashboard({ activities, goal, summary, streak, onAdd, onNavigate, onEdit }: {
  activities: Activity[]; goal: number; summary: ReturnType<typeof calculateWeeklySummary>; streak: number; onAdd: () => void; onNavigate: (page: Page) => void; onEdit: (activity: Activity) => void;
}) {
  const recent = sortActivitiesNewestFirst(activities).slice(0, 4);
  const latestWeekActivity = summary.distribution[0];
  const hasInactivity = hasThreeDayInactivity(activities);
  const firstName = "there";
  return (
    <>
      <section className="welcome-banner">
        <div className="welcome-copy">
          <div className="welcome-kicker"><span className="sun-spark">✳</span> YOUR WEEKLY CHECK-IN</div>
          <h2>Hey {firstName}, you’re showing up. <span>That matters.</span></h2>
          <p>You’ve moved on <strong>{summary.activeDays} of the last 7 days</strong>. Keep building a routine that feels good for you.</p>
          <button className="welcome-link" onClick={() => onNavigate("Insights")}>See your weekly insights <ArrowRight size={15} /></button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
          <div className="art-circle"><Footprints size={45} strokeWidth={1.3} /></div>
          <span className="art-star star-one">✳</span><span className="art-star star-two">✦</span>
        </div>
      </section>

      <section className="stats-grid" aria-label="Weekly activity summary">
        <StatCard icon={Clock3} label="Active minutes" value={summary.totalMinutes.toLocaleString()} unit="min" footnote="Last 7 days" tone="mint" trend={summary.totalMinutes ? "You’re building momentum" : "Ready when you are"} />
        <StatCard icon={CalendarDays} label="Active days" value={String(summary.activeDays)} unit="/ 7" footnote="Days with movement" tone="peach" trend={summary.activeDays >= 5 ? "A lovely rhythm" : "Every day is a fresh start"} />
        <StatCard icon={Flame} label="Current streak" value={String(streak)} unit={streak === 1 ? "day" : "days"} footnote="In a row, including today" tone="lavender" trend={streak > 0 ? "Keep your kind streak going" : "Start a new streak today"} />
        <StatCard icon={Target} label="Weekly goal" value={`${summary.progress}`} unit="%" footnote={`${summary.remainingMinutes} min to ${goal}`} tone="blue" trend={summary.remainingMinutes === 0 ? "Goal reached — amazing!" : "A little at a time"} />
      </section>

      <section className="dashboard-main-grid">
        <article className="panel trend-panel">
          <div className="panel-header">
            <div><h3>Your activity this week</h3><p>Active minutes, day by day</p></div>
            <div className="period-tag"><span /> Last 7 days</div>
          </div>
          <Suspense fallback={<div className="chart-loading trend-chart">Preparing your weekly chart…</div>}>
            <WeeklyTrendChart summary={summary} />
          </Suspense>
          <div className="chart-footnote"><span><span className="footnote-dot" /> Active minutes</span><span>Today included</span></div>
        </article>
        <article className="panel goal-panel">
          <div className="panel-header"><div><h3>Weekly goal</h3><p>Your pace, your progress</p></div><button className="more-button" aria-label="Edit weekly goal" onClick={() => onNavigate("Goals")}><MoreHorizontal size={19} /></button></div>
          <div className="goal-ring-wrap">
            <div className="goal-ring" style={{ "--progress": `${summary.progress}%` } as React.CSSProperties}>
              <div className="goal-ring-inner"><strong>{summary.progress}<small>%</small></strong><span>of your goal</span></div>
            </div>
          </div>
          <div className="goal-total"><strong>{summary.totalMinutes}<span> / {goal} min</span></strong><span className="goal-caption">{summary.remainingMinutes ? `${summary.remainingMinutes} minutes to go` : "You did it. Take a moment to celebrate."}</span></div>
          <div className="goal-progress-track"><span style={{ width: `${summary.progress}%` }} /></div>
          <button className="text-action goal-edit-link" onClick={() => onNavigate("Goals")}>Adjust weekly goal <ArrowRight size={14} /></button>
        </article>
      </section>

      <section className="dashboard-lower-grid">
        <article className="panel distribution-panel">
          <div className="panel-header"><div><h3>Your activity mix</h3><p>Minutes by activity · last 7 days</p></div><span className="panel-icon"><ListFilter size={16} /></span></div>
          <Suspense fallback={<div className="chart-loading distribution-layout">Preparing your activity mix…</div>}>
            <ActivityDistributionChart summary={summary} />
          </Suspense>
        </article>
        <article className="panel alerts-panel">
          <div className="panel-header"><div><h3>A little nudge</h3><p>Thoughtful reminders, just for you</p></div><span className="alert-bell"><Bell size={16} /></span></div>
          <div className={`alert-card ${hasInactivity ? "alert-warm" : "alert-calm"}`}>
            <span className="alert-icon">{hasInactivity ? <Clock3 size={17} /> : <Sparkles size={17} />}</span>
            <div><strong>{hasInactivity ? "A gentle check-in" : "You’re in motion"}</strong><p>{hasInactivity ? "No activity logged for 3 days. Time to move!" : latestWeekActivity ? `You’ve found your rhythm with ${latestWeekActivity.activity.toLowerCase()} lately.` : "A short stretch or walk is a lovely place to start."}</p></div>
          </div>
          <div className={`alert-card ${summary.remainingMinutes === 0 ? "alert-calm" : "alert-goal"}`}>
            <span className="alert-icon">{summary.remainingMinutes === 0 ? <Trophy size={17} /> : <Target size={17} />}</span>
            <div><strong>{summary.remainingMinutes === 0 ? "Goal achieved!" : "Your weekly goal"}</strong><p>{summary.remainingMinutes === 0 ? "You reached your weekly target. Celebrate that consistency!" : `You're ${summary.remainingMinutes} minutes short of this week's goal.`}</p></div>
          </div>
          <button className="text-action alerts-link" onClick={() => onNavigate("Insights")}>Explore your insights <ArrowRight size={14} /></button>
        </article>
      </section>

      <section className="panel recent-panel">
        <div className="panel-header"><div><h3>Recent activity</h3><p>Your latest moments of movement</p></div><button className="text-action" onClick={() => onNavigate("History")}>View history <ArrowRight size={14} /></button></div>
        {recent.length ? (
          <div className="recent-list">{recent.map((item) => <ActivityRow key={item.id} activity={item} onEdit={() => onEdit(item)} />)}</div>
        ) : <EmptyState title="A fresh start" detail="Log your first activity and it’ll show up right here." action="Log activity" onAction={onAdd} />}
      </section>
      <div className="dashboard-bottom-cta"><span className="cta-icon"><Sparkles size={18} /></span><span><strong>Ready for your next little win?</strong><small>Log it now — it only takes a moment.</small></span><button className="button button-primary" onClick={onAdd}><Plus size={16} /> Add activity</button></div>
    </>
  );
}

function StatCard({ icon: Icon, label, value, unit, footnote, tone, trend }: { icon: typeof Clock3; label: string; value: string; unit: string; footnote: string; tone: string; trend: string }) {
  return (
    <article className={`stat-card stat-card-${tone}`}>
      <div className={`stat-icon icon-${tone}`}><Icon size={18} strokeWidth={2} /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}<span>{unit}</span></div>
      <div className="stat-footnote">{footnote}</div>
      <div className="stat-trend"><span className="trend-dot" />{trend}</div>
    </article>
  );
}

function History({ activities, totalCount, searchText, onSearch, filterActivity, onFilterActivity, filterStart, onFilterStart, filterEnd, onFilterEnd, onClear, onEdit, onDelete, onAdd }: {
  activities: Activity[]; totalCount: number; searchText: string; onSearch: (value: string) => void; filterActivity: string; onFilterActivity: (value: string) => void; filterStart: string; onFilterStart: (value: string) => void; filterEnd: string; onFilterEnd: (value: string) => void; onClear: () => void; onEdit: (item: Activity) => void; onDelete: (item: Activity) => void; onAdd: () => void;
}) {
  const filtersActive = Boolean(searchText || filterActivity !== "All activities" || filterStart || filterEnd);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);
  return (
    <>
      <div className="history-summary-row"><div className="history-total"><strong>{activities.length}</strong><span>of {totalCount} {totalCount === 1 ? "activity" : "activities"}</span></div><span className="sample-note"><Sparkles size={14} /> Sample entries are marked</span></div>
      <section className="panel history-panel">
        <div className="filter-toolbar">
          <label className="search-box"><Search size={17} /><input ref={searchInput} aria-label="Search activities" placeholder="Search activities…" value={searchText} onChange={(event) => onSearch(event.target.value)} /><kbd>⌘ K</kbd></label>
          <label className="filter-select"><ActivityIcon size={15} /><select aria-label="Filter by activity" value={filterActivity} onChange={(event) => onFilterActivity(event.target.value)}><option>All activities</option>{ACTIVITY_TYPES.map((activity) => <option key={activity}>{activity}</option>)}</select></label>
          <label className="date-filter"><span>From</span><input aria-label="Start date" type="date" value={filterStart} max={filterEnd || undefined} onChange={(event) => onFilterStart(event.target.value)} /></label>
          <label className="date-filter"><span>To</span><input aria-label="End date" type="date" min={filterStart || undefined} onChange={(event) => onFilterEnd(event.target.value)} value={filterEnd} /></label>
          {filtersActive && <button className="clear-filters" onClick={onClear}><X size={14} /> Clear</button>}
        </div>
        <div className="history-table-wrap">
          <table className="history-table">
            <thead><tr><th>ACTIVITY</th><th>DATE</th><th>ACTIVE TIME</th><th>ENERGY</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {activities.map((item) => (
                <tr key={item.id}>
                  <td><div className="activity-cell"><span className={`activity-avatar activity-${item.activity.toLowerCase()}`}><ActivityGlyph name={item.activity} /></span><span className="activity-name">{item.activity}{item.source === "sample" && <small className="sample-badge">SAMPLE</small>}</span></div></td>
                  <td className="date-cell">{dateLabel(item.date)}{item.date === todayKey() && <span className="today-tag">Today</span>}</td>
                  <td><strong className="minutes-cell">{item.minutes}<span> min</span></strong></td>
                  <td><EnergyDots value={item.energy} /></td>
                  <td><div className="row-actions"><button className="row-action" aria-label={`Edit ${item.activity} activity`} onClick={() => onEdit(item)}><span>Edit</span></button><button className="row-action delete-row" aria-label={`Delete ${item.activity} activity`} onClick={() => onDelete(item)}><X size={15} /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
          {activities.length === 0 && <EmptyState title={filtersActive ? "No matches this time" : "Your story starts here"} detail={filtersActive ? "Try another search or clear your filters to see everything." : "Your activity history is ready whenever you are."} action={filtersActive ? "Clear filters" : "Log activity"} onAction={filtersActive ? onClear : onAdd} />}
        </div>
        <div className="table-footer"><span>Showing <strong>{activities.length}</strong> of <strong>{totalCount}</strong> records</span><span>Stored privately on this device</span></div>
      </section>
    </>
  );
}

function ActivityGlyph({ name }: { name: string }) {
  const icons: Record<string, typeof ActivityIcon> = { Walking: Footprints, Running: ActivityIcon, Cycling: ActivityIcon, Swimming: ActivityIcon, Football: ActivityIcon, Basketball: ActivityIcon, Badminton: ActivityIcon, Yoga: Heart, Dancing: ActivityIcon, Other: Sparkles };
  const Icon = icons[name] ?? ActivityIcon;
  return <Icon size={17} />;
}

function EnergyDots({ value }: { value: number }) {
  return <div className="energy-dots" aria-label={`Energy after activity: ${value} out of 5`} title={`Energy ${value} / 5`}>{Array.from({ length: 5 }, (_, index) => <span key={index} className={index < value ? "filled" : ""} />)}<small>{value}/5</small></div>;
}

function ActivityRow({ activity, onEdit }: { activity: Activity; onEdit: () => void }) {
  return (
    <div className="recent-row">
      <span className={`activity-avatar activity-${activity.activity.toLowerCase()}`}><ActivityGlyph name={activity.activity} /></span>
      <div className="recent-name"><strong>{activity.activity}</strong><span>{dateLabel(activity.date)}{activity.source === "sample" && <span className="recent-sample"> · Sample</span>}</span></div>
      <div className="recent-energy"><span className="energy-mini">✦</span> {activity.energy}/5</div>
      <strong className="recent-minutes">{activity.minutes}<small> min</small></strong>
      <button className="row-action recent-edit" onClick={onEdit}>Edit</button>
    </div>
  );
}

function EmptyState({ title, detail, action, onAction }: { title: string; detail: string; action: string; onAction: () => void }) {
  return <div className="empty-state"><span className="empty-icon"><Footprints size={24} /></span><strong>{title}</strong><p>{detail}</p><button className="button button-soft" onClick={onAction}>{action} <ArrowRight size={15} /></button></div>;
}

function Goals({ goal, goalInput, setGoalInput, goalError, onSubmit, summary, onAdd }: { goal: number; goalInput: string; setGoalInput: (value: string) => void; goalError: string; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void; summary: ReturnType<typeof calculateWeeklySummary>; onAdd: () => void }) {
  return (
    <div className="goals-layout">
      <section className="goal-hero-card">
        <div className="goal-hero-copy"><span className="goal-hero-icon"><Target size={20} /></span><div className="eyebrow">A GOAL THAT FITS YOUR LIFE</div><h2>Make room for <span>more movement.</span></h2><p>Choose a weekly active-minutes goal that feels realistic for you. You can change it whenever life changes.</p></div>
        <div className="goal-hero-decoration" aria-hidden="true"><div className="goal-sun"><span>✳</span></div><div className="goal-arc arc-a" /><div className="goal-arc arc-b" /><div className="goal-arc arc-c" /></div>
      </section>
      <div className="goals-content-grid">
        <section className="panel goal-form-panel">
          <div className="panel-header"><div><h3>Your weekly target</h3><p>Active minutes in any rolling 7-day window</p></div><span className="panel-icon"><GoalIcon size={16} /></span></div>
          <form className="goal-setting-form" onSubmit={onSubmit} noValidate>
            <label className="field"><span className="field-label">Goal in minutes</span><span className="goal-input-wrap"><input type="number" min="30" max="10000" step="1" value={goalInput} onChange={(event) => setGoalInput(event.target.value)} /><span>minutes / week</span></span>{goalError && <span className="field-error">{goalError}</span>}</label>
            <div className="goal-presets"><span>Quick picks</span>{[150, 300, 450].map((value) => <button type="button" key={value} className={Number(goalInput) === value ? "preset-selected" : ""} onClick={() => setGoalInput(String(value))}>{value} min</button>)}</div>
            <button className="button button-primary goal-save" type="submit">Save weekly goal <Check size={16} /></button>
          </form>
        </section>
        <section className="panel goal-current-panel">
          <div className="panel-header"><div><h3>This week so far</h3><p>Last 7 calendar days, including today</p></div><span className="live-tag"><span /> LIVE</span></div>
          <div className="goal-current-numbers"><strong>{summary.totalMinutes}<small> min</small></strong><span>of {goal} min goal</span></div>
          <div className="wide-progress-track"><span style={{ width: `${summary.progress}%` }} /></div>
          <div className="goal-current-meta"><span>{summary.progress}% complete</span><strong>{summary.remainingMinutes ? `${summary.remainingMinutes} min left` : "Goal reached!"}</strong></div>
          <div className="goal-cards-row"><div><span className="mini-metric-icon mint"><CalendarDays size={15} /></span><strong>{summary.activeDays}</strong><small>active days</small></div><div><span className="mini-metric-icon peach"><TrendingUp size={15} /></span><strong>{summary.activeDays ? Math.round(summary.totalMinutes / summary.activeDays) : 0}</strong><small>min / active day</small></div></div>
          <button className="text-action" onClick={onAdd}><Plus size={15} /> Log an activity</button>
        </section>
      </div>
      <div className="goal-note"><span><Lightbulb size={17} /></span><p><strong>Remember:</strong> this is your personal goal, not a test. Rest days are part of a healthy routine, and every bit of movement counts.</p></div>
    </div>
  );
}

function Insights({ activities, goal, summary, streak }: { activities: Activity[]; goal: number; summary: ReturnType<typeof calculateWeeklySummary>; streak: number }) {
  const topActivity = summary.distribution[0];
  const strongestDay = [...summary.trend].sort((a, b) => b.minutes - a.minutes)[0];
  const suggestion = !activities.length
    ? "Start with something that feels enjoyable — a short walk, a dance break, or a few gentle stretches. Your first entry is just for you."
    : summary.remainingMinutes
      ? `You’re ${summary.remainingMinutes} minutes from your weekly goal. A ${Math.min(summary.remainingMinutes, 20)}-minute ${topActivity?.activity.toLowerCase() ?? "walk"} session could be a comfortable next step.`
      : "You’ve reached your weekly goal — lovely consistency. If it feels good, keep your usual routine; there’s no need to push for more.";
  return (
    <>
      <section className="insights-feature">
        <div className="insights-feature-text"><span className="insights-spark"><Sparkles size={17} /></span><div className="eyebrow">YOUR WEEK, THOUGHTFULLY SUMMED UP</div><h2>It’s the little things <span>that add up.</span></h2><p>Here’s a gentle look at your recent activity. These reflections are generated privately on your device.</p></div>
        <div className="insights-feature-stat"><strong>{summary.totalMinutes}</strong><span>active minutes</span><small>over the last 7 days</small></div>
      </section>
      <div className="insights-grid">
        <article className="panel insight-card"><span className="insight-card-icon mint"><CalendarDays size={18} /></span><span className="insight-label">SHOWING UP</span><strong>{summary.activeDays}<small> / 7 days</small></strong><p>You were active on {summary.activeDays} of the last 7 days. Every session counts, even the short ones.</p></article>
        <article className="panel insight-card"><span className="insight-card-icon peach"><Flame size={18} /></span><span className="insight-label">YOUR STREAK</span><strong>{streak}<small> {streak === 1 ? "day" : "days"}</small></strong><p>{streak ? "You’ve been moving on consecutive days. Keep that kind momentum going." : "No streak right now, and that’s okay. Today is a lovely day to start fresh."}</p></article>
        <article className="panel insight-card"><span className="insight-card-icon lavender"><Award size={18} /></span><span className="insight-label">FAVORITE THIS WEEK</span><strong className="insight-activity">{topActivity?.activity ?? "—"}</strong><p>{topActivity ? `${topActivity.minutes} minutes of ${topActivity.activity.toLowerCase()} — looks like you’ve found something you enjoy.` : "Log a few activities to find out which movement you enjoy most."}</p></article>
      </div>
      <section className="insights-lower-grid">
        <article className="panel weekly-insight-panel"><div className="panel-header"><div><h3>Your best day this week</h3><p>A moment worth noticing</p></div><span className="panel-icon"><Trophy size={16} /></span></div>
          {strongestDay?.minutes ? <div className="best-day-body"><span className="best-day-date">{dateLabel(strongestDay.date, "EEEE")}</span><strong>{shortDateLabel(strongestDay.date)}</strong><div className="best-day-minutes">{strongestDay.minutes}<span> active minutes</span></div><p>That’s a lovely chunk of movement. Your effort adds up.</p></div> : <div className="insight-empty"><Footprints size={22} /><p>Your best day will appear here after you log an activity.</p></div>}
        </article>
        <article className="suggestion-card"><div className="suggestion-top"><span><Sparkles size={17} /></span><div className="eyebrow">A GENTLE SUGGESTION</div></div><h3>A little idea for you</h3><p>{suggestion}</p><div className="suggestion-footer"><span><Heart size={14} /> No pressure, just a thought</span><span>Based on your {goal}-min goal</span></div></article>
      </section>
      <div className="insights-privacy"><CircleHelp size={16} /><span>These are supportive activity reflections, not medical advice. Your activity data never leaves this device.</span></div>
    </>
  );
}

function Settings({ count, reduceMotion, onReduceMotionChange, onExport, onClear }: { count: number; reduceMotion: boolean; onReduceMotionChange: (enabled: boolean) => void; onExport: () => void; onClear: () => void }) {
  return (
    <div className="settings-layout">
      <section className="panel settings-card">
        <div className="settings-section-head"><span className="settings-section-icon mint"><ActivityIcon size={18} /></span><div><h3>Your activity data</h3><p>{count} {count === 1 ? "record" : "records"} stored on this device</p></div></div>
        <div className="settings-divider" />
        <div className="setting-row"><div><strong>Private, local storage</strong><p>Your records stay in this browser. FitStreak has no account or server.</p></div><span className="setting-status"><span /> On</span></div>
        <div className="setting-row"><div><strong>Reduce motion</strong><p>Turn off decorative transitions and chart animations.</p></div><button className={`switch ${reduceMotion ? "switch-on" : ""}`} role="switch" aria-checked={reduceMotion} aria-label="Reduce motion" onClick={() => onReduceMotionChange(!reduceMotion)}><span /></button></div>
        <div className="setting-row"><div><strong>Download a backup</strong><p>Save your activity records and goal as a JSON file.</p></div><button className="button button-outline" onClick={onExport}><Download size={16} /> Export data</button></div>
        <div className="setting-row setting-danger-row"><div><strong>Clear all activities</strong><p>Remove all activity records from this browser. Your goal will be kept.</p></div><button className="button button-danger-outline" onClick={onClear}>Clear history</button></div>
      </section>
      <section className="settings-about"><div className="about-mark"><Footprints size={22} /></div><div><strong>FitStreak</strong><p>Move More. Track Better. Stay Consistent.</p><small>Built for everyday movement · Version 1.0.0</small></div><span className="about-leaf">✳</span></section>
      <section className="privacy-card"><span className="privacy-shield"><Heart size={18} /></span><div><strong>Your privacy comes first</strong><p>No sign-up, no tracking, no medical data. Your activity log lives only in this browser’s local storage. Clearing browser data will remove it, so export a backup if you’d like to keep a copy.</p></div></section>
    </div>
  );
}

export default App;
