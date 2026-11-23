"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { apiClient, type APIResponse } from "@/lib/api-client"
import { Loader2, Zap, CheckCircle2, Activity } from "lucide-react"

interface SelectAPIDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAPISelected: (api: APIResponse) => void
}

export function SelectAPIDialog({ open, onOpenChange, onAPISelected }: SelectAPIDialogProps) {
  const [apis, setApis] = useState<APIResponse[]>([])
  const [selectedApiId, setSelectedApiId] = useState<string>("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>("")

  useEffect(() => {
    if (open) {
      loadAPIs()
    }
  }, [open])

  const loadAPIs = async () => {
    try {
      setLoading(true)
      setError("")
      const response = await apiClient.listAPIs()
      setApis(response.apis)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load APIs")
    } finally {
      setLoading(false)
    }
  }

  const handleSelect = () => {
    const selected = apis.find((api) => api.id.toString() === selectedApiId)
    if (selected) {
      onAPISelected(selected)
      onOpenChange(false)
    }
  }

  const selectedApi = apis.find((api) => api.id.toString() === selectedApiId)
  const successRate = selectedApi 
    ? ((selectedApi.metrics.successful_requests / selectedApi.metrics.total_requests) * 100).toFixed(1)
    : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-slate-900/95 border-slate-700/50 backdrop-blur-2xl shadow-2xl shadow-blue-500/10 rounded-2xl">
        <DialogHeader className="space-y-3 pb-2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-500/30">
              <Zap className="w-5 h-5 text-blue-400" />
            </div>
            <DialogTitle className="bg-gradient-to-r from-blue-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent text-2xl font-bold">
              Select API
            </DialogTitle>
          </div>
          <DialogDescription className="text-slate-400 text-base">
            Choose an API to use for making predictions
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="text-sm text-red-300 bg-gradient-to-r from-red-500/10 to-red-600/10 border border-red-500/30 rounded-xl p-4 backdrop-blur-sm">
            <div className="flex items-start gap-2">
              <div className="mt-0.5">⚠️</div>
              <div>{error}</div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full"></div>
              <Loader2 className="h-8 w-8 animate-spin text-blue-400 relative z-10" />
            </div>
            <p className="text-slate-400 text-sm">Loading APIs...</p>
          </div>
        ) : apis.length === 0 ? (
          <div className="text-center py-12 space-y-4">
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-slate-700/20 blur-2xl rounded-full"></div>
              <div className="relative bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
                <Zap className="w-12 h-12 text-slate-500 mx-auto" />
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-slate-300 font-medium">No APIs available</p>
              <p className="text-slate-500 text-sm">Create your first API to get started</p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-3">
              <Label htmlFor="api-select" className="text-white font-semibold text-sm flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                Available APIs
              </Label>
              <Select value={selectedApiId} onValueChange={setSelectedApiId}>
                <SelectTrigger 
                  id="api-select" 
                  className="h-12 bg-slate-800/50 border-slate-700/50 text-white placeholder-slate-500 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all rounded-xl hover:bg-slate-800/70"
                >
                  <SelectValue placeholder="Select an API..." />
                </SelectTrigger>
                <SelectContent className="bg-slate-900/98 border-slate-700/50 backdrop-blur-xl rounded-xl">
                  {apis.map((api) => (
                    <SelectItem 
                      key={api.id} 
                      value={api.id.toString()}
                      className="text-white hover:bg-slate-800/70 focus:bg-slate-800/70 transition-all rounded-lg my-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-cyan-400" />
                        <span className="font-medium">{api.api_name}</span>
                        <span className="text-slate-500 text-xs">Model {api.model_id}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedApiId && selectedApi && (
              <div className="relative overflow-hidden rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-500/10 via-cyan-500/5 to-blue-500/10 backdrop-blur-sm">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-cyan-500/5"></div>
                <div className="relative p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-500/20 rounded-lg">
                      <CheckCircle2 className="w-4 h-4 text-blue-400" />
                    </div>
                    <h4 className="font-semibold text-white">API Details</h4>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1 bg-slate-900/30 rounded-lg p-3 border border-slate-700/30">
                      <p className="text-xs text-slate-400 font-medium">Total Requests</p>
                      <p className="text-2xl font-bold text-white">
                        {selectedApi.metrics.total_requests}
                      </p>
                    </div>
                    
                    <div className="space-y-1 bg-slate-900/30 rounded-lg p-3 border border-slate-700/30">
                      <p className="text-xs text-slate-400 font-medium">Success Rate</p>
                      <p className="text-2xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                        {successRate}%
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-400 pt-2 border-t border-slate-700/30">
                    <Activity className="w-3 h-3" />
                    <span>
                      {selectedApi.metrics.successful_requests} successful / {selectedApi.metrics.total_requests} total
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="border-slate-700/50 text-slate-300 hover:bg-slate-800/70 hover:border-slate-600 transition-all rounded-xl px-6"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSelect} 
                disabled={!selectedApiId} 
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/30 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed rounded-xl px-6 font-semibold"
              >
                <Zap className="w-4 h-4 mr-2" />
                Select API
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}