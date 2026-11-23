"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { apiClient, type CreateModelResponse } from "@/lib/api-client"
import { Upload, File, AlertCircle } from "lucide-react"

interface UploadCSVStepProps {
  model: CreateModelResponse
  onNext: (state: any) => void
}

export function UploadCSVStep({ model, onNext }: UploadCSVStepProps) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [dragActive, setDragActive] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    validateAndSetFile(selectedFile)
  }

  const validateAndSetFile = (selectedFile: File | undefined) => {
    if (selectedFile && selectedFile.type === "text/csv") {
      setFile(selectedFile)
      setError("")
    } else {
      setError("Please select a valid CSV file")
      setFile(null)
    }
  }

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const droppedFile = e.dataTransfer.files?.[0]
    validateAndSetFile(droppedFile)
  }

  const handleUpload = async () => {
    if (!file) return

    setLoading(true)
    setError("")

    try {
      await apiClient.uploadCSV(model.id, file)
      onNext({ csvFile: file })
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload CSV")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Upload Training Data</h2>
        <p className="text-muted-foreground">Select a CSV file to train your model</p>
      </div>

      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-12 text-center transition-all ${
          dragActive
            ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30"
            : "border-border hover:border-blue-300 hover:bg-muted/30"
        }`}
      >
        <input
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          disabled={loading}
          className="hidden"
          id="csv-input"
        />
        <label htmlFor="csv-input" className="cursor-pointer block">
          {file ? (
            <div className="space-y-2">
              <File className="mx-auto h-12 w-12 text-blue-500" />
              <div className="text-lg font-semibold text-foreground">{file.name}</div>
              <div className="text-sm text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
              <div className="text-xs text-muted-foreground pt-2">Click to change file</div>
            </div>
          ) : (
            <div className="space-y-2">
              <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
              <div className="text-lg font-semibold text-foreground">Click to upload or drag and drop</div>
              <div className="text-sm text-muted-foreground">CSV files only (max size: 100MB)</div>
            </div>
          )}
        </label>
      </div>

      {error && (
        <div className="bg-destructive/20 text-destructive px-4 py-3 rounded flex gap-2 items-start">
          <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {file && (
        <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
          <div className="text-sm text-green-800 dark:text-green-200">✓ File ready to upload</div>
        </div>
      )}

      <div className="flex gap-3 pt-4">
        <Button variant="outline" disabled={!file || loading} className="flex-1 bg-transparent">
          Skip
        </Button>
        <Button onClick={handleUpload} disabled={!file || loading} className="flex-1">
          {loading ? "Uploading..." : "Next"}
        </Button>
      </div>
    </div>
  )
}
