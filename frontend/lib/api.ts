const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface PredictionResponse {
  predicted_bundle: number;
  bundle_name: string;
  confidence: number;
  all_probabilities: Record<string, number>;
  inference_time_ms: number;
  from_cache: boolean;
}

export interface BatchPredictionItem {
  User_ID: string | null;
  predicted_bundle: number;
  bundle_name: string;
  confidence: number;
}

export interface BatchResponse {
  predictions: BatchPredictionItem[];
  total: number;
  inference_time_ms: number;
}

export interface ExplanationFactor {
  feature: string;
  impact: number;
  value: number;
}

export interface ExplanationResponse {
  predicted_bundle: number;
  bundle_name: string;
  confidence: number;
  explanation: {
    top_positive_factors: ExplanationFactor[];
    top_negative_factors: ExplanationFactor[];
  };
  inference_time_ms: number;
}

export interface ModelInfo {
  model_type: string;
  n_features: number;
  n_classes: number;
  model_size_mb: number;
  feature_names: string[];
  bundle_labels: Record<string, string>;
}

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  model_type: string;
  version: string;
  cache_available: boolean;
}

export interface MetricsResponse {
  total_predictions: number;
  cache_hits: number;
  cache_hit_rate: number;
  bundle_distribution: Record<string, number>;
  average_latency_ms: number;
  uptime_seconds: number;
}

export async function predictSingle(data: Record<string, unknown>): Promise<PredictionResponse> {
  const res = await fetch(`${API_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Prediction failed: ${res.statusText}`);
  return res.json();
}

export async function getExplanation(data: Record<string, unknown>): Promise<ExplanationResponse> {
  const res = await fetch(`${API_URL}/explain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Explanation failed: ${res.statusText}`);
  return res.json();
}

export async function predictBatch(file: File): Promise<BatchResponse> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API_URL}/predict/batch`, {
    method: "POST",
    body: formData,
  });
  if (!res.ok) throw new Error(`Batch prediction failed: ${res.statusText}`);
  return res.json();
}

export async function getModelInfo(): Promise<ModelInfo> {
  const res = await fetch(`${API_URL}/model/info`);
  if (!res.ok) throw new Error(`Model info failed: ${res.statusText}`);
  return res.json();
}

export async function healthCheck(): Promise<HealthResponse> {
  const res = await fetch(`${API_URL}/health`);
  if (!res.ok) throw new Error(`Health check failed: ${res.statusText}`);
  return res.json();
}

export async function getMetrics(): Promise<MetricsResponse> {
  const res = await fetch(`${API_URL}/metrics`);
  if (!res.ok) throw new Error(`Metrics request failed: ${res.statusText}`);
  return res.json();
}
