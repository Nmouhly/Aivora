"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { apiClient, type APIResponse, type APIDetailResponse } from "@/lib/api-client"
import { ArrowLeft, Activity, TrendingUp, Clock, HardDrive, Zap, RefreshCw, Code2, Info } from "lucide-react"
// Date formatting utility
const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date)
}
import { APIConsumerPage } from "./api-consumer-page"
import { AIScene } from "@/components/ai-scene"

interface APIMonitoringPageProps {
  api: APIResponse
  onBack: () => void
  onConsume?: (api: APIResponse) => void
}

type PageView = "monitoring" | "consumer"

export function APIMonitoringPage({ api, onBack, onConsume }: APIMonitoringPageProps) {
  const [details, setDetails] = useState<APIDetailResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>("")
  const [view, setView] = useState<PageView>("monitoring")

  useEffect(() => {
    loadAPIDetails()
    const interval = setInterval(loadAPIDetails, 5000)
    return () => clearInterval(interval)
  }, [api.id])

  const loadAPIDetails = async () => {
    try {
      setLoading(true)
      const response = await apiClient.getAPIDetails(api.id)
      setDetails(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load API details")
    } finally {
      setLoading(false)
    }
  }

  if (view === "consumer" && details) {
    return <APIConsumerPage api={details} onBack={() => setView("monitoring")} />
  }

  if (!details) {
    return (
      <main className="min-h-screen bg-background relative">
        <div className="fixed inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
            <AIScene />
          </div>
        </div>
        <div className="relative z-10 py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <p className="text-slate-400 text-center">Loading API details...</p>
          </div>
        </div>
      </main>
    )
  }

  const successRate =
    details.metrics.total_requests > 0
      ? Math.round((details.metrics.successful_requests / details.metrics.total_requests) * 100)
      : 0

  return (
    <main className="min-h-screen bg-background relative">
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
          <AIScene />
        </div>
      </div>

      <div className="relative z-10 py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Button
            variant="ghost"
            onClick={onBack}
            className="mb-8 gap-2 border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>

          <div className="flex items-start justify-between mb-8">
            <div className="space-y-3">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-500/30">
                  <Zap className="w-8 h-8 text-blue-400" />
                </div>
                {details.api_name}
              </h1>
              <p className="text-slate-400 text-lg">{details.description || "No description provided"}</p>
            </div>

            <Button 
              onClick={() => setView("consumer")} 
              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/25 text-white transition-all rounded-xl px-6 font-semibold"
            >
              <Zap className="w-4 h-4 mr-2" />
              Test API
            </Button>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-300 backdrop-blur-sm">
              {error}
            </div>
          )}

          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="bg-slate-900/50 border border-slate-700/50 backdrop-blur-xl p-1 rounded-xl">
              <TabsTrigger
                value="overview"
                className="text-slate-400 data-[state=active]:text-white data-[state=active]:bg-slate-800/70 rounded-lg transition-all"
              >
                <Activity className="w-4 h-4 mr-2" />
                Overview
              </TabsTrigger>
              <TabsTrigger
                value="metrics"
                className="text-slate-400 data-[state=active]:text-white data-[state=active]:bg-slate-800/70 rounded-lg transition-all"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                Metrics
              </TabsTrigger>
              <TabsTrigger
                value="info"
                className="text-slate-400 data-[state=active]:text-white data-[state=active]:bg-slate-800/70 rounded-lg transition-all"
              >
                <Info className="w-4 h-4 mr-2" />
                API Info
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-blue-500/5 group hover:shadow-blue-500/10 transition-all">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-400 font-medium">Total Requests</p>
                      <p className="text-3xl font-bold text-white mt-2">{details.metrics.total_requests}</p>
                    </div>
                    <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl group-hover:bg-blue-500/20 transition-all">
                      <TrendingUp className="w-6 h-6 text-blue-400" />
                    </div>
                  </div>
                </Card>

                <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-green-500/5 group hover:shadow-green-500/10 transition-all">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-400 font-medium">Success Rate</p>
                      <p className="text-3xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent mt-2">
                        {successRate}%
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {details.metrics.successful_requests} / {details.metrics.total_requests}
                      </p>
                    </div>
                    <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-xl group-hover:bg-green-500/20 transition-all">
                      <Activity className="w-6 h-6 text-green-400" />
                    </div>
                  </div>
                </Card>

                <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-orange-500/5 group hover:shadow-orange-500/10 transition-all">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-400 font-medium">Avg Response Time</p>
                      <p className="text-3xl font-bold text-white mt-2">
                        {details.metrics.average_response_time.toFixed(0)}ms
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Per request</p>
                    </div>
                    <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-xl group-hover:bg-orange-500/20 transition-all">
                      <Clock className="w-6 h-6 text-orange-400" />
                    </div>
                  </div>
                </Card>

                <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-purple-500/5 group hover:shadow-purple-500/10 transition-all">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-400 font-medium">CPU Time</p>
                      <p className="text-3xl font-bold text-white mt-2">
                        {details.metrics.total_cpu_time.toFixed(2)}s
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Inference thread CPU</p>
                    </div>
                    <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl group-hover:bg-purple-500/20 transition-all">
                      <HardDrive className="w-6 h-6 text-purple-400" />
                    </div>
                  </div>
                </Card>
              </div>

              <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-blue-500/5">
                <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                  <div className="p-1.5 bg-blue-500/20 rounded-lg">
                    <Zap className="w-5 h-5 text-blue-400" />
                  </div>
                  Health Status
                </h3>
                <div className="flex items-center gap-3">
                  <div
                    className={`h-4 w-4 rounded-full ${
                      successRate > 90 ? "bg-green-500 shadow-lg shadow-green-500/50" : 
                      successRate > 70 ? "bg-yellow-500 shadow-lg shadow-yellow-500/50" : 
                      "bg-red-500 shadow-lg shadow-red-500/50"
                    } animate-pulse`}
                  />
                  <span className="font-medium text-white">
                    {successRate > 90
                      ? "Excellent - API is performing well"
                      : successRate > 70
                      ? "Good - API is working but has some issues"
                      : "Poor - API needs attention"}
                  </span>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="metrics">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-green-500/5">
                  <h3 className="font-semibold text-white mb-4">Successful Requests</h3>
                  <p className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                    {details.metrics.successful_requests}
                  </p>
                </Card>
                <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-red-500/5">
                  <h3 className="font-semibold text-white mb-4">Failed Requests</h3>
                  <p className="text-4xl font-bold bg-gradient-to-r from-red-400 to-rose-400 bg-clip-text text-transparent">
                    {details.metrics.failed_requests}
                  </p>
                </Card>
                <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-blue-500/5">
                  <h3 className="font-semibold text-white mb-4">Total CPU Time</h3>
                  <p className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    {details.metrics.total_cpu_time.toFixed(2)}s
                  </p>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="info">
              <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-blue-500/5">
                <h3 className="font-bold text-white mb-2 flex items-center gap-2">
                  <Code2 className="w-5 h-5 text-cyan-400" />
                  API Information
                </h3>
                <p className="text-sm text-slate-400 mb-6">Technical details about this generated API</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <p className="text-sm text-slate-500">API ID</p>
                    <p className="font-mono font-semibold text-cyan-400 bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700/50">
                      {details.id}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-slate-500">Model ID</p>
                    <p className="font-mono font-semibold text-cyan-400 bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700/50">
                      {details.model_id}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-slate-500">Version</p>
                    <p className="font-mono font-semibold text-white bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700/50">
                      {details.version}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-slate-500">Created</p>
                    <p className="font-semibold text-white bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700/50">
                      {formatDate(new Date(details.created_at))}
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-slate-700/50">
                  <p className="text-sm text-slate-400 mb-3 font-medium">Request URL (POST)</p>
                  <p className="font-mono p-4 bg-slate-800/50 border border-slate-700/50 rounded-lg text-sm text-cyan-400 overflow-auto">
                    {`${process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/consume"}/predict/`}
                  </p>
                </div>

                <div className="mt-6">
                  <p className="text-sm text-slate-400 mb-3 font-medium">Example Body</p>
                  <pre className="p-4 bg-slate-800/50 border border-slate-700/50 rounded-lg text-sm font-mono text-slate-300 overflow-auto">
                    {JSON.stringify(
                      {
                        api_id: details.id,
                        data: [
                          (details.input_columns ?? []).reduce(
                            (acc, col) => {
                              acc[col] = 0
                              return acc
                            },
                            {} as Record<string, number>,
                          ),
                        ],
                      },
                      null,
                      2,
                    )}
                  </pre>
                </div>
              </Card>
            </TabsContent>
          </Tabs>

          <div className="mt-8 flex gap-4 justify-between">
            <Button
              onClick={() => loadAPIDetails()}
              variant="outline"
              disabled={loading}
              className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 transition-all rounded-xl px-6"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh Data
            </Button>
            <Button 
              onClick={() => setView("consumer")} 
              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/25 text-white transition-all rounded-xl px-6 font-semibold"
            >
              <Zap className="w-4 h-4 mr-2" />
              Test API for Predictions
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}