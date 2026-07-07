"use client";

import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { brl } from "@/lib/utils";

/** Evolução mensal de lucro × capital investido (dados agregados no servidor). */
export function OperationsChart({
  data,
}: {
  data: { mes: string; lucro: number; investido: number }[];
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="fillLucro" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.45} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="mes"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={70}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            tickFormatter={(v: number) => brl(v)}
          />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              color: "var(--foreground)",
              fontSize: 13,
            }}
            formatter={(value: number | string, name: string) => [
              brl(Number(value)),
              name === "lucro" ? "Lucro" : "Investido",
            ]}
          />
          <Area
            type="monotone"
            dataKey="investido"
            stroke="var(--muted-foreground)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
            fill="transparent"
          />
          <Area
            type="monotone"
            dataKey="lucro"
            stroke="var(--primary)"
            strokeWidth={2.5}
            fill="url(#fillLucro)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
