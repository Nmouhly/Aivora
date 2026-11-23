"use client"

import type React from "react"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { apiClient, type CreateModelResponse } from "@/lib/api-client"
import { Loader2, Sparkles } from "lucide-react"

interface CreateModelDialogProps {
  onModelCreated: (model: CreateModelResponse) => void
  trigger: React.ReactNode
}

export function CreateModelDialog({ onModelCreated, trigger }: CreateModelDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({ name: "", description: "" })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    try {
      setLoading(true)
      const model = await apiClient.createModel({
        name: formData.name,
        description: formData.description
      })
      onModelCreated(model)
      setOpen(false)
      setFormData({ name: "", description: "" })
    } catch (error) {
      console.error("Failed to create model:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-2xl shadow-blue-500/10 max-w-md">
        <DialogHeader className="space-y-4">
          {/* Logo Badge */}
          <div className="mx-auto w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-500/20 flex items-center justify-center p-2">
            <img 
              src="/images/brain.png" 
              alt="Aivora Logo" 
              className="w-full h-full object-contain drop-shadow-lg"
            />
          </div>

          <div className="text-center space-y-2">
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              Create New Model
            </DialogTitle>
            <DialogDescription className="text-slate-400 text-base">
              Give your model a name and optional description to get started.
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-6">
          <div className="space-y-3">
            <Label htmlFor="name" className="text-slate-200 text-sm font-medium flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              Model Name
            </Label>
            <Input
              id="name"
              placeholder="e.g., Customer Churn Predictor"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && formData.name.trim()) {
                  handleSubmit(e)
                }
              }}
              className="bg-slate-800/50 border-slate-700/50 text-white placeholder-slate-500 
                         focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 
                         h-12 rounded-lg transition-all"
              disabled={loading}
              autoFocus
            />
          </div>

          <div className="space-y-3">
            <Label htmlFor="description" className="text-slate-200 text-sm font-medium flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Description <span className="text-slate-500 text-xs font-normal">(Optional)</span>
            </Label>
            <Textarea
              id="description"
              placeholder="Describe what this model does and its purpose..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="bg-slate-800/50 border-slate-700/50 text-white placeholder-slate-500 
                         focus:border-cyan-500/50 focus:ring-2 focus:ring-cyan-500/20 
                         min-h-28 rounded-lg transition-all resize-none"
              disabled={loading}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="flex-1 border-slate-700/50 text-slate-300 hover:bg-slate-800/50 
                         hover:border-slate-600 h-12 rounded-lg transition-all"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button 
              type="button"
              onClick={handleSubmit}
              className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 
                         hover:to-cyan-700 text-white gap-2 h-12 rounded-lg shadow-lg 
                         shadow-blue-500/25 hover:shadow-blue-500/40 transition-all font-semibold
                         disabled:opacity-50 disabled:cursor-not-allowed" 
              disabled={loading || !formData.name.trim()}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? "Creating..." : "Create Model"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}