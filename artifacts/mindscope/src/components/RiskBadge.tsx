import { cn } from "@/lib/utils";
import { ProfileRiskLevel, AnalysisRiskLevel, AnalysisDetailRiskLevel } from "@workspace/api-client-react";

type RiskLevel = ProfileRiskLevel | AnalysisRiskLevel | AnalysisDetailRiskLevel;

export function RiskBadge({ level, className }: { level: RiskLevel, className?: string }) {
  const getColors = (level: RiskLevel) => {
    switch (level) {
      case "low": return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
      case "moderate": return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
      case "elevated": return "bg-orange-500/20 text-orange-400 border-orange-500/30";
      case "high": return "bg-red-500/20 text-red-400 border-red-500/30";
      case "critical": return "bg-rose-600/30 text-rose-300 border-rose-500/50 animate-pulse";
      default: return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    }
  };

  return (
    <span className={cn("px-2.5 py-0.5 rounded-full text-xs font-medium border uppercase tracking-wider", getColors(level), className)}>
      {level}
    </span>
  );
}
