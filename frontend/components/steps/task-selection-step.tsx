"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Tag, TrendingUp, CheckCircle2 } from "lucide-react"

interface TaskSelectionStepProps {
  onNext: (state: any) => void
  onPrevious: () => void
}

export function TaskSelectionStep({ onNext, onPrevious }: TaskSelectionStepProps) {
  const [selected, setSelected] = useState<"classification" | "regression" | null>(null)

  const tasks = [
    {
      id: "classification",
      title: "Classification",
      description: "Predict categories or classes (e.g., spam/not spam, customer segments)",
      icon: Tag,
      gradient: "from-blue-500 to-cyan-500",
      bgGradient: "from-blue-500/10 to-cyan-500/10",
      borderColor: "border-blue-500/30",
      hoverBorderColor: "hover:border-blue-500/50",
      selectedBorderColor: "border-blue-500",
      iconColor: "text-blue-400",
      bgHover: "hover:from-blue-500/15 hover:to-cyan-500/15",
    },
    {
      id: "regression",
      title: "Regression",
      description: "Predict continuous values (e.g., price, temperature, sales)",
      icon: TrendingUp,
      gradient: "from-cyan-500 to-blue-500",
      bgGradient: "from-cyan-500/10 to-blue-500/10",
      borderColor: "border-cyan-500/30",
      hoverBorderColor: "hover:border-cyan-500/50",
      selectedBorderColor: "border-cyan-500",
      iconColor: "text-cyan-400",
      bgHover: "hover:from-cyan-500/15 hover:to-blue-500/15",
    },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
          Select Task Type
        </h2>
        <p className="text-slate-400 text-lg">Choose the type of prediction you want to make</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {tasks.map((task) => {
          const Icon = task.icon
          const isSelected = selected === task.id
          
          return (
            <button
              key={task.id}
              onClick={() => setSelected(task.id as "classification" | "regression")}
              className={`group relative overflow-hidden rounded-xl transition-all text-left cursor-pointer ${
                isSelected ? "scale-[1.02]" : "hover:scale-[1.01]"
              }`}
            >
              {/* Background gradient */}
              <div className={`absolute inset-0 bg-gradient-to-br ${task.bgGradient} transition-all ${
                isSelected ? "opacity-100" : "opacity-50 group-hover:opacity-75"
              }`} />
              
              {/* Content */}
              <div className={`relative bg-slate-800/60 backdrop-blur-xl border-2 rounded-xl p-6 transition-all ${
                isSelected 
                  ? `${task.selectedBorderColor} shadow-lg shadow-${task.gradient.split(' ')[1].replace('to-', '')}/20` 
                  : `${task.borderColor} ${task.hoverBorderColor}`
              }`}>
                {/* Header with icon */}
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${task.bgGradient} border ${task.borderColor} flex items-center justify-center transition-transform ${
                    isSelected ? "scale-110" : "group-hover:scale-105"
                  }`}>
                    <Icon className={`w-7 h-7 ${task.iconColor}`} />
                  </div>
                  
                  {/* Selected indicator */}
                  {isSelected && (
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${task.gradient} flex items-center justify-center animate-in zoom-in duration-200`}>
                      <CheckCircle2 className="w-5 h-5 text-white" />
                    </div>
                  )}
                </div>

                {/* Title */}
                <h3 className={`text-xl font-bold mb-2 transition-colors ${
                  isSelected 
                    ? `bg-gradient-to-r ${task.gradient} bg-clip-text text-transparent` 
                    : "text-white group-hover:text-blue-300"
                }`}>
                  {task.title}
                </h3>

                {/* Description */}
                <p className="text-sm text-slate-400 leading-relaxed">
                  {task.description}
                </p>

                {/* Bottom indicator bar */}
                <div className="mt-4 h-1 w-full bg-slate-700/50 rounded-full overflow-hidden">
                  <div className={`h-full bg-gradient-to-r ${task.gradient} transition-all duration-300 ${
                    isSelected ? "w-full" : "w-0 group-hover:w-1/3"
                  }`} />
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Info message */}
      {selected && (
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 backdrop-blur-sm animate-in fade-in duration-300">
          <p className="text-blue-300 text-sm">
            ✓ You selected <span className="font-semibold">{selected}</span>. Click Next to continue.
          </p>
        </div>
      )}

      <div className="flex gap-4 pt-4">
        <Button
          variant="outline"
          onClick={onPrevious}
          className="flex-1 border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 
                     h-12 rounded-lg transition-all"
        >
          Back
        </Button>
        <Button
          onClick={() => onNext({ task: selected })}
          disabled={!selected}
          className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 
                     text-white h-12 rounded-lg shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 
                     transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
        </Button>
      </div>
    </div>
  )
}