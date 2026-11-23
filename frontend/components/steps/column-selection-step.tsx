"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ArrowRight, Check, Sparkles, Target } from "lucide-react"

interface ColumnSelectionStepProps {
  columns: string[]
  inputColumns: string[]
  outputColumns: string[]
  onNext: (state: any) => void
  onPrevious: () => void
}

export function ColumnSelectionStep({
  columns,
  inputColumns: initialInputColumns,
  outputColumns: initialOutputColumns,
  onNext,
  onPrevious,
}: ColumnSelectionStepProps) {
  const [featureColumns, setFeatureColumns] = useState<string[]>(initialInputColumns)
  const [targetColumns, setTargetColumns] = useState<string[]>(initialOutputColumns)

  const toggleFeature = (col: string) => {
    // Si la colonne est déjà dans target, on ne peut pas la sélectionner dans features
    if (targetColumns.includes(col)) {
      return
    }
    
    if (featureColumns.includes(col)) {
      setFeatureColumns((prev) => prev.filter((c) => c !== col))
    } else {
      setFeatureColumns((prev) => [...prev, col])
    }
  }

  const toggleTarget = (col: string) => {
    if (targetColumns.includes(col)) {
      setTargetColumns((prev) => prev.filter((c) => c !== col))
    } else {
      // Retirer de features si elle y est
      setFeatureColumns((prev) => prev.filter((c) => c !== col))
      // Remplacer le target actuel par le nouveau (un seul target à la fois)
      setTargetColumns([col])
    }
  }

  const selectAllFeatures = () => {
    const availableColumns = columns.filter((c) => !targetColumns.includes(c))
    if (featureColumns.length === availableColumns.length) {
      setFeatureColumns([])
    } else {
      setFeatureColumns(availableColumns)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
          Select Columns
        </h2>
        <p className="text-slate-400 text-lg">Choose feature columns and one target column for training</p>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="text-xs text-slate-500 uppercase tracking-wider">Features</div>
              <div className="text-2xl font-bold text-blue-400">{featureColumns.length}</div>
            </div>
          </div>
        </div>
        <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
              <Target className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <div className="text-xs text-slate-500 uppercase tracking-wider">Target</div>
              <div className="text-2xl font-bold text-cyan-400">{targetColumns.length}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Feature Columns */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-400" />
              Features
            </h3>
            <button 
              onClick={selectAllFeatures} 
              className="text-sm text-blue-400 hover:text-blue-300 transition-colors font-medium"
            >
              {featureColumns.length === columns.filter((c) => !targetColumns.includes(c)).length
                ? "Deselect All"
                : "Select All"}
            </button>
          </div>
          <div className="space-y-2 bg-slate-800/50 border border-blue-500/20 rounded-xl p-4 backdrop-blur-sm max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-blue-500/50 scrollbar-track-slate-700/30">
            {columns.map((col) => {
              const isChecked = featureColumns.includes(col)
              const isDisabled = targetColumns.includes(col)
              
              return (
                <label
                  key={col}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                    isDisabled 
                      ? "opacity-40 cursor-not-allowed" 
                      : "cursor-pointer " + (isChecked
                        ? "bg-blue-500/20 border border-blue-500/30"
                        : "hover:bg-slate-700/30 border border-transparent")
                  }`}
                >
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={() => toggleFeature(col)}
                    disabled={isDisabled}
                    className="border-2 border-blue-500/50 data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                  />
                  <span className={`flex-1 transition-colors ${
                    isChecked ? "text-white font-medium" : "text-slate-400"
                  }`}>
                    {col}
                  </span>
                  {isChecked && (
                    <Check className="w-4 h-4 text-blue-400 animate-in zoom-in duration-200" />
                  )}
                </label>
              )
            })}
          </div>
        </div>

        {/* Target Columns */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-cyan-400" />
              Target
            </h3>
          </div>
          <div className="space-y-2 bg-slate-800/50 border border-cyan-500/20 rounded-xl p-4 backdrop-blur-sm max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-cyan-500/50 scrollbar-track-slate-700/30">
            {columns.map((col) => {
              const isChecked = targetColumns.includes(col)
              
              return (
                <label
                  key={col}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all cursor-pointer ${
                    isChecked
                      ? "bg-cyan-500/20 border border-cyan-500/30"
                      : "hover:bg-slate-700/30 border border-transparent"
                  }`}
                >
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={() => toggleTarget(col)}
                    className="border-2 border-cyan-500/50 data-[state=checked]:bg-cyan-600 data-[state=checked]:border-cyan-600"
                  />
                  <span className={`flex-1 transition-colors ${
                    isChecked ? "text-white font-medium" : "text-slate-400"
                  }`}>
                    {col}
                  </span>
                  {isChecked && (
                    <Check className="w-4 h-4 text-cyan-400 animate-in zoom-in duration-200" />
                  )}
                </label>
              )
            })}
          </div>
        </div>
      </div>

      {/* Validation message */}
      {(featureColumns.length === 0 || targetColumns.length === 0) && (
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4 backdrop-blur-sm">
          <p className="text-orange-300 text-sm">
            ⚠️ Please select at least one feature column and one target column to continue.
          </p>
        </div>
      )}

      {/* Success message */}
      {featureColumns.length > 0 && targetColumns.length > 0 && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 backdrop-blur-sm animate-in fade-in duration-300">
          <p className="text-green-300 text-sm flex items-center gap-2">
            <Check className="w-4 h-4" />
            Configuration complete! {featureColumns.length} feature{featureColumns.length > 1 ? 's' : ''} and 1 target column selected.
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
          onClick={() => onNext({ inputColumns: featureColumns, outputColumns: targetColumns })}
          disabled={featureColumns.length === 0 || targetColumns.length === 0}
          className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 
                     text-white h-12 rounded-lg shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 
                     transition-all font-semibold disabled:opacity-50 disabled:cursor-not-allowed
                     flex items-center justify-center gap-2"
        >
          Next
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}