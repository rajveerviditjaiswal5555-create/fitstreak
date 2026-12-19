import { useMemo } from "react";
import { format } from "date-fns";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dateFromKey } from "../lib/dates";
import type { WeeklySummary } from "../lib/fitness";
import type { ActivityType } from "../types";

const COLORS: Record<ActivityType, string> = {
  Walking: "#6eb88a",
  Running: "#f2a46f",
  Cycling: "#76a8e8",
  Swimming: "#8b83d7",
  Football: "#a1bf62",
  Basketball: "#dc815f",
  Badminton: "#d780ae",
  Yoga: "#75b8b0",
  Dancing: "#e1b656",
  Other: "#9ca7a2",
};

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number; name?: string; payload?: { fill?: string; activity?: string; date?: string } }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="chart-tooltip">
      {item.payload?.activity && <span className="tooltip-dot" style={{ background: item.payload.fill ?? "#6eb88a" }} />}
      <span>{item.payload?.activity ?? (label ? format(dateFromKey(label), "EEEE, MMM d") : "Activity")}</span>
      <strong>{item.value} min</strong>
    </div>
  );
}

export function WeeklyTrendChart({ summary }: { summary: WeeklySummary }) {
  const data = useMemo(() => summary.trend.map((item) => ({ ...item, label: format(dateFromKey(item.date), "EEEEE") })), [summary.trend]);
  return (
    <div className="trend-chart" role="img" aria-label="Bar chart showing daily active minutes over the last seven days">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }} barSize={22}>
          <CartesianGrid vertical={false} stroke="#edf0ec" strokeDasharray="3 5" />
          <XAxis dataKey="date" tickFormatter={(date: string) => format(dateFromKey(date), "EEEEE")} axisLine={false} tickLine={false} tick={{ fill: "#98a19c", fontSize: 11, fontFamily: "DM Sans" }} dy={10} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#98a19c", fontSize: 10, fontFamily: "DM Sans" }} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f5f7f4" }} />
          <Bar dataKey="minutes" name="Active minutes" radius={[6, 6, 2, 2]} animationDuration={650}>
            {data.map((entry) => <Cell key={entry.date} fill={entry.minutes ? "#70b888" : "#e6ebe6"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivityDistributionChart({ summary }: { summary: WeeklySummary }) {
  if (!summary.distribution.length) {
    return <div className="chart-empty"><span className="chart-empty-ring" /><span>Your activity mix will show up here.</span></div>;
  }
  return (
    <div className="distribution-layout">
      <div className="donut-chart" role="img" aria-label="Donut chart showing active minutes by activity type">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={summary.distribution} dataKey="minutes" nameKey="activity" cx="50%" cy="50%" innerRadius="65%" outerRadius="88%" paddingAngle={4} stroke="none" animationDuration={650}>
              {summary.distribution.map((item) => <Cell key={item.activity} fill={COLORS[item.activity]} />)}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center"><strong>{summary.totalMinutes}</strong><span>minutes</span></div>
      </div>
      <div className="legend-list">
        {summary.distribution.slice(0, 5).map((item) => (
          <div className="legend-item" key={item.activity}>
            <span className="legend-dot" style={{ background: COLORS[item.activity] }} />
            <span className="legend-name">{item.activity}</span>
            <strong>{item.minutes}<small>m</small></strong>
          </div>
        ))}
        {summary.distribution.length > 5 && <div className="legend-more">+{summary.distribution.length - 5} more activities</div>}
      </div>
    </div>
  );
}
