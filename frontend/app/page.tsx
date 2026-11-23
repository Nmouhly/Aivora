"use client"

import { useState, useEffect } from "react"
import { BarChart3, Zap, TrendingUp, Clock, ArrowRight, Brain, Sparkles, Award, CheckCircle, Activity } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { StatCard } from "@/components/stat-card"
import { SelectAPIDialog } from "@/components/select-api-dialog"
import { AIScene } from "@/components/ai-scene"
import { apiClient, type CreateModelResponse, type APIResponse, type DashboardStats } from "@/lib/api-client"
import { PieChart, Pie, Cell, Tooltip as ReTooltip, Legend, ResponsiveContainer } from "recharts"
import { useRouter } from "next/navigation"

const AI_BRAIN_LOGO_URL = "/images/brain.png"

export default function Home() {
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loadingStats, setLoadingStats] = useState(false)
  const [showAPIDialog, setShowAPIDialog] = useState(false)
  const [mostUsedApisData, setMostUsedApisData] = useState<any[]>([])
  const [currentModel, setCurrentModel] = useState<CreateModelResponse | null>(null)
  const [selectedAPI, setSelectedAPI] = useState<APIResponse | null>(null)

  useEffect(() => {
    loadDashboardStats()
    loadApisAndBuildCharts()
    const interval = setInterval(() => {
      loadDashboardStats()
      loadApisAndBuildCharts()
    }, 30000) // Refresh every 30s
    return () => clearInterval(interval)
  }, [])

  const loadDashboardStats = async () => {
    try {
      setLoadingStats(true)
      console.log("🔄 Chargement des statistiques du dashboard...")
      
      const data = await apiClient.getDashboardStats()
      
      // 🔍 LOGS DE DIAGNOSTIC
      console.log("📊 Statistiques reçues:", data)
      console.log("📈 Total predictions:", data?.total_predictions)
      console.log("✅ Success rate brut:", data?.success_rate)
      console.log("⚠️ Success rate type:", typeof data?.success_rate)
      
      // Vérifier si success_rate existe et est un nombre valide
      if (data?.success_rate !== undefined && data?.success_rate !== null) {
        console.log("✓ Success rate existe:", data.success_rate)
        console.log("✓ Success rate >= 90?", data.success_rate >= 90)
      } else {
        console.warn("⚠️ Success rate est undefined ou null")
      }
      
      // Log des APIs les plus utilisées
      if (data?.most_used_apis) {
        console.log("🔝 APIs les plus utilisées:", data.most_used_apis.length)
        data.most_used_apis.forEach((api, index) => {
          console.log(`  ${index + 1}. ${api.name}: ${api.successful_requests} requêtes`)
        })
      }
      
      // Calculer manuellement le taux de succès si nécessaire
      if (data && (data.success_rate === undefined || data.success_rate === 0)) {
        console.log("🔧 Tentative de calcul manuel du taux de succès...")
        
        // Si on a des APIs avec des métriques
        if (data.most_used_apis && data.most_used_apis.length > 0) {
          let totalRequests = 0
          let successfulRequests = 0
          
          data.most_used_apis.forEach(api => {
            successfulRequests += api.successful_requests || 0
            // On suppose que total_requests est dans les métriques de l'API
            console.log(`  API ${api.name}: ${api.successful_requests} succès`)
          })
          
          totalRequests = data.total_predictions || 0
          
          if (totalRequests > 0) {
            const calculatedRate = (successfulRequests / totalRequests) * 100
            console.log(`  📐 Calcul: ${successfulRequests}/${totalRequests} = ${calculatedRate.toFixed(2)}%`)
            
            // Mettre à jour les stats avec le taux calculé
            data.success_rate = calculatedRate
            console.log("✅ Taux de succès calculé:", calculatedRate)
          } else {
            console.warn("⚠️ Aucune prédiction totale trouvée pour calculer le taux")
          }
        }
      }
      
      setStats(data)
      console.log("✓ Statistiques chargées avec succès")
    } catch (error) {
      console.error("❌ Échec du chargement des statistiques:", error)
      console.error("❌ Détails de l'erreur:", {
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined
      })
    } finally {
      setLoadingStats(false)
    }
  }

  const loadApisAndBuildCharts = async () => {
    try {
      console.log("🔄 Chargement des APIs pour les graphiques...")
      
      const res = await apiClient.listAPIs(0, 100)
      const apis = res.apis || []
      
      console.log(`📋 ${apis.length} APIs trouvées`)
      
      const mostUsed = apis
        .map((a) => {
          const requests = a.metrics?.total_requests || 0
          console.log(`  API ${a.api_name || `api-${a.id}`}: ${requests} requêtes`)
          return { 
            name: a.api_name || `api-${a.id}`, 
            value: requests,
            id: a.id 
          }
        })
        .filter(a => {
          const hasRequests = a.value > 0
          if (!hasRequests) {
            console.log(`  ⊘ API ${a.name} ignorée (0 requêtes)`)
          }
          return hasRequests
        })
        .sort((a, b) => b.value - a.value)
        .slice(0, 8)
      
      console.log(`✓ ${mostUsed.length} APIs avec activité pour le graphique`)
      setMostUsedApisData(mostUsed)
    } catch (e) {
      console.error("❌ Échec du chargement des APIs pour les graphiques:", e)
    }
  }

  const handleAPIClick = (apiId: number) => {
    console.log(`🔗 Navigation vers l'API ${apiId}`)
    router.push(`/api?id=${apiId}`)
  }

  const handleAPISelected = (api: APIResponse) => {
    console.log(`✓ API sélectionnée:`, api.api_name)
    setSelectedAPI(api)
    router.push(`/api?id=${api.id}`)
  }

  // Log lors du rendu pour voir l'état actuel
  useEffect(() => {
    if (stats) {
      console.log("🎨 Rendu avec stats:", {
        success_rate: stats.success_rate,
        total_predictions: stats.total_predictions,
        will_show_success_rate: stats.success_rate !== undefined && stats.success_rate !== null && stats.success_rate >= 90
      })
      
      // 🎯 Log de débogage pour la condition
      console.log("🎯 Condition check:", {
        exists: stats?.success_rate !== undefined && stats?.success_rate !== null,
        value: stats?.success_rate,
        passes: stats?.success_rate !== undefined && stats?.success_rate !== null && stats.success_rate >= 90
      })
    }
  }, [stats])

  return (
    <main className="min-h-screen bg-background relative">
      {/* AI Scene Background for entire page */}
      <div className="fixed inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-slate-950/20">
          <AIScene />
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-20 pb-32 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div className="space-y-8 animate-fade-in">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 w-fit">
                  <Brain className="w-4 h-4 text-blue-400" />
                  <span className="text-sm font-medium text-blue-300">Powered by AI</span>
                </div>

                <h1 className="text-6xl lg:text-7xl font-bold tracking-tight text-balance leading-tight">
                  <span className="block text-white">Transform your</span>
                  <span className="block bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                    data into intelligence
                  </span>
                </h1>
              </div>

              <p className="text-lg text-slate-300 max-w-xl text-balance leading-relaxed">
                Aivora empowers you to build, train, and deploy machine learning models with an intuitive interface
                designed for modern AI development.
              </p>

              <div className="flex flex-col sm:flex-row items-center gap-4 pt-4">
                <Button
                  onClick={() => router.push("/runner")}
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-2 px-8 py-6 text-base rounded-lg"
                >
                  Get Started
                  <ArrowRight className="w-5 h-5" />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="px-8 py-6 text-base border-slate-700 hover:border-blue-500 hover:text-blue-400 hover:bg-slate-900/50 bg-slate-900/30 text-slate-300"
                >
                  View Documentation
                </Button>
              </div>
            </div>

            {/* Right - AI Brain Logo */}
            <div className="hidden lg:flex items-center justify-center relative h-96">
              <div className="absolute inset-0 bg-gradient-to-t from-blue-600/20 to-transparent rounded-3xl blur-2xl"></div>
              <div className="relative w-full h-full flex items-center justify-center">
                <img
                  src={AI_BRAIN_LOGO_URL || "/placeholder.svg"}
                  alt="AI Brain"
                  className="w-[332px] h-[332px] object-contain drop-shadow-2xl animate-[heartbeat_1.8s_ease-in-out_infinite]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section - Focus Client */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            label="Active APIs" 
            value={stats?.total_apis || 0} 
            icon={Zap} 
            color="blue" 
          />
          <StatCard 
            label="Total Predictions" 
            value={stats?.total_predictions || 0} 
            icon={TrendingUp} 
            color="purple" 
          />
          <StatCard
            label="Avg Response Time"
            value={`${(stats?.avg_response_time_ms || 0).toFixed(0)}ms`}
            icon={Clock}
            color="orange"
            animated={false}
          />
          
          {/* Show Success Rate only if >= 90% */}
          {stats?.success_rate !== undefined && stats?.success_rate !== null && stats.success_rate >= 90 ? (
            <StatCard
              label="Success Rate"
              value={`${Number(stats.success_rate).toFixed(1)}%`}
              icon={Award}
              color="green"
              animated={false}
            />
          ) : (
            <StatCard
              label="Trained Models"
              value={stats?.trained_models || 0}
              icon={CheckCircle}
              color="green"
            />
          )}
        </div>
      </section>

      {/* API Usage Distribution Chart */}
      {mostUsedApisData.length > 0 && (
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10">
          <Card className="p-8 bg-slate-900/50 border-slate-800">
            <div className="flex items-center gap-3 mb-6">
              <BarChart3 className="w-6 h-6 text-blue-400" />
              <h2 className="text-2xl font-bold text-white">API Usage Distribution</h2>
            </div>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={mostUsedApisData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={60}
                    outerRadius={120}
                    paddingAngle={3}
                    label={({ name, percent }) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                    onClick={(data) => handleAPIClick(data.id)}
                    cursor="pointer"
                  >
                    {mostUsedApisData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          ["#3b82f6", "#06b6d4", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6", "#f97316"][
                            index % 8
                          ]
                        }
                      />
                    ))}
                  </Pie>
                  <ReTooltip 
                    contentStyle={{ 
                      backgroundColor: "#1e293b", 
                      border: "1px solid #475569",
                      borderRadius: "8px",
                      padding: "12px"
                    }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl">
                            <p className="text-white font-semibold">{payload[0].name}</p>
                            <p className="text-slate-400 text-sm">{payload[0].value} requests</p>
                            <p className="text-cyan-400 text-xs mt-1">Click to test API</p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </section>
      )}

      {/* Most Active APIs List */}
      {stats?.most_used_apis && stats.most_used_apis.length > 0 && (
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10">
          <Card className="p-8 bg-slate-900/50 border-slate-800">
            <div className="flex items-center gap-3 mb-6">
              <Activity className="w-6 h-6 text-green-400" />
              <h2 className="text-2xl font-bold text-white">Top Performing APIs</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {stats.most_used_apis.map((api, index) => (
                <div
                  key={api.id}
                  className="flex items-center gap-4 p-4 bg-gradient-to-r from-blue-500/10 to-transparent rounded-lg hover:from-blue-500/20 transition-all cursor-pointer border border-slate-800 hover:border-blue-500/50"
                  onClick={() => handleAPIClick(api.id)}
                >
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">{index + 1}</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-white mb-1">{api.name}</h4>
                    <div className="flex items-center gap-4">
                      <p className="text-sm text-slate-400">
                        <span className="text-green-400 font-semibold">{api.successful_requests.toLocaleString()}</span> requests
                      </p>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                        <span className="text-xs text-green-400">Active</span>
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-500" />
                </div>
              ))}
            </div>
          </Card>
        </section>
      )}

      {/* Features Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10">
        <div className="space-y-8">
          <div className="text-center space-y-3">
            <h2 className="text-4xl font-bold text-white">Why choose Aivora</h2>
            <p className="text-slate-400 text-lg">Everything you need to build production-ready ML applications</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-8 bg-slate-900/50 border-slate-800 hover:border-blue-500/30 transition-colors group">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                  <Zap className="w-6 h-6 text-blue-400" />
                </div>
                <h3 className="text-2xl font-bold text-white">Lightning Fast APIs</h3>
                <ul className="space-y-3 text-slate-400 text-sm">
                  <li className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                    <span>Average response time under 120ms</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                    <span>99.9% uptime guarantee</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                    <span>Auto-scaling to handle any load</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                    <span>Real-time monitoring and analytics</span>
                  </li>
                </ul>
              </div>
            </Card>

            <Card className="p-8 bg-slate-900/50 border-slate-800 hover:border-cyan-500/30 transition-colors group">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-lg bg-cyan-500/10 flex items-center justify-center group-hover:bg-cyan-500/20 transition-colors">
                  <BarChart3 className="w-6 h-6 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold text-white">Enterprise-Grade Reliability</h3>
                <ul className="space-y-3 text-slate-400 text-sm">
                  <li className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <span>Secure API authentication and authorization</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <span>Comprehensive error handling and logging</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <span>Automatic model versioning and rollback</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <span>24/7 support and documentation</span>
                  </li>
                </ul>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-600/20 to-cyan-600/20 border-t border-slate-800 relative z-10">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <h2 className="text-4xl font-bold text-white">Ready to deploy your AI APIs?</h2>
            <p className="text-slate-300 text-lg">
              Join thousands of developers building intelligent applications with Aivora
            </p>
          </div>
          <Button
            onClick={() => router.push("/runner")}
            size="lg"
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2 px-8 py-6"
          >
            Get Started Now
            <ArrowRight className="w-5 h-5" />
          </Button>
        </div>
      </section>

      <SelectAPIDialog open={showAPIDialog} onOpenChange={setShowAPIDialog} onAPISelected={handleAPISelected} />
    </main>
  )
}