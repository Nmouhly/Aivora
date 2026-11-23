"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { apiClient, type APIDetailResponse } from "@/lib/api-client"
import { ArrowLeft, Loader2, CheckCircle, AlertCircle, Zap, Send, Sparkles, Info } from "lucide-react"
import { AIScene } from "@/components/ai-scene"

interface APIConsumerPageProps {
  api: APIDetailResponse
  onBack: () => void
}

export function APIConsumerPage({ api, onBack }: APIConsumerPageProps) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [prediction, setPrediction] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>("")
  const [success, setSuccess] = useState(false)
  const [responseTime, setResponseTime] = useState<number>(0)

  const handleInputChange = (column: string, value: string) => {
    setValues((prev) => ({
      ...prev,
      [column]: value,
    }))
  }

  const handlePredict = async () => {
    if (Object.values(values).some((v) => !v.trim())) {
      setError("Please fill all input fields")
      return
    }

    try {
      setLoading(true)
      setError("")
      setSuccess(false)

      const inputData = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim() || null]))

      const result = await apiClient.predictWithAPI(api.id, inputData)
      setPrediction(result.prediction)
      setResponseTime(result.response_time_ms)
      setSuccess(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to make prediction")
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background relative">
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
          <AIScene />
        </div>
      </div>

      <div className="relative z-10 py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Button
            variant="ghost"
            onClick={onBack}
            className="mb-8 gap-2 border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Monitoring
          </Button>

          <div className="mb-8 space-y-3">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-500/30">
                <Zap className="w-8 h-8 text-blue-400" />
              </div>
              Test API: {api.api_name}
            </h1>
            <p className="text-slate-400 text-lg">Use this form to make predictions with your generated API</p>
          </div>

          <Card className="p-6 mb-8 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-blue-500/5">
            <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
              <Info className="w-5 h-5 text-cyan-400" />
              API Configuration
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <p className="text-slate-500">Model ID</p>
                <p className="font-mono font-semibold text-cyan-400 bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700/50">
                  Model {api.model_id}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-slate-500">Version</p>
                <p className="font-mono font-semibold text-white bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700/50">
                  {api.version}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-8 mb-8 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-blue-500/5">
            <div className="mb-8">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
                Make Prediction
              </h2>
              <p className="text-slate-400">Enter input values to get a prediction from the API</p>
            </div>

            <div className="space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(api.input_columns && api.input_columns.length > 0
                    ? api.input_columns
                    : ["feature_1", "feature_2", "feature_3"]
                  ).map((feature: string) => (
                    <div key={feature} className="space-y-2">
                      <Label htmlFor={feature} className="capitalize text-white font-medium flex items-center gap-2">
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                        {feature.replace(/_|\./g, " ")}
                      </Label>
                      <Input
                        id={feature}
                        type="text"
                        placeholder="Enter value"
                        value={values[feature] || ""}
                        onChange={(e) => handleInputChange(feature, e.target.value)}
                        disabled={loading}

                        className="bg-slate-800/50 border-slate-700/50 text-white placeholder-slate-500 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div className="flex gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-xl backdrop-blur-sm animate-fade-in">
                  <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-300">{error}</p>
                </div>
              )}

              {success && prediction !== null && (
                <div className="relative overflow-hidden rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-500/10 via-cyan-500/5 to-blue-500/10 backdrop-blur-sm">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-cyan-500/5"></div>
                  <div className="relative p-6 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/20 rounded-xl border border-blue-500/30">
                        <CheckCircle className="h-5 w-5 text-blue-400" />
                      </div>
                      <p className="font-semibold text-blue-400">Prediction successful!</p>
                    </div>
                    
                    <div className="bg-slate-900/50 rounded-xl p-6 border border-blue-500/20 backdrop-blur-sm">
                      <p className="text-xs text-slate-400 mb-3 font-medium">Result</p>
                      <p className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                        {prediction}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-blue-400/80 pt-2 border-t border-blue-500/20">
                      <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse shadow-lg shadow-blue-400/50"></div>
                      <span className="font-medium">Response time: {responseTime.toFixed(2)}ms</span>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={onBack}
                  disabled={loading}
                  className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 transition-all rounded-xl"
                >
                  Back
                </Button>
                <Button
                  onClick={handlePredict}
                  disabled={Object.values(values).some((v) => !v.trim()) || loading}
                  className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/25 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed rounded-xl px-6 font-semibold flex-1"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Predicting...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Get Prediction
                    </>
                  )}
                </Button>
                {success && (
                  <Button
                    onClick={() => {
                      setValues({})
                      setPrediction(null)
                      setSuccess(false)
                    }}
                    variant="outline"
                    className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 transition-all rounded-xl"
                  >
                    New Prediction
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-slate-900/70 border-slate-700/50 backdrop-blur-xl shadow-xl shadow-blue-500/5">
            <h3 className="font-semibold text-white mb-6 flex items-center gap-2">
              <div className="p-1.5 bg-blue-500/20 rounded-lg">
                <Zap className="w-5 h-5 text-blue-400" />
              </div>
              How to use this API
            </h3>
            <ol className="space-y-4 text-sm">
              {[
                "Enter numeric values for each input feature in the form above",
                "Click \"Get Prediction\" to send the request to your API",
                "The API will process your input and return a prediction",
                "Each request is logged and contributes to your API metrics"
              ].map((text, index) => (
                <li key={index} className="flex gap-4">
                  <span className="flex-shrink-0 w-7 h-7 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/30 text-blue-400 rounded-lg flex items-center justify-center text-sm font-bold">
                    {index + 1}
                  </span>
                  <span className="text-slate-300 pt-1">{text}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </main>
  )
}