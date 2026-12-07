"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatPrice } from "@/lib/utils";

// Shared chart chrome so every dashboard graph looks like one system (Studio palette).
const axis = { stroke: "currentColor", fontSize: 11, tickLine: false, axisLine: false };
const grid = { stroke: "currentColor", strokeOpacity: 0.12, vertical: false };
const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #dadbd0",
  background: "rgba(246,245,239,0.98)",
  fontSize: 12,
  color: "#1b1d19",
};

// olive → lime → ochre → rust → slate → teal, all readable on bone or graphite
const SERIES_COLORS = ["#5f7d18", "#a9cf2f", "#c98d1a", "#b83a2a", "#595c50", "#3b7d7a"];
const REVENUE = "#5f7d18";

const monthLabel = (month) => {
  const [year, m] = month.split("-");
  return new Date(Number(year), Number(m) - 1, 1).toLocaleDateString("en-US", { month: "short" });
};

export function ChartFrame({ title, description, children, height = 260 }) {
  return (
    <section className="studio-card p-4">
      <header className="mb-3">
        <h2 className="studio-h2">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-ink-500">{description}</p>}
      </header>
      <div className="text-ink-400" style={{ height }}>
        {children}
      </div>
    </section>
  );
}

export function RevenueAreaChart({ data, title, description }) {
  return (
    <ChartFrame title={title} description={description}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={REVENUE} stopOpacity={0.35} />
              <stop offset="100%" stopColor={REVENUE} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid {...grid} />
          <XAxis dataKey="month" tickFormatter={monthLabel} {...axis} />
          <YAxis width={70} tickFormatter={(v) => formatPrice(v)} {...axis} />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => [formatPrice(value), "Revenue"]}
            labelFormatter={monthLabel}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke={REVENUE}
            strokeWidth={2}
            fill="url(#revenueFill)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function OrdersBarChart({ data, title, description, dataKey = "orders", label = "Orders" }) {
  return (
    <ChartFrame title={title} description={description}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid {...grid} />
          <XAxis dataKey="month" tickFormatter={monthLabel} {...axis} />
          <YAxis width={36} allowDecimals={false} {...axis} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={monthLabel} />
          <Bar dataKey={dataKey} name={label} fill={REVENUE} radius={[6, 6, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function CategoryBarChart({ data, title, description }) {
  return (
    <ChartFrame title={title} description={description}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 8 }}>
          <CartesianGrid {...grid} horizontal={false} vertical />
          <XAxis type="number" allowDecimals={false} {...axis} />
          <YAxis type="category" dataKey="category" width={110} {...axis} />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar dataKey="count" name="Listings" radius={[0, 6, 6, 0]} isAnimationActive={false}>
            {data.map((entry, index) => (
              <Cell key={entry.category} fill={SERIES_COLORS[index % SERIES_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

export function StatusLegendChart({ data, title, description }) {
  return (
    <ChartFrame title={title} description={description} height={240}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid {...grid} />
          <XAxis dataKey="status" {...axis} />
          <YAxis width={36} allowDecimals={false} {...axis} />
          <Tooltip contentStyle={tooltipStyle} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="count" name="Orders" radius={[6, 6, 0, 0]} isAnimationActive={false}>
            {data.map((entry, index) => (
              <Cell key={entry.status} fill={SERIES_COLORS[index % SERIES_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}