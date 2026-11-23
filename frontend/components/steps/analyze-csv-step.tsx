"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { apiClient, type CreateModelResponse, type AnalyzeCSVResponse } from "@/lib/api-client"
import { Loader2, AlertCircle, Database, Columns, CheckCircle2 } from "lucide-react"

interface AnalyzeCSVStepProps {
  model: CreateModelResponse
  csvFile?: File
  onNext: (state: any) => void
  onPrevious: () => void
}

export function AnalyzeCSVStep({ model, csvFile, onNext, onPrevious }: AnalyzeCSVStepProps) {
  const [analysis, setAnalysis] = useState<AnalyzeCSVResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const analyze = async () => {
      try {
        const result = await apiClient.analyzeCSV(model.id)
        setAnalysis(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to analyze CSV")
      } finally {
        setLoading(false)
      }
    }

    analyze()
  }, [model.id])

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
          Analyzing Data...
        </h2>
        <div className="bg-slate-800/50 border border-blue-500/20 rounded-xl p-12 text-center backdrop-blur-sm">
          <Loader2 className="w-12 h-12 text-blue-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Processing your dataset...</p>
        </div>
      </div>
    )
  }

  if (error || !analysis) {
    return (
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-white">Data Analysis</h2>
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-6 py-4 rounded-xl flex items-start gap-3 backdrop-blur-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error || "Failed to analyze data"}</span>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={onPrevious}
            className="flex-1 border-slate-700/50 text-slate-300 hover:bg-slate-800/50 h-12 rounded-lg"
          >
            Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
          Data Analysis
        </h2>
        <p className="text-slate-400 text-lg">Review your dataset before training</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-4">
        {/* Total Rows Card */}
        <div className="group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-lg transition-all group-hover:from-blue-500/20 group-hover:to-cyan-500/20" />
          <div className="relative bg-slate-800/60 border border-blue-500/20 rounded-lg p-4 backdrop-blur-xl hover:border-blue-500/40 transition-all hover:shadow-lg hover:shadow-blue-500/10">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Rows</div>
              <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <Database className="w-3.5 h-3.5 text-blue-400" />
              </div>
            </div>
            <div className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              {analysis.n_rows.toLocaleString()}
            </div>
            <div className="mt-2 h-0.5 w-full bg-slate-700/50 rounded-full overflow-hidden">
              <div className="h-full w-full bg-gradient-to-r from-blue-500 to-cyan-500 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Total Columns Card */}
        <div className="group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 rounded-lg transition-all group-hover:from-cyan-500/20 group-hover:to-blue-500/20" />
          <div className="relative bg-slate-800/60 border border-cyan-500/20 rounded-lg p-4 backdrop-blur-xl hover:border-cyan-500/40 transition-all hover:shadow-lg hover:shadow-cyan-500/10">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Columns</div>
              <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                <Columns className="w-3.5 h-3.5 text-cyan-400" />
              </div>
            </div>
            <div className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
              {analysis.n_columns.toLocaleString()}
            </div>
            <div className="mt-2 h-0.5 w-full bg-slate-700/50 rounded-full overflow-hidden">
              <div className="h-full w-full bg-gradient-to-r from-cyan-500 to-blue-500 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Status Card */}
        <div className="group relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-lg transition-all group-hover:from-green-500/20 group-hover:to-emerald-500/20" />
          <div className="relative bg-slate-800/60 border border-green-500/20 rounded-lg p-4 backdrop-blur-xl hover:border-green-500/40 transition-all hover:shadow-lg hover:shadow-green-500/10">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Status</div>
              <div className="w-7 h-7 rounded-lg bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-green-400 flex items-center gap-2">
              Ready
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
              </span>
            </div>
            <div className="mt-2 h-0.5 w-full bg-slate-700/50 rounded-full overflow-hidden">
              <div className="h-full w-full bg-gradient-to-r from-green-500 to-emerald-500 animate-pulse" />
            </div>
          </div>
        </div>
      </div>

      {/* Columns Section */}
      <div>
        <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
          <Columns className="w-5 h-5 text-cyan-400" />
          Columns ({analysis.n_columns})
        </h3>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-5 backdrop-blur-sm max-h-48 overflow-y-auto scrollbar-thin scrollbar-thumb-blue-500/50 scrollbar-track-slate-700/30">
          <div className="flex flex-wrap gap-2">
            {analysis.columns.map((col, index) => (
              <div
                key={col}
                className="bg-slate-700/50 border border-blue-500/20 rounded-lg px-4 py-2 text-sm text-slate-200 
                           hover:border-blue-500/40 hover:bg-slate-700/70 transition-all cursor-default
                           flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                {col}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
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
          onClick={() =>
            onNext({
              columns: analysis.columns,
              nRows: analysis.n_rows,
              nColumns: analysis.n_columns,
            })
          }
          className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 
                     text-white h-12 rounded-lg shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 
                     transition-all font-semibold"
        >
          Next
        </Button>
      </div>
    </div>
  )
}