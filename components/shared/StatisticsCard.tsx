'use client';
import React from "react";

interface StatisticsCardProps {
  label: string;
  value: number | string;
  percentage?: number;
  icon: React.ReactNode;
  percentageColor?: string;
  backgroundColor?: string;
  iconBgColor?: string;
}

const StatisticsCard: React.FC<StatisticsCardProps> = ({
  label,
  value,
  percentage,
  icon,
  percentageColor = "hsl(var(--success))",
  backgroundColor,
  iconBgColor,
}) => {
  // Set default colors based on theme
  const defaultBgColor = "hsl(var(--muted))";
  const defaultIconBgColor = "hsl(var(--secondary))";
  
  // Use provided colors or defaults based on theme
  const bgColor = backgroundColor || defaultBgColor;
  const iconBg = iconBgColor || defaultIconBgColor;
  
  // Theme tokens follow light, dark and green themes
  const textColor = "text-foreground";
  return (
    <div
      style={{ background: bgColor }}
      className={`flex items-center justify-between rounded-xl p-4 min-w-[270px] min-h-[110px] ${textColor}`}
    >
      {/* icon */}
      <div
        className="flex items-center justify-center rounded-lg ml-4"
        style={{ background: iconBg, width: 40, height: 40 }}
      >
        {icon}
      </div>

      {/* label and value */}
      <div className="flex flex-col justify-center flex-1">
        <div className={`text-lg mb-1 text-muted-foreground`} style={{ fontWeight: 400 }}>
          {label}
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-2xl font-normal text-foreground`}>{value}</span>
          {percentage !== undefined && (
            <span
              className="text-sm font-normal"
              style={{ color: percentageColor }}
            >
              ({percentage}%)
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatisticsCard;
