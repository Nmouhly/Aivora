"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { WorkflowContainer } from "@/components/workflow-container"
import { CreateModelDialog } from "@/components/create-model-dialog"
import { AIScene } from "@/components/ai-scene"
import { Brain, ArrowRight } from "lucide-react"
import type { CreateModelResponse } from "@/lib/api-client"

export default function RunnerPage() {
  const router = useRouter()
  const [model, setModel] = useState<CreateModelResponse | null>(null)

  useEffect(() => {
    const modelData = sessionStorage.getItem("selectedModel")
    if (modelData) {
      try {
        setModel(JSON.parse(modelData))
        sessionStorage.removeItem("selectedModel")
      } catch (error) {
        console.error("Failed to parse model data:", error)
      }
    }
  }, [])

  const handleModelCreated = (newModel: CreateModelResponse) => {
    setModel(newModel)
  }

  if (!model) {
    return (
      <main className="min-h-screen bg-background relative">
        {/* AI Scene Background */}
        <div className="fixed inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
            <AIScene />
          </div>
        </div>

        {/* Content */}
        <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
          <div className="max-w-2xl w-full text-center space-y-8">
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 w-fit mx-auto">
              <Brain className="w-4 h-4 text-blue-400" />
              <span className="text-sm font-medium text-blue-300">ML Model Builder</span>
            </div>

            {/* Title */}
            <div className="space-y-4">
              <h1 className="text-5xl lg:text-6xl font-bold tracking-tight">
                <span className="block text-white">Create Your</span>
                <span className="block bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                  ML Model
                </span>
              </h1>
              <p className="text-lg text-slate-300 max-w-xl mx-auto leading-relaxed">
                Start by creating a new model, then upload your dataset to begin training and deploy your AI solution
              </p>
            </div>

            {/* CTA Button */}
            <CreateModelDialog
              onModelCreated={handleModelCreated}
              trigger={
                <button className="inline-flex items-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all hover:shadow-lg hover:shadow-blue-500/50 hover:scale-105">
                  Create New Model
                  <ArrowRight className="w-5 h-5" />
                </button>
              }
            />

            {/* Back Button */}
            <button
              onClick={() => router.push("/")}
              className="block mx-auto text-slate-400 hover:text-white transition-colors text-sm"
            >
              ← Back to Home
            </button>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background relative">
      {/* AI Scene Background */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
          <AIScene />
        </div>
      </div>

      {/* Workflow Content */}
      <div className="relative z-10">
        <WorkflowContainer model={model} onBack={() => setModel(null)} onComplete={() => router.push("/")} />
      </div>
    </main>
  )
}