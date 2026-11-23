
"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { apiClient, type CreateModelResponse, type TrainingResponse, type APIDetailResponse } from "@/lib/api-client"
import { Loader2, AlertCircle, Trophy, Zap, CheckCircle, Award, TrendingUp, Info, ArrowLeft, Send, Sparkles, Download, MessageSquare } from "lucide-react"
import { Card } from "@/components/ui/card"

interface TrainingStepProps {
  model: CreateModelResponse
  task: "classification" | "regression"
  inputColumns: string[]
  outputColumns: string[]
  onNext: (state: any) => void
  onPrevious: () => void
}

export function TrainingStep({ model, task, inputColumns, outputColumns, onNext, onPrevious }: TrainingStepProps) {
  const [results, setResults] = useState<TrainingResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showAPICreation, setShowAPICreation] = useState(false)
  const [apiName, setApiName] = useState(`API-${model.id}`)
  const [apiDescription, setApiDescription] = useState("")
  const [creatingAPI, setCreatingAPI] = useState(false)
  const [apiCreated, setApiCreated] = useState(false)
  const [createdAPIId, setCreatedAPIId] = useState<number | null>(null)
  const [showTestAPI, setShowTestAPI] = useState(false)
  const [apiDetails, setApiDetails] = useState<APIDetailResponse | null>(null)
  const [testValues, setTestValues] = useState<Record<string, string>>({})
  const [prediction, setPrediction] = useState<any>(null)
  const [loadingPrediction, setLoadingPrediction] = useState(false)
  const [predictionError, setPredictionError] = useState<string>("")
  const [predictionSuccess, setPredictionSuccess] = useState(false)
  const [responseTime, setResponseTime] = useState<number>(0)
  const [aiExplanation, setAiExplanation] = useState<string>("")
  const [loadingExplanation, setLoadingExplanation] = useState(false)
  const [showExplanation, setShowExplanation] = useState(false)
  const [generatingPDF, setGeneratingPDF] = useState(false)

  useEffect(() => {
    const train = async () => {
      try {
        console.log('Training with params:', {
          model_id: model.id,
          task,
          input_columns: inputColumns,
          output_columns: outputColumns,
        })
        
        const result = await apiClient.trainModel({
          model_id: model.id,
          task,
          input_columns: inputColumns,
          output_columns: outputColumns,
        })
        console.log('Training result:', result)
        setResults(result)
      } catch (err) {
        console.error('Training error:', err)
        setError(err instanceof Error ? err.message : "Model training failed")
      } finally {
        setLoading(false)
      }
    }

    train()
  }, [model.id, task, inputColumns, outputColumns])


  const generatePDFReport = async () => {
    if (!results) return

    setGeneratingPDF(true)

    try {
      const sortedResults = [...results.all_results].sort((a, b) => {
        if (task === "classification") {
          return (b.metrics.accuracy || 0) - (a.metrics.accuracy || 0)
        } else {
          return (a.metrics.MSE || Infinity) - (b.metrics.MSE || Infinity)
        }
      })

      const { jsPDF } = await import('jspdf')
      const doc = new jsPDF()

      const primaryColor = [59, 130, 246]
      
      let yPos = 20

      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
      doc.rect(0, 0, 210, 40, 'F')
      
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(24)
      doc.setFont('helvetica', 'bold')
      doc.text('Rapport d\'Entrainement du Modele', 105, 20, { align: 'center' })
      
      doc.setFontSize(12)
      doc.setFont('helvetica', 'normal')
      doc.text(`Modele ID: ${model.id} | Tache: ${task === 'classification' ? 'Classification' : 'Regression'}`, 105, 28, { align: 'center' })
      doc.text(`Date: ${new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}`, 105, 35, { align: 'center' })

      yPos = 50

      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
      doc.roundedRect(15, yPos, 180, 10, 2, 2, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text('Meilleur Algorithme', 20, yPos + 7)
      
      yPos += 15
      doc.setFillColor(240, 249, 255)
      doc.roundedRect(15, yPos, 180, 35, 3, 3, 'F')
      
      doc.setTextColor(0, 0, 0)
      doc.setFontSize(16)
      doc.setFont('helvetica', 'bold')
      doc.text(sortedResults[0].algorithm, 20, yPos + 10)
      
      doc.setFontSize(10)
      doc.setFont('helvetica', 'normal')
      let xMetric = 20
      yPos += 20
      
      const bestMetrics = Object.entries(sortedResults[0].metrics)
        .filter(([, value]) => typeof value === "number")
        .slice(0, 6)
      
      bestMetrics.forEach(([key, value], index) => {
        if (index % 3 === 0 && index !== 0) {
          yPos += 8
          xMetric = 20
        }
        const displayValue = typeof value === "number"
          ? value < 1
            ? (value * 100).toFixed(1) + "%"
            : value.toFixed(2)
          : value
        
        doc.setTextColor(100, 100, 100)
        doc.setFontSize(8)
        doc.text(key.replace(/_/g, " ").toUpperCase(), xMetric, yPos)
        doc.setTextColor(0, 0, 0)
        doc.setFontSize(11)
        doc.setFont('helvetica', 'bold')
        doc.text(String(displayValue), xMetric, yPos + 5)
        doc.setFont('helvetica', 'normal')
        xMetric += 60
      })

      yPos += 15

      // if (aiExplanation) {
      //   yPos += 5
      //   doc.setFillColor(139, 92, 246)
      //   doc.roundedRect(15, yPos, 180, 10, 2, 2, 'F')
      //   doc.setTextColor(255, 255, 255)
      //   doc.setFontSize(14)
      //   doc.setFont('helvetica', 'bold')
      //   doc.text('Analyse IA', 20, yPos + 7)
        
      //   yPos += 15
      //   doc.setFillColor(245, 243, 255)
      //   doc.roundedRect(15, yPos, 180, 0, 3, 3, 'F')
        
      //   doc.setTextColor(0, 0, 0)
      //   doc.setFontSize(10)
      //   doc.setFont('helvetica', 'normal')
        
      //   const explanationLines = doc.splitTextToSize(aiExplanation, 170)
      //   const maxLines = 20
      //   const linesToShow = explanationLines.slice(0, maxLines)
        
      //   doc.text(linesToShow, 20, yPos + 7)
      //   yPos += (linesToShow.length * 5) + 10
      // }

      doc.addPage()
      yPos = 20
      
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2])
      doc.roundedRect(15, yPos, 180, 10, 2, 2, 'F')
      doc.setTextColor(255, 255, 255)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text('Tous les Resultats', 20, yPos + 7)
      
      yPos += 15

      sortedResults.forEach((result, index) => {
        if (yPos > 270) {
          doc.addPage()
          yPos = 20
        }

        doc.setFillColor(249, 250, 251)
        doc.roundedRect(15, yPos, 180, 30, 2, 2, 'F')
        doc.setDrawColor(229, 231, 235)
        doc.roundedRect(15, yPos, 180, 30, 2, 2, 'S')
        
        doc.setTextColor(0, 0, 0)
        doc.setFontSize(12)
        doc.setFont('helvetica', 'bold')
        doc.text(`#${index + 1} - ${result.algorithm}`, 20, yPos + 8)
        
        doc.setFontSize(9)
        doc.setFont('helvetica', 'normal')
        let xPos = 20
        const metricsToShow = Object.entries(result.metrics)
          .filter(([, value]) => typeof value === "number")
          .slice(0, 6)
        
        metricsToShow.forEach(([key, value], i) => {
          if (i === 3) {
            xPos = 20
            yPos += 8
          }
          const displayValue = typeof value === "number"
            ? value < 1
              ? (value * 100).toFixed(1) + "%"
              : value.toFixed(2)
            : value
          
          doc.setTextColor(107, 114, 128)
          doc.setFontSize(7)
          doc.text(key.replace(/_/g, " ").toUpperCase(), xPos, yPos + 15)
          doc.setTextColor(0, 0, 0)
          doc.setFontSize(10)
          doc.setFont('helvetica', 'bold')
          doc.text(String(displayValue), xPos, yPos + 20)
          doc.setFont('helvetica', 'normal')
          xPos += 60
        })

        yPos += 35
      })

      const pageCount = doc.getNumberOfPages()
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i)
        doc.setFontSize(8)
        doc.setTextColor(150, 150, 150)
        doc.text(`Rapport genere automatiquement par ML Platform - Page ${i}/${pageCount}`, 105, 290, { align: 'center' })
        doc.text(`(c) ${new Date().getFullYear()} - Tous droits reserves`, 105, 295, { align: 'center' })
      }

      doc.save(`rapport-model-${model.name}-${Date.now()}.pdf`)

    } catch (error) {
      console.error("Error generating PDF:", error)
      alert("Erreur lors de la generation du PDF. Assurez-vous que jsPDF est installe.")
    } finally {
      setGeneratingPDF(false)
    }
  }

  const handleCreateAPI = async () => {
    try {
      setCreatingAPI(true)
      const apiResponse = await apiClient.createAPI(Number.parseInt(model.id), apiName, apiDescription)
      setCreatedAPIId(apiResponse.id)
      setApiDetails(apiResponse)
      setApiCreated(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Echec de creation de l'API")
    } finally {
      setCreatingAPI(false)
    }
  }

  const handleTestAPI = async () => {
    if (createdAPIId && !apiDetails?.input_columns) {
      try {
        const fullDetails = await apiClient.getAPIDetails(createdAPIId)
        setApiDetails(fullDetails)
      } catch (err) {
        console.error("Failed to load API details:", err)
      }
    }
    setShowTestAPI(true)
  }

  const handleInputChange = (column: string, value: string) => {
    setTestValues((prev) => ({
      ...prev,
      [column]: value,
    }))
  }

  const handlePredict = async () => {
    if (!apiDetails || Object.values(testValues).some((v) => !v.trim())) {
      setPredictionError("Please fill all input fields")
      return
    }

    try {
      setLoadingPrediction(true)
      setPredictionError("")
      setPredictionSuccess(false)

      const inputData = Object.fromEntries(Object.entries(testValues).map(([key, value]) => [key, value.trim() || null]))

      const result = await apiClient.predictWithAPI(apiDetails.id, inputData)
      setPrediction(result.prediction)
      setResponseTime(result.response_time_ms)
      setPredictionSuccess(true)
    } catch (err) {
      setPredictionError(err instanceof Error ? err.message : "Failed to make prediction")
    } finally {
      setLoadingPrediction(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
          Training Model...
        </h2>
        <div className="bg-slate-800/50 border border-blue-500/20 rounded-xl p-16 text-center backdrop-blur-sm">
          <div className="relative inline-block mb-6">
            <Loader2 className="w-16 h-16 text-blue-400 animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <Zap className="w-8 h-8 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <p className="text-slate-400 text-lg">Training multiple algorithms on your data</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !results) {
    return (
      <div className="space-y-6">
        <h2 className="text-3xl font-bold text-white">Training Results</h2>
        
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-lg bg-red-500/20 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="h-6 w-6 text-red-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-red-400 mb-2 text-lg">Training Error</h3>
              <p className="text-sm text-slate-300 whitespace-pre-line">{error || "Model training failed"}</p>
            </div>
          </div>
        </div>

        {error.includes("could not convert string to float") && (
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-start gap-3 mb-4">
              <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <h3 className="font-semibold text-blue-400">Possible Solutions:</h3>
            </div>
            <ul className="text-sm text-slate-300 space-y-2 ml-8 list-disc">
              <li>Verify that all selected columns contain only numeric values</li>
              <li>If you have text categories (A, B, C...), convert them to numbers (0, 1, 2...) in Excel before uploading the CSV</li>
              <li>Ensure there are no empty cells or missing values</li>
              <li>Check that the first line of your CSV contains headers, not data</li>
            </ul>
          </div>
        )}
        
        <div className="flex gap-4">
          <Button
            variant="outline"
            onClick={onPrevious}
            className="flex-1 border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 
                       h-12 rounded-lg transition-all"
          >
            Back
          </Button>
        </div>
      </div>
    )
  }

  if (showTestAPI && apiDetails) {
    const inputFeatures = apiDetails.input_columns && apiDetails.input_columns.length > 0
      ? apiDetails.input_columns
      : inputColumns.length > 0
        ? inputColumns
        : ["feature_1", "feature_2", "feature_3"]

    return (
      <div className="space-y-8">
        <Button
          variant="ghost"
          onClick={() => setShowTestAPI(false)}
          className="gap-2 text-slate-400 hover:text-blue-400 hover:bg-slate-800/50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Results
        </Button>

        <div className="mb-8 space-y-3">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-xl border border-blue-500/30">
              <Zap className="w-8 h-8 text-blue-400" />
            </div>
            Test API: {apiDetails.api_name}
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
                Model {apiDetails.model_id}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-slate-500">Version</p>
              <p className="font-mono font-semibold text-white bg-slate-800/50 px-3 py-2 rounded-lg border border-slate-700/50">
                {apiDetails.version}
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
                {inputFeatures.map((feature: string) => (
                  <div key={feature} className="space-y-2">
                    <Label htmlFor={feature} className="capitalize text-white font-medium flex items-center gap-2">
                      <Sparkles className="w-3 h-3 text-cyan-400" />
                      {feature.replace(/_|\./g, " ")}
                    </Label>
                    <Input
                      id={feature}
                      type="text"
                      placeholder="Enter value"
                      value={testValues[feature] || ""}
                      onChange={(e) => handleInputChange(feature, e.target.value)}
                      disabled={loadingPrediction}

                      className="bg-slate-800/50 border-slate-700/50 text-white placeholder-slate-500 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all h-11"
                    />
                  </div>
                ))}
              </div>
            </div>

            {predictionError && (
              <div className="flex gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-xl backdrop-blur-sm">
                <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-300">{predictionError}</p>
              </div>
            )}

            {predictionSuccess && prediction !== null && (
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
                onClick={handlePredict}
                disabled={Object.values(testValues).some((v) => !v.trim()) || loadingPrediction}
                className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/25 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed rounded-lg px-6 font-semibold flex-1 h-12"
              >
                {loadingPrediction ? (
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
              {predictionSuccess && (
                <Button
                  onClick={() => {
                    setTestValues({})
                    setPrediction(null)
                    setPredictionSuccess(false)
                  }}
                  variant="outline"
                  className="border-slate-700/50 text-slate-300 hover:bg-slate-800/50 hover:border-slate-600 transition-all rounded-lg h-12"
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
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
          Training Results
        </h2>
        <p className="text-slate-400 text-lg">Review model performance metrics</p>
      </div>

      {/* All Results */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-semibold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-400" />
            All Algorithms
          </h3>
          <div className="flex gap-3">
            <Button
              // onClick={generateAIExplanation}
              disabled={loadingExplanation}
              className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 
                         text-white rounded-lg shadow-lg shadow-purple-500/25 font-semibold flex items-center gap-2"
            >
              {loadingExplanation ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyse en cours...
                </>
              ) : (
                <>
                  <MessageSquare className="w-4 h-4" />
                  Pourquoi le meilleur ?
                </>
              )}
            </Button>
            <Button
              onClick={generatePDFReport}
              disabled={generatingPDF}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 
                         text-white rounded-lg shadow-lg shadow-green-500/25 font-semibold flex items-center gap-2"
            >
              {generatingPDF ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Génération...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Télécharger Rapport
                </>
              )}
            </Button>
          </div>
        </div>

        {/* AI Explanation Section */}
        {showExplanation && (
          <div className="mb-6 animate-in fade-in duration-500">
            <Card className="p-6 bg-gradient-to-br from-purple-500/10 via-pink-500/5 to-purple-500/10 border-purple-500/30 backdrop-blur-xl shadow-xl shadow-purple-500/10">
              <div className="flex items-start gap-4 mb-4">
                <div className="p-3 bg-purple-500/20 rounded-xl border border-purple-500/30">
                  <MessageSquare className="w-6 h-6 text-purple-400" />
                </div>
                <div className="flex-1">
                  <h4 className="text-xl font-bold text-purple-400 mb-2">🤖 Analyse IA : Pourquoi cet algorithme ?</h4>
                  {loadingExplanation ? (
                    <div className="flex items-center gap-3 text-slate-300">
                      <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
                      <span>L'IA analyse les résultats...</span>
                    </div>
                  ) : aiExplanation ? (
                    <div className="prose prose-invert max-w-none">
                      <div className="text-slate-200 leading-relaxed whitespace-pre-line">
                        {/* {aiExplanation} */}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>
          </div>
        )}

        <div className="space-y-4 max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-blue-500/50 scrollbar-track-slate-700/30 pr-2">
          {results.all_results
            .sort((a, b) => {
              if (task === "classification") {
                return (b.metrics.accuracy || 0) - (a.metrics.accuracy || 0)
              } else {
                return (a.metrics.MSE || Infinity) - (b.metrics.MSE || Infinity)
              }
            })
            .map((result, index) => (
            <div
              key={result.algorithm}
              className={`group relative overflow-hidden rounded-xl transition-all ${
                index === 0 
                  ? "bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-2 border-blue-500/40 shadow-lg shadow-blue-500/10" 
                  : "bg-slate-800/50 border border-slate-700/50 hover:border-slate-600"
              }`}
            >
              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {index === 0 && (
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center">
                        <Trophy className="w-5 h-5 text-white" />
                      </div>
                    )}
                    {index === 1 && (
                      <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                        <Award className="w-5 h-5 text-slate-400" />
                      </div>
                    )}
                    {index > 1 && (
                      <div className="w-10 h-10 rounded-lg bg-slate-700/30 flex items-center justify-center">
                        <span className="text-slate-500 font-bold">#{index + 1}</span>
                      </div>
                    )}
                    <div>
                      <h4 className="font-semibold text-white text-lg">{result.algorithm}</h4>
                      {index === 0 && (
                        <span className="text-xs text-blue-400">Best Performance</span>
                      )}
                    </div>
                  </div>
                  {index === 0 && (
                    <span className="bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs px-3 py-1 rounded-full font-semibold shadow-lg">
                      WINNER
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.entries(result.metrics)
                    .filter(([, value]) => typeof value === "number")
                    .map(([key, value]) => (
                      <div key={key} className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3 backdrop-blur-sm">
                        <div className="text-slate-500 text-xs mb-1 uppercase tracking-wider">
                          {key.replace(/_/g, " ")}
                        </div>
                        <div className="font-bold text-white text-lg">
                          {typeof value === "number"
                            ? value < 1
                              ? (value * 100).toFixed(1) + "%"
                              : value.toFixed(2)
                            : value}
                        </div>
                      </div>
                    ))}
                </div>

                {result.metrics.confusion_matrix && (
                  <div className="mt-4 pt-4 border-t border-slate-700/50">
                    <div className="text-xs text-slate-500 mb-2 uppercase tracking-wider">Confusion Matrix</div>
                    <div className="bg-slate-900/50 border border-slate-700/30 rounded-lg p-3 overflow-x-auto">
                      <table className="w-full text-xs">
                        <tbody>
                          {result.metrics.confusion_matrix.map((row, i) => (
                            <tr key={i}>
                              {row.map((val, j) => (
                                <td key={j} className="px-3 py-2 text-center text-white border border-slate-700/50 font-mono">
                                  {val}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* API Creation Section */}
      {!apiCreated ? (
        <>
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center flex-shrink-0">
                <Zap className="w-5 h-5 text-blue-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-blue-400 mb-2">📦 Generate Flask API</h3>
                <p className="text-sm text-slate-300">
                  After training, you can generate a ready-to-use Flask API for this model. This API will handle predictions
                  and automatically track usage metrics.
                </p>
              </div>
            </div>
            <Button
              onClick={() => setShowAPICreation(!showAPICreation)}
              className="mt-3 bg-blue-600 hover:bg-blue-700 text-white"
            >
              {showAPICreation ? "Hide API Creation" : "Generate Flask API"}
            </Button>
          </div>

          {showAPICreation && (
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 backdrop-blur-sm space-y-5 animate-in fade-in duration-300">
              <h4 className="font-semibold text-white text-lg flex items-center gap-2">
                <Zap className="w-5 h-5 text-cyan-400" />
                API Configuration
              </h4>

              <div className="space-y-3">
                <Label htmlFor="api-name" className="text-slate-200">API Name</Label>
                <Input
                  id="api-name"
                  value={apiName}
                  onChange={(e) => setApiName(e.target.value)}
                  placeholder="e.g., Iris Classification API"
                  className="bg-slate-900/50 border-slate-700/50 text-white placeholder-slate-500 
                             focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 h-12 rounded-lg"
                />
              </div>

              <div className="space-y-3">
                <Label htmlFor="api-description" className="text-slate-200">Description (Optional)</Label>
                <Textarea
                  id="api-description"
                  value={apiDescription}
                  onChange={(e) => setApiDescription(e.target.value)}
                  placeholder="Describe what this API does..."
                  rows={3}
                  className="bg-slate-900/50 border-slate-700/50 text-white placeholder-slate-500 
                             focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 rounded-lg resize-none"
                />
              </div>

              <Button 
                onClick={handleCreateAPI} 
                disabled={creatingAPI} 
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 
                           text-white h-12 rounded-lg shadow-lg shadow-blue-500/25 font-semibold"
              >
                {creatingAPI ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Creating API...
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-5 w-5" />
                    Create API
                  </>
                )}
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-6 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="flex items-start gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center flex-shrink-0">
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-green-400 mb-2">✓ API Successfully Created!</h3>
              <p className="text-sm text-slate-300">
                Your Flask API has been generated and is ready to use. You can now make predictions through it and monitor
                its performance.
              </p>
            </div>
          </div>
          <Button
            onClick={handleTestAPI}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 
                       text-white h-12 rounded-lg shadow-lg shadow-green-500/25 font-semibold flex items-center justify-center gap-2"
          >
            <Zap className="w-5 h-5" />
            Test API
          </Button>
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
          className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 
                     text-white h-12 rounded-lg shadow-lg shadow-blue-500/25 font-semibold"
          onClick={() => (window.location.href = "/")}
        >
          Finish
        </Button>
      </div>
    </div>
  )
}