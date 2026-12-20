import React, { useState } from 'react';
import { BarChart3, PieChart, LineChart, Table2, ChevronDown, ChevronUp } from 'lucide-react';

const PALETTE = [
  '#034b7f', // Column 1 - Classic Office Navy Blue
  '#f25822', // Column 2 - Warm Orange / Red
  '#ffc000', // Column 3 - Golden Yellow
  '#5b9bd5', // Light Blue
  '#70ad47', // Green
  '#a5a5a5', // Grey
  '#ed7d31', // Orange
  '#4472c4', // Royal Blue
];

/**
 * Calculates a clean step and ceiling for the Y axis
 */
function getAxisLimits(maxVal) {
  if (maxVal <= 0) return { max: 10, ticks: [0, 2, 4, 6, 8, 10] };
  let power = Math.pow(10, Math.floor(Math.log10(maxVal)));
  let fraction = maxVal / power;
  let niceFraction = 10;
  if (fraction <= 1) niceFraction = 1;
  else if (fraction <= 2) niceFraction = 2;
  else if (fraction <= 5) niceFraction = 5;
  else niceFraction = 10;
  
  let niceMax = Math.ceil(maxVal * 1.05);
  // Default to 10 if near 10
  if (maxVal <= 10 && maxVal > 5) niceMax = 10;

  const steps = 5;
  const step = niceMax / steps;
  const ticks = [];
  for (let i = 0; i <= steps; i++) {
    ticks.push(Math.round((i * step) * 10) / 10);
  }
  return { max: niceMax, ticks };
}

export function WordChartRenderer({ chart, index }) {
  const [showTable, setShowTable] = useState(false);
  const [hoveredData, setHoveredData] = useState(null);

  const { title, type = 'column', categories = [], series = [] } = chart;
  const hasCategories = categories && categories.length > 0;
  const hasSeries = series && series.length > 0;

  if (!hasSeries) {
    return null;
  }

  // Calculate highest numeric value
  let overallMax = 0;
  series.forEach((s) => {
    (s.values || []).forEach((v) => {
      if (typeof v === 'number' && !isNaN(v) && v > overallMax) {
        overallMax = v;
      }
    });
  });

  const { max: yMax, ticks } = getAxisLimits(overallMax);

  // SVG Dimensions
  const svgWidth = 540;
  const svgHeight = 310;
  const marginLeft = 38;
  const marginRight = 110;
  const marginTop = title ? 36 : 22;
  const marginBottom = 40;

  const plotWidth = svgWidth - marginLeft - marginRight;
  const plotHeight = svgHeight - marginTop - marginBottom;

  const numCategories = Math.max(1, categories.length);
  const catSlotWidth = plotWidth / numCategories;
  const numSeries = series.length;
  const barWidth = Math.max(6, Math.min(26, (catSlotWidth * 0.7) / numSeries - 2));

  return (
    <div className="word-chart-card bg-white rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_rgba(4,53,59,0.06)] p-4 my-6">
      {/* Chart Header */}
      <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 text-primary flex items-center justify-center shrink-0">
            {type === 'pie' ? <PieChart size={17} /> : type === 'line' ? <LineChart size={17} /> : <BarChart3 size={17} />}
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-800 leading-snug">
              {title || `Figure ${index + 1}: Data Chart`}
            </h4>
            <span className="text-[11px] font-medium text-slate-400 capitalize">
              {type === 'column' ? 'Clustered Column Chart' : type === 'bar' ? 'Horizontal Bar Chart' : type === 'line' ? 'Line Graph' : 'Pie Chart'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-primary bg-teal-50 hover:bg-teal-100 transition-colors"
        >
          <Table2 size={14} />
          <span>{showTable ? 'Hide Data' : 'View Data'}</span>
          {showTable ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* SVG Canvas Area */}
      <div className="relative overflow-x-auto no-scrollbar py-2">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[420px] max-w-[620px] mx-auto select-none"
        >
          {/* Y Axis Grid lines and labels */}
          {ticks.map((tick, i) => {
            const y = marginTop + plotHeight - (tick / yMax) * plotHeight;
            return (
              <g key={`tick-${i}`}>
                <line
                  x1={marginLeft}
                  y1={y}
                  x2={marginLeft + plotWidth}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={marginLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="500"
                  fill="#64748b"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Bottom X-axis line */}
          <line
            x1={marginLeft}
            y1={marginTop + plotHeight}
            x2={marginLeft + plotWidth}
            y2={marginTop + plotHeight}
            stroke="#94a3b8"
            strokeWidth="1.2"
          />

          {/* Categories and Columns */}
          {categories.map((cat, catIdx) => {
            const centerX = marginLeft + catIdx * catSlotWidth + catSlotWidth / 2;
            const totalGroupWidth = numSeries * (barWidth + 2);
            const groupStartX = centerX - totalGroupWidth / 2;

            return (
              <g key={`cat-${catIdx}`}>
                {/* Category X-axis Label */}
                <text
                  x={centerX}
                  y={marginTop + plotHeight + 18}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#334155"
                >
                  {cat}
                </text>

                {/* Bars for each series */}
                {series.map((ser, serIdx) => {
                  const val = ser.values?.[catIdx] ?? 0;
                  const barH = (val / yMax) * plotHeight;
                  const barX = groupStartX + serIdx * (barWidth + 2);
                  const barY = marginTop + plotHeight - barH;
                  const color = ser.color || PALETTE[serIdx % PALETTE.length];
                  const isHovered = hoveredData?.catIdx === catIdx && hoveredData?.serIdx === serIdx;

                  return (
                    <g key={`bar-${serIdx}`}>
                      <rect
                        x={barX}
                        y={barY}
                        width={barWidth}
                        height={Math.max(1, barH)}
                        fill={color}
                        rx="2"
                        className="transition-all duration-150 cursor-pointer"
                        opacity={hoveredData && !isHovered ? 0.6 : 1}
                        onMouseEnter={() => setHoveredData({ cat, seriesName: ser.name, value: val, catIdx, serIdx })}
                        onMouseLeave={() => setHoveredData(null)}
                      />

                      {/* Display value above bar if hovered or on small bar count */}
                      {(isHovered || numCategories <= 4) && val > 0 && (
                        <text
                          x={barX + barWidth / 2}
                          y={barY - 4}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="700"
                          fill={isHovered ? '#0f172a' : '#64748b'}
                        >
                          {val}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Legend on the right */}
          <g transform={`translate(${svgWidth - marginRight + 16}, ${marginTop + 20})`}>
            {series.map((ser, serIdx) => {
              const color = ser.color || PALETTE[serIdx % PALETTE.length];
              const isHovered = hoveredData?.serIdx === serIdx;
              return (
                <g
                  key={`legend-${serIdx}`}
                  transform={`translate(0, ${serIdx * 24})`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredData({ serIdx, seriesName: ser.name })}
                  onMouseLeave={() => setHoveredData(null)}
                >
                  <rect
                    x="0"
                    y="0"
                    width="12"
                    height="12"
                    fill={color}
                    rx="2"
                  />
                  <text
                    x="18"
                    y="10"
                    fontSize="11"
                    fontWeight={isHovered ? '700' : '500'}
                    fill={isHovered ? '#0f172a' : '#334155'}
                  >
                    {ser.name}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Hover detail tooltip */}
        {hoveredData?.value !== undefined && (
          <div className="text-center text-xs text-slate-600 mt-2 font-medium">
            <span className="font-bold text-slate-800">{hoveredData.cat}</span> · {hoveredData.seriesName}: <span className="font-extrabold text-primary">{hoveredData.value}</span>
          </div>
        )}
      </div>

      {/* Collapsible Data Table */}
      {showTable && (
        <div className="mt-4 pt-3 border-t border-slate-100 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <th className="py-2 px-3 font-bold">Category</th>
                {series.map((ser, i) => (
                  <th key={i} className="py-2 px-3 font-bold">
                    <span className="inline-block w-2.5 h-2.5 rounded-xs mr-1.5 align-middle" style={{ backgroundColor: ser.color || PALETTE[i % PALETTE.length] }} />
                    {ser.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((cat, catIdx) => (
                <tr key={catIdx} className="border-b border-slate-100 hover:bg-teal-50/40">
                  <td className="py-2 px-3 font-semibold text-slate-800">{cat}</td>
                  {series.map((ser, serIdx) => (
                    <td key={serIdx} className="py-2 px-3 text-slate-600">
                      {ser.values?.[catIdx] ?? '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
