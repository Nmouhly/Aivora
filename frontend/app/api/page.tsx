"use client"

import { Suspense } from "react"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { APIMonitoringPage } from "@/components/api-monitoring-page"
import { SelectAPIDialog } from "@/components/select-api-dialog"
import { apiClient, type APIResponse } from "@/lib/api-client"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Zap, Loader2 } from "lucide-react"
import { AIScene } from "@/components/ai-scene"

function APIPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const apiIdFromUrl = searchParams.get('id')
  
  const [selectedAPI, setSelectedAPI] = useState<APIResponse | null>(null)
  const [showAPIDialog, setShowAPIDialog] = useState(!apiIdFromUrl)
  const [loading, setLoading] = useState(!!apiIdFromUrl)
  const [error, setError] = useState<string>("")

  useEffect(() => {
    if (apiIdFromUrl) {
      loadAPIFromUrl(Number(apiIdFromUrl))
    }
  }, [apiIdFromUrl])

  const loadAPIFromUrl = async (apiId: number) => {
    try {
      setLoading(true)
      setError("")
      const response = await apiClient.listAPIs()
      const api = response.apis.find(a => a.id === apiId)
      
      if (api) {
        setSelectedAPI(api)
        setShowAPIDialog(false)
      } else {
        setError("API not found")
        setShowAPIDialog(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load API")
      setShowAPIDialog(true)
    } finally {
      setLoading(false)
    }
  }

  const handleAPISelected = (api: APIResponse) => {
    setSelectedAPI(api)
    setShowAPIDialog(false)
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-background relative flex items-center justify-center">
        <div className="fixed inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
            <AIScene />
          </div>
        </div>
        
        <div className="relative z-10 text-center space-y-4">
          <div className="relative inline-block">
            <Loader2 className="w-16 h-16 text-blue-400 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Zap className="w-8 h-8 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <p className="text-slate-400 text-lg">Loading API details...</p>
        </div>
      </main>
    )
  }

  if (selectedAPI) {
    return (
      <APIMonitoringPage
        api={selectedAPI}
        onBack={() => {
          setSelectedAPI(null)
          setShowAPIDialog(true)
        }}
      />
    )
  }

  return (
    <main className="min-h-screen bg-background relative">
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
          <AIScene />
        </div>
      </div>

      <div className="relative z-10 pt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Button 
            variant="ghost" 
            className="mb-8 gap-2 border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 transition-all" 
            onClick={() => router.push("/")}
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Button>

          <Card className="p-12 text-center bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-2xl shadow-blue-500/5">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
              Test API
            </h1>
            <p className="text-slate-400 text-lg mb-8">
              {error ? error : "Select an API below to test it"}
            </p>
            
            <Button 
              onClick={() => setShowAPIDialog(true)}
              className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/25 text-white transition-all gap-2"
            >
              <Zap className="w-4 h-4" />
              Select API
            </Button>
          </Card>
        </div>
      </div>

      <SelectAPIDialog open={showAPIDialog} onOpenChange={setShowAPIDialog} onAPISelected={handleAPISelected} />
    </main>
  )
}
export default function APIPage() {
  return (
    <Suspense fallback={<p className="p-8" role="status">Loading API details...</p>}>
      <APIPageContent />
    </Suspense>
  )
}
