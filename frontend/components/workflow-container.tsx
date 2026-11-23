"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { UploadCSVStep } from "./steps/upload-csv-step"
import { AnalyzeCSVStep } from "./steps/analyze-csv-step"
import { TaskSelectionStep } from "./steps/task-selection-step"
import { ColumnSelectionStep } from "./steps/column-selection-step"
import { TrainingStep } from "./steps/training-step"
import { AIScene } from "@/components/ai-scene"
import type { CreateModelResponse } from "@/lib/api-client"
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react"

type WorkflowStep = "upload" | "analyze" | "taskSelection" | "columnSelection" | "training"

interface WorkflowState {
  csvFile?: File
  columns: string[]
  nRows: number
  nColumns: number
  task?: "classification" | "regression"
  inputColumns: string[]
  outputColumns: string[]
  trainingResults?: any
  bestAlgorithm?: string
}

interface WorkflowContainerProps {
  model: CreateModelResponse | null
  onBack: () => void
  onComplete?: () => void
}

export function WorkflowContainer({ model, onBack, onComplete }: WorkflowContainerProps) {
  const [currentStep, setCurrentStep] = useState<WorkflowStep>("upload")
  const [showBackAlert, setShowBackAlert] = useState(false)
  const [state, setState] = useState<WorkflowState>({
    columns: [],
    nRows: 0,
    nColumns: 0,
    inputColumns: [],
    outputColumns: [],
  })

  const steps: { id: WorkflowStep; label: string; number: number }[] = [
    { id: "upload", label: "Upload CSV", number: 1 },
    { id: "analyze", label: "Analyze Data", number: 2 },
    { id: "taskSelection", label: "Select Task", number: 3 },
    { id: "columnSelection", label: "Select Columns", number: 4 },
    { id: "training", label: "Train Model", number: 5 },
  ]

  const currentStepNumber = steps.findIndex((s) => s.id === currentStep) + 1

  const handleNext = (newState?: Partial<WorkflowState>) => {
    if (newState) setState((prev) => ({ ...prev, ...newState }))
    const currentIndex = steps.findIndex((s) => s.id === currentStep)
    if (currentIndex < steps.length - 1) {
      setCurrentStep(steps[currentIndex + 1].id)
    }
  }

  const handlePrevious = () => {
    const currentIndex = steps.findIndex((s) => s.id === currentStep)
    if (currentIndex > 0) {
      setCurrentStep(steps[currentIndex - 1].id)
    }
  }

  const handleBackClick = () => {
    setShowBackAlert(true)
  }

  const handleConfirmBack = () => {
    setShowBackAlert(false)
    onBack()
  }

  return (
    <main className="min-h-screen bg-background relative">
      {/* AI Scene Background */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
          <AIScene />
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Button
            variant="ghost"
            onClick={handleBackClick}
            className="mb-8 gap-2 text-slate-400 hover:text-blue-400 hover:bg-slate-800/50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>

          <div className="mb-8 space-y-2">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              {model?.name || "Create Model"}
            </h1>
            <p className="text-slate-400 text-lg">
              {model?.description || "Train your machine learning model step by step"}
            </p>
          </div>

          {/* Progress Steps - Modern Timeline */}
          <div className="mb-12 relative">
            {/* Background line */}
            <div className="absolute top-6 left-0 right-0 h-0.5 bg-slate-800/50" />
            
            {/* Active progress line */}
            <div 
              className="absolute top-6 left-0 h-0.5 bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-500 ease-out shadow-lg shadow-blue-500/50"
              style={{ width: `${((currentStepNumber - 1) / (steps.length - 1)) * 100}%` }}
            />

            <div className="relative flex items-start justify-between">
              {steps.map((step, index) => {
                const isCompleted = index < currentStepNumber - 1
                const isCurrent = index === currentStepNumber - 1
                const isPending = index > currentStepNumber - 1

                return (
                  <div key={step.id} className="flex flex-col items-center" style={{ flex: 1 }}>
                    {/* Step Circle */}
                    <div
                      className={`relative flex h-12 w-12 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ${
                        isCompleted
                          ? "bg-gradient-to-br from-blue-600 to-cyan-600 text-white shadow-xl shadow-blue-500/40 scale-100"
                          : isCurrent
                            ? "bg-slate-800 text-blue-400 ring-4 ring-blue-500/30 shadow-xl shadow-blue-500/30 scale-110 animate-pulse"
                            : "bg-slate-800/30 text-slate-600 border-2 border-slate-700/50 scale-90"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-6 h-6 animate-in zoom-in duration-300" />
                      ) : isCurrent ? (
                        <div className="relative">
                          <Circle className="w-6 h-6 fill-blue-400" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-xs font-bold text-slate-900">{step.number}</span>
                          </div>
                        </div>
                      ) : (
                        step.number
                      )}
                      
                      {/* Glow effect for current step */}
                      {isCurrent && (
                        <div className="absolute inset-0 rounded-full bg-blue-500/20 animate-ping" />
                      )}
                    </div>

                    {/* Step Label */}
                    <div className="mt-3 text-center">
                      <div
                        className={`text-sm font-semibold transition-colors duration-300 ${
                          isCurrent
                            ? "text-blue-400"
                            : isCompleted
                              ? "text-cyan-400"
                              : "text-slate-600"
                        }`}
                      >
                        {step.label}
                      </div>
                      <div className={`text-xs mt-1 transition-opacity duration-300 ${
                        isCurrent ? "text-slate-500 opacity-100" : "opacity-0"
                      }`}>
                        In Progress
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Content Card */}
          <Card className="p-8 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-2xl shadow-blue-500/5">
            {currentStep === "upload" && model && <UploadCSVStep model={model} onNext={handleNext} />}
            {currentStep === "analyze" && (
              <AnalyzeCSVStep model={model!} csvFile={state.csvFile} onNext={handleNext} onPrevious={handlePrevious} />
            )}
            {currentStep === "taskSelection" && <TaskSelectionStep onNext={handleNext} onPrevious={handlePrevious} />}
            {currentStep === "columnSelection" && (
              <ColumnSelectionStep
                columns={state.columns}
                inputColumns={state.inputColumns}
                outputColumns={state.outputColumns}
                onNext={handleNext}
                onPrevious={handlePrevious}
              />
            )}
            {currentStep === "training" && (
              <TrainingStep
                model={model!}
                task={state.task!}
                inputColumns={state.inputColumns}
                outputColumns={state.outputColumns}
                onNext={handleNext}
                onPrevious={handlePrevious}
              />
            )}
          </Card>

          {/* Alert Dialog for Back Navigation */}
          <AlertDialog open={showBackAlert} onOpenChange={setShowBackAlert}>
            <AlertDialogContent className="bg-slate-900/95 border-slate-700/50 backdrop-blur-xl">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-xl font-bold text-white">
                  Leave Workflow?
                </AlertDialogTitle>
                <AlertDialogDescription className="text-slate-400 text-base">
                  Are you sure you want to go back to home? Your current progress in this workflow will be lost, 
                  but the model "{model?.name}" will remain saved.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleConfirmBack}
                  className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white"
                >
                  Yes, Go Back
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </main>
  )
}