// API client for backend communication
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api"

export interface CreateModelRequest {
  name: string
  description: string
}

export interface CreateModelResponse {
  id: string
  name: string
  description: string
  created_at: string
}

export interface AnalyzeCSVRequest {
  model_id: string
}

export interface AnalyzeCSVResponse {
  n_rows: number
  n_columns: number
  columns: string[]
}

export interface TrainingRequest {
  model_id: string
  task: "classification" | "regression"
  input_columns: string[]
  output_columns: string[]
}

export interface TrainingMetrics {
  accuracy?: number
  f1_score?: number
  precision?: number
  recall?: number
  confusion_matrix?: number[][]
  MSE?: number
  MAE?: number
  R2?: number
}

export interface TrainingResult {
  algorithm: string
  metrics: TrainingMetrics
  model_path: string
}

export interface TrainingResponse {
  best_algorithm: string
  justification: string
  all_results: TrainingResult[]
  task?: string
  input_columns?: string[]
  output_columns?: string[]
  best_model_path?: string
}

export interface PredictionRequest {
  model_id: string
  algorithm: string
  input_data: (string | number | null)[][]
}

export interface PredictionResponse {
  predictions: string[] | number[]
}

// API management interfaces
export interface APIMetrics {
  total_requests: number
  successful_requests: number
  failed_requests: number
  total_cpu_time: number
  total_memory_used: number
  average_response_time: number
}

export interface APIResponse {
  id: number
  model_id: number
  api_name: string
  description?: string
  best_algorithm: string
  created_at: string
  version: string
  metrics: APIMetrics
}

export interface APIDetailResponse extends APIResponse {
  file_path?: string
  input_columns?: string[]
  output_columns?: string[]
}

export interface APIListResponse {
  apis: APIResponse[]
  total: number
}

export interface ModelInfo {
  id: number
  name: string
  task: string
  created_at: string
  has_model?: boolean
}

export interface APIInfo {
  id: number
  name: string
  successful_requests: number
}

export interface DashboardStats {
  total_models: number
  total_apis: number
  total_predictions: number
  avg_response_time_ms: number
  trained_models: number
  success_rate?: number | null
  top_models: ModelInfo[]
  recent_models: ModelInfo[]
  most_used_apis: APIInfo[]
}

// API calls
async function requestError(response: Response, fallback: string) {
  const { detail } = await response.json().catch(() => ({}))
  if (typeof detail === "string") return new Error(detail)
  if (Array.isArray(detail)) {
    const message = detail.map((item) => item?.msg).filter(Boolean).join(". ")
    if (message) return new Error(message)
  }
  return new Error(fallback)
}

export const apiClient = {
  createModel: async (data: CreateModelRequest): Promise<CreateModelResponse> => {
    const response = await fetch(`${BASE_URL}/models/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de création du modèle: ${response.statusText}`)
    }
    return response.json()
  },

  uploadCSV: async (modelId: string, file: File): Promise<{ status: string }> => {
    const formData = new FormData()
    formData.append("file", file)
    const response = await fetch(`${BASE_URL}/models/${modelId}/upload_csv`, {
      method: "POST",
      body: formData,
    })
    if (!response.ok) {
      throw await requestError(response, `Échec du téléchargement du CSV: ${response.statusText}`)
    }
    return response.json()
  },

  analyzeCSV: async (modelId: string): Promise<AnalyzeCSVResponse> => {
    const response = await fetch(`${BASE_URL}/training/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model_id: modelId }),
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de l'analyse du CSV: ${response.statusText}`)
    }
    return response.json()
  },

  trainModel: async (data: TrainingRequest): Promise<TrainingResponse> => {
    console.log('Sending training request:', data)
    const response = await fetch(`${BASE_URL}/training/train`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de l'entraînement du modèle: ${response.statusText}`)
    }
    return response.json()
  },

  predict: async (data: PredictionRequest): Promise<PredictionResponse> => {
    const response = await fetch(`${BASE_URL}/predict/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de la prédiction: ${response.statusText}`)
    }
    return response.json()
  },

  // API Management
  createAPI: async (modelId: number, apiName: string, description?: string) => {
    const response = await fetch(`${BASE_URL}/apis/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model_id: modelId, api_name: apiName, description }),
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de création de l'API: ${response.statusText}`)
    }
    return response.json() as Promise<APIDetailResponse>
  },

  listAPIs: async (skip: number = 0, limit: number = 100): Promise<APIListResponse> => {
    const response = await fetch(`${BASE_URL}/apis/?skip=${skip}&limit=${limit}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de la liste des API: ${response.statusText}`)
    }
    return response.json()
  },

  getAPIDetails: async (apiId: number): Promise<APIDetailResponse> => {
    const response = await fetch(`${BASE_URL}/apis/${apiId}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de récupération des détails de l'API: ${response.statusText}`)
    }
    return response.json()
  },

  getDashboardStats: async (): Promise<DashboardStats> => {
    const response = await fetch(`${BASE_URL}/apis/stats/dashboard`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de récupération des statistiques: ${response.statusText}`)
    }
    return response.json()
  },

  // API Consumption
  predictWithAPI: async (apiId: number, data: Record<string, string | number | null>) => {
    const response = await fetch(`${BASE_URL}/consume/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_id: apiId, data }),
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de la prédiction avec l'API: ${response.statusText}`)
    }
    return response.json()
  },

  predictBatchWithAPI: async (apiId: number, data: Record<string, string | number | null>[]) => {
    const response = await fetch(`${BASE_URL}/consume/predict-batch`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_id: apiId, data }),
    })
    if (!response.ok) {
      throw await requestError(response, `Échec de la prédiction batch avec l'API: ${response.statusText}`)
    }
    return response.json()
  },
}