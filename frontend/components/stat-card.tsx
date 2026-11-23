"use client"

import { useEffect, useState } from "react"
import { Card } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"

interface StatCardProps {
  label: string
  value: number | string
  icon: LucideIcon
  color: "blue" | "green" | "orange" | "purple"
  animated?: boolean
}

export function StatCard({ label, value, icon: Icon, color, animated = true }: StatCardProps) {
  const [displayValue, setDisplayValue] = useState(0)

  useEffect(() => {
    if (!animated || typeof value !== "number") return

    let start = 0
    const end = value
    const duration = 1000
    const increment = end / (duration / 16)

    const interval = setInterval(() => {
      start += increment
      if (start >= end) {
        setDisplayValue(end)
        clearInterval(interval)
      } else {
        setDisplayValue(Math.floor(start))
      }
    }, 16)

    return () => clearInterval(interval)
  }, [value, animated])

  const colorClasses = {
    blue: "bg-blue-500/10 text-blue-400 group-hover:bg-blue-500/20 border-blue-500/30 group-hover:border-blue-400/50",
    green: "bg-cyan-500/10 text-cyan-400 group-hover:bg-cyan-500/20 border-cyan-500/30 group-hover:border-cyan-400/50",
    orange:
      "bg-amber-500/10 text-amber-400 group-hover:bg-amber-500/20 border-amber-500/30 group-hover:border-amber-400/50",
    purple:
      "bg-violet-500/10 text-violet-400 group-hover:bg-violet-500/20 border-violet-500/30 group-hover:border-violet-400/50",
  }

  const borderClasses = {
    blue: "border-slate-700 group-hover:border-blue-500/50 group-hover:shadow-lg group-hover:shadow-blue-500/10",
    green: "border-slate-700 group-hover:border-cyan-500/50 group-hover:shadow-lg group-hover:shadow-cyan-500/10",
    orange: "border-slate-700 group-hover:border-amber-500/50 group-hover:shadow-lg group-hover:shadow-amber-500/10",
    purple: "border-slate-700 group-hover:border-violet-500/50 group-hover:shadow-lg group-hover:shadow-violet-500/10",
  }

  return (
    <Card className={`p-6 group transition-all duration-300 ${borderClasses[color]} animate-fade-in bg-slate-900/50`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm text-slate-400 font-medium uppercase tracking-wide">{label}</p>
          <p className="text-4xl font-bold text-white mt-2 tabular-nums">{animated ? displayValue : value}</p>
        </div>
        <div className={`p-3 rounded-lg transition-all duration-300 border ${colorClasses[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </Card>
  )
}
