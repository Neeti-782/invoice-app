import React, { useMemo } from "react";
import { Box, Typography } from "@mui/material";

export type TrendChartRow = {
  monthStart: string;
  invoiceCount: number;
  amountSum: number;
};

type LineTrendProps = {
  data: TrendChartRow[];
  height?: number;
};

export const LineTrendChart: React.FC<LineTrendProps> = ({
  data,
  height = 90,
}) => {
  const { path, maxY, points } = useMemo(() => {
    if (!data.length) {
      return { path: "", maxY: 1, points: [] };
    }

    const VIEWBOX_WIDTH = 280;
    const padding = 8;
    const chartHeight = height - 24;

    const amounts = data.map((d) => d.amountSum);
    const max = Math.max(...amounts, 1);

    const step =
      data.length > 1 ? (VIEWBOX_WIDTH - padding * 2) / (data.length - 1) : 0;

    const points = data.map((d, i) => {
      const x = padding + i * step;
      const y = padding + chartHeight - (d.amountSum / max) * chartHeight;
      return { x, y, label: d.monthStart };
    });

    const path = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
      .join(" ");

    return { path, maxY: max, points };
  }, [data, height]);

  if (!data.length) {
    return (
      <Box
        sx={{
          height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#9ca3af",
          fontSize: 12,
        }}
      >
        No trend data
      </Box>
    );
  }

  const first = points[0];
  const last = points[points.length - 1];

  return (
    <Box sx={{ height }}>
      <svg
        width="100%"
        height={height - 4}
        viewBox="0 0 280 86"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1f1f1f" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#1f1f1f" stopOpacity="0" />
          </linearGradient>
        </defs>

        {path && (
          <>
            <path
              d={`${path} L ${last?.x} 78 L ${first?.x} 78 Z`}
              fill="url(#trendFill)"
            />
            <path
              d={path}
              fill="none"
              stroke="#1f1f1f"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}
      </svg>

      <Typography sx={{ fontSize: 10, color: "#9ca3af", mt: 0.25 }}>
        Max {maxY.toLocaleString()}
      </Typography>
    </Box>
  );
};

export type PieSlice = { itemName: string; amountSum: number };

const COLORS = [
  "#1f1f1f",
  "#4b5563",
  "#6b7280",
  "#9ca3af",
  "#d1d5db",
  "#e5e7eb",
];

export const TopItemsPieChart: React.FC<{
  data: PieSlice[];
  size?: number;
}> = ({ data, size = 88 }) => {
  const { arcs } = useMemo(() => {
    const total = data.reduce((s, d) => s + d.amountSum, 0);
    if (!data.length || total <= 0) return { arcs: [] };

    let angle = -Math.PI / 2;

    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 4;
    const inner = r * 0.45;

    const arcs = data.map((d, i) => {
      const frac = d.amountSum / total;

      const a0 = angle;
      const a1 = angle + frac * 2 * Math.PI;
      angle = a1;

      const x0 = cx + r * Math.cos(a0);
      const y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);

      const large = a1 - a0 > Math.PI ? 1 : 0;

      const ix0 = cx + inner * Math.cos(a0);
      const iy0 = cy + inner * Math.sin(a0);
      const ix1 = cx + inner * Math.cos(a1);
      const iy1 = cy + inner * Math.sin(a1);

      return {
        path: `
          M ${x0} ${y0}
          A ${r} ${r} 0 ${large} 1 ${x1} ${y1}
          L ${ix1} ${iy1}
          A ${inner} ${inner} 0 ${large} 0 ${ix0} ${iy0}
          Z
        `,
        color: COLORS[i % COLORS.length],
        name: d.itemName,
        pct: frac * 100,
      };
    });

    return { arcs };
  }, [data, size]);

  if (!arcs.length) {
    return (
      <Box
        sx={{
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#9ca3af",
          fontSize: 12,
        }}
      >
        No items
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
      <svg width={size} height={size}>
        {arcs.map((a, i) => (
          <path
            key={i}
            d={a.path}
            fill={a.color}
            stroke="#fff"
            strokeWidth="0.5"
          />
        ))}
      </svg>

      <Box sx={{ flex: 1 }}>
        {arcs.slice(0, 5).map((a, i) => (
          <Typography key={i} noWrap sx={{ fontSize: 10, color: "#4b5563" }}>
            <Box
              component="span"
              sx={{
                width: 8,
                height: 8,
                bgcolor: a.color,
                display: "inline-block",
                mr: 0.5,
              }}
            />
            {a.name} ({a.pct.toFixed(0)}%)
          </Typography>
        ))}
      </Box>
    </Box>
  );
};
