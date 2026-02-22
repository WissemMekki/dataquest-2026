"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Sparkles, ChevronDown, ChevronUp, TrendingUp, TrendingDown, Activity, ShieldCheck } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import { predictSingle, getExplanation, healthCheck, getMetrics } from "@/lib/api";
import type { PredictionResponse, ExplanationResponse, HealthResponse, MetricsResponse } from "@/lib/api";
import { BUNDLE_COLORS, BUNDLE_NAMES } from "@/lib/constants";
import { DEFAULT_FORM_VALUES } from "@/lib/constants";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

export default function PredictPage() {
  type FormState = typeof DEFAULT_FORM_VALUES;
  type FormKey = keyof FormState;

  const [form, setForm] = useState<FormState>(DEFAULT_FORM_VALUES);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [explanation, setExplanation] = useState<ExplanationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [mlopsLoading, setMlopsLoading] = useState(false);
  const [mlopsError, setMlopsError] = useState<string | null>(null);
  const [cacheTest, setCacheTest] = useState<{ firstFromCache: boolean; secondFromCache: boolean } | null>(null);

  const set = <K extends FormKey>(key: K, value: FormState[K]) =>
    setForm((f) => {
      // Ignore temporary invalid number input states (e.g. "-") to keep inputs controlled.
      if (typeof value === "number" && Number.isNaN(value)) {
        return f;
      }
      return { ...f, [key]: value };
    });

  const refreshMlops = async () => {
    setMlopsLoading(true);
    setMlopsError(null);
    try {
      const [healthData, metricsData] = await Promise.all([healthCheck(), getMetrics()]);
      setHealth(healthData);
      setMetrics(metricsData);
    } catch (e) {
      setMlopsError(
        e instanceof Error
          ? e.message
          : "Cannot reach MLOps endpoints. Please verify API availability."
      );
    } finally {
      setMlopsLoading(false);
    }
  };

  const runCacheTest = async () => {
    setMlopsLoading(true);
    setMlopsError(null);
    setCacheTest(null);
    try {
      const first = await predictSingle(form);
      const second = await predictSingle(form);
      setCacheTest({
        firstFromCache: Boolean(first.from_cache),
        secondFromCache: Boolean(second.from_cache),
      });
      const [healthData, metricsData] = await Promise.all([healthCheck(), getMetrics()]);
      setHealth(healthData);
      setMetrics(metricsData);
    } catch (e) {
      setMlopsError(
        e instanceof Error
          ? e.message
          : "Cache test failed. Please check API logs."
      );
    } finally {
      setMlopsLoading(false);
    }
  };

  useEffect(() => {
    void refreshMlops();
  }, []);

  const handlePredict = async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setExplanation(null);
    try {
      const [pred, expl] = await Promise.all([
        predictSingle(form),
        getExplanation(form),
      ]);
      setResult(pred);
      setExplanation(expl);
      void refreshMlops();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Cannot connect to the prediction server. Please ensure the API is running."
      );
    } finally {
      setLoading(false);
    }
  };

  const probData = result
    ? Object.entries(result.all_probabilities)
        .map(([k, v]) => ({
          name: BUNDLE_NAMES[Number(k)] || `Bundle ${k}`,
          value: Math.round(v * 100 * 10) / 10,
          id: Number(k),
        }))
        .sort((a, b) => b.value - a.value)
    : [];

  return (
    <div className="max-w-6xl mx-auto">
      <PageHeader
        title="Customer Bundle Prediction"
        subtitle="Enter customer details to get an insurance bundle recommendation"
      />

      {/* Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
        {/* Customer Profile */}
        <Card>
          <h3 className="font-heading font-semibold text-navy text-sm border-l-3 border-teal pl-3 mb-5">
            Customer Profile
          </h3>
          <div className="space-y-4">
            <Field label="Estimated Annual Income" htmlFor="estimated-annual-income">
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-grayMid text-sm">$</span>
                <input
                  id="estimated-annual-income"
                  type="number"
                  value={form.Estimated_Annual_Income}
                  onChange={(e) => set("Estimated_Annual_Income", Number(e.target.value))}
                  className="input-field pl-7"
                />
              </div>
            </Field>
            <Field label="Employment Status" htmlFor="employment-status">
              <select id="employment-status" value={form.Employment_Status} onChange={(e) => set("Employment_Status", e.target.value)} className="input-field">
                {["Employed", "Self-Employed", "Unemployed", "Retired", "Student"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Adults" htmlFor="adult-dependents">
                <input id="adult-dependents" type="number" min={0} value={form.Adult_Dependents} onChange={(e) => set("Adult_Dependents", Number(e.target.value))} className="input-field" />
              </Field>
              <Field label="Children" htmlFor="child-dependents">
                <input id="child-dependents" type="number" min={0} value={form.Child_Dependents} onChange={(e) => set("Child_Dependents", Number(e.target.value))} className="input-field" />
              </Field>
              <Field label="Infants" htmlFor="infant-dependents">
                <input id="infant-dependents" type="number" min={0} value={form.Infant_Dependents} onChange={(e) => set("Infant_Dependents", Number(e.target.value))} className="input-field" />
              </Field>
            </div>
            <Field label="Region" htmlFor="region-code">
              <select id="region-code" value={form.Region_Code} onChange={(e) => set("Region_Code", e.target.value)} className="input-field">
                {Array.from({ length: 28 }, (_, i) => `R${i + 1}`).map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        {/* Policy Details */}
        <Card>
          <h3 className="font-heading font-semibold text-navy text-sm border-l-3 border-teal pl-3 mb-5">
            Policy Details
          </h3>
          <div className="space-y-4">
            <Field label="Existing Policyholder" htmlFor="existing-policyholder">
              <button
                id="existing-policyholder"
                type="button"
                onClick={() => set("Existing_Policyholder", form.Existing_Policyholder ? 0 : 1)}
                aria-label={`Existing policyholder: ${form.Existing_Policyholder ? "Yes" : "No"}`}
                aria-pressed={Boolean(form.Existing_Policyholder)}
                className={`w-11 h-6 rounded-full relative transition-colors ${form.Existing_Policyholder ? "bg-teal" : "bg-gray-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${form.Existing_Policyholder ? "translate-x-5" : "translate-x-0.5"}`} />
              </button>
            </Field>
            <Field label={`Previous Claims: ${form.Previous_Claims_Filed}`} htmlFor="previous-claims-filed">
              <input id="previous-claims-filed" type="range" min={0} max={10} value={form.Previous_Claims_Filed} onChange={(e) => set("Previous_Claims_Filed", Number(e.target.value))} className="w-full accent-teal" />
            </Field>
            <Field label={`Years Without Claims: ${form.Years_Without_Claims}`} htmlFor="years-without-claims">
              <input id="years-without-claims" type="range" min={0} max={20} value={form.Years_Without_Claims} onChange={(e) => set("Years_Without_Claims", Number(e.target.value))} className="w-full accent-teal" />
            </Field>
            <Field label="Deductible Tier" htmlFor="deductible-tier">
              <select id="deductible-tier" value={form.Deductible_Tier} onChange={(e) => set("Deductible_Tier", e.target.value)} className="input-field">
                {["Tier_1_High_Ded", "Tier_2_Mid_Ded", "Tier_3_Low_Ded", "Tier_4_Zero_Ded"].map((o) => (
                  <option key={o} value={o}>{o.replace(/_/g, " ")}</option>
                ))}
              </select>
            </Field>
            <Field label="Payment Schedule" htmlFor="payment-schedule">
              <select id="payment-schedule" value={form.Payment_Schedule} onChange={(e) => set("Payment_Schedule", e.target.value)} className="input-field">
                {["Monthly", "Quarterly", "Semi-Annual", "Annual"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Vehicles" htmlFor="vehicles-on-policy">
                <input id="vehicles-on-policy" type="number" min={0} value={form.Vehicles_on_Policy} onChange={(e) => set("Vehicles_on_Policy", Number(e.target.value))} className="input-field" />
              </Field>
              <Field label="Custom Riders" htmlFor="custom-riders-requested">
                <input id="custom-riders-requested" type="number" min={0} value={form.Custom_Riders_Requested} onChange={(e) => set("Custom_Riders_Requested", Number(e.target.value))} className="input-field" />
              </Field>
            </div>
          </div>
        </Card>
      </div>

      {/* Advanced Options */}
      <Card className="mb-5">
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-2 text-sm font-medium text-grayDark w-full"
        >
          {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          Advanced Options
        </button>
        {showAdvanced && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4 animate-fade-in">
            <Field label="Policy Start Month" htmlFor="policy-start-month">
              <select id="policy-start-month" value={form.Policy_Start_Month} onChange={(e) => set("Policy_Start_Month", e.target.value)} className="input-field">
                {["January","February","March","April","May","June","July","August","September","October","November","December"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Start Year" htmlFor="policy-start-year">
              <input id="policy-start-year" type="number" value={form.Policy_Start_Year} onChange={(e) => set("Policy_Start_Year", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Start Week" htmlFor="policy-start-week">
              <input id="policy-start-week" type="number" min={1} max={52} value={form.Policy_Start_Week} onChange={(e) => set("Policy_Start_Week", Number(e.target.value))} className="input-field" placeholder="1-52" title="Policy start week (1-52)" />
            </Field>
            <Field label="Start Day" htmlFor="policy-start-day">
              <input id="policy-start-day" type="number" min={1} max={31} value={form.Policy_Start_Day} onChange={(e) => set("Policy_Start_Day", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Days Since Quote" htmlFor="days-since-quote">
              <input id="days-since-quote" type="number" min={0} value={form.Days_Since_Quote} onChange={(e) => set("Days_Since_Quote", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Underwriting Days" htmlFor="underwriting-processing-days">
              <input id="underwriting-processing-days" type="number" min={0} value={form.Underwriting_Processing_Days} onChange={(e) => set("Underwriting_Processing_Days", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Policy Duration (mo)" htmlFor="previous-policy-duration-months">
              <input id="previous-policy-duration-months" type="number" min={0} value={form.Previous_Policy_Duration_Months} onChange={(e) => set("Previous_Policy_Duration_Months", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Policy Amendments" htmlFor="policy-amendments-count">
              <input id="policy-amendments-count" type="number" min={0} value={form.Policy_Amendments_Count} onChange={(e) => set("Policy_Amendments_Count", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Grace Extensions" htmlFor="grace-period-extensions">
              <input id="grace-period-extensions" type="number" min={0} value={form.Grace_Period_Extensions} onChange={(e) => set("Grace_Period_Extensions", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Broker Agency Type" htmlFor="broker-agency-type">
              <select id="broker-agency-type" value={form.Broker_Agency_Type} onChange={(e) => set("Broker_Agency_Type", e.target.value)} className="input-field">
                {["Independent", "Captive", "Direct", "Brokerage"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Acquisition Channel" htmlFor="acquisition-channel">
              <select id="acquisition-channel" value={form.Acquisition_Channel} onChange={(e) => set("Acquisition_Channel", e.target.value)} className="input-field">
                {["Online", "Agent", "Broker", "Referral", "Direct"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Cancelled Post-Purchase" htmlFor="policy-cancelled-post-purchase">
              <button
                id="policy-cancelled-post-purchase"
                type="button"
                onClick={() => set("Policy_Cancelled_Post_Purchase", form.Policy_Cancelled_Post_Purchase ? 0 : 1)}
                aria-label={`Cancelled post-purchase: ${form.Policy_Cancelled_Post_Purchase ? "Yes" : "No"}`}
                aria-pressed={Boolean(form.Policy_Cancelled_Post_Purchase)}
                className={`w-11 h-6 rounded-full relative transition-colors ${form.Policy_Cancelled_Post_Purchase ? "bg-red-500" : "bg-gray-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${form.Policy_Cancelled_Post_Purchase ? "translate-x-5" : "translate-x-0.5"}`} />
              </button>
            </Field>
          </div>
        )}
      </Card>

      {/* CTA */}
      <button
        onClick={() => {
          void handlePredict();
        }}
        disabled={loading}
        className="w-full bg-navy hover:bg-navy-light text-white font-semibold rounded-xl px-6 py-3.5 flex items-center justify-center gap-2 transition-all disabled:opacity-60 mb-8 shadow-sm hover:shadow-md"
      >
        {loading ? (
          <><Spinner size={18} /> Analyzing...</>
        ) : (
          <><Sparkles size={18} /> Predict Insurance Bundle</>
        )}
      </button>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-100 text-red-700 rounded-xl p-4 mb-6 animate-fade-in text-sm">
          {error}
        </div>
      )}

      {/* MLOps Endpoint Tests */}
      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-heading font-semibold text-navy text-sm border-l-3 border-teal pl-3">
            MLOps Endpoint Tests
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                void refreshMlops();
              }}
              disabled={mlopsLoading}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-grayDark hover:bg-gray-50 disabled:opacity-60 flex items-center gap-1.5"
            >
              {mlopsLoading ? <Spinner size={12} /> : <Activity size={13} />}
              Refresh /health + /metrics
            </button>
            <button
              type="button"
              onClick={() => {
                void runCacheTest();
              }}
              disabled={mlopsLoading}
              className="px-3 py-1.5 rounded-lg bg-navy text-white text-xs hover:bg-navy-light disabled:opacity-60 flex items-center gap-1.5"
            >
              <ShieldCheck size={13} />
              Run Cache Test
            </button>
          </div>
        </div>

        {mlopsError && (
          <div className="mb-4 bg-red-50 border border-red-100 text-red-700 rounded-lg p-3 text-xs">
            {mlopsError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-lg border border-gray-200 p-3">
            <p className="text-[11px] uppercase tracking-wider text-grayMid mb-2">/health</p>
            {health ? (
              <div className="space-y-1 text-xs text-grayDark">
                <p>Status: <span className="font-semibold">{health.status}</span></p>
                <p>Model loaded: <span className="font-semibold">{health.model_loaded ? "Yes" : "No"}</span></p>
                <p>Cache available: <span className="font-semibold">{health.cache_available ? "Yes" : "No"}</span></p>
              </div>
            ) : (
              <p className="text-xs text-grayMid">No health data yet.</p>
            )}
          </div>

          <div className="rounded-lg border border-gray-200 p-3">
            <p className="text-[11px] uppercase tracking-wider text-grayMid mb-2">/metrics</p>
            {metrics ? (
              <div className="space-y-1 text-xs text-grayDark">
                <p>Total predictions: <span className="font-semibold">{metrics.total_predictions}</span></p>
                <p>Cache hits: <span className="font-semibold">{metrics.cache_hits}</span></p>
                <p>Hit rate: <span className="font-semibold">{metrics.cache_hit_rate}%</span></p>
                <p>Avg latency: <span className="font-semibold">{metrics.average_latency_ms}ms</span></p>
              </div>
            ) : (
              <p className="text-xs text-grayMid">No metrics data yet.</p>
            )}
          </div>

          <div className="rounded-lg border border-gray-200 p-3">
            <p className="text-[11px] uppercase tracking-wider text-grayMid mb-2">Cache Test</p>
            {cacheTest ? (
              <div className="space-y-1 text-xs text-grayDark">
                <p>1st request from cache: <span className="font-semibold">{cacheTest.firstFromCache ? "Yes" : "No"}</span></p>
                <p>2nd request from cache: <span className="font-semibold">{cacheTest.secondFromCache ? "Yes" : "No"}</span></p>
                <p>
                  Result:{" "}
                  <span className="font-semibold">
                    {!health?.cache_available
                      ? "Cache disabled on backend"
                      : !cacheTest.firstFromCache && cacheTest.secondFromCache
                        ? "Pass"
                        : "Not cached"}
                  </span>
                </p>
              </div>
            ) : (
              <p className="text-xs text-grayMid">Run test to validate cache-hit behavior.</p>
            )}
          </div>
        </div>
      </Card>

      {/* Results */}
      {result && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 animate-slide-up">
          {/* Hero Card */}
          <Card topBorderColor="#C8102E">
            <p className="text-[11px] font-semibold text-teal uppercase tracking-widest mb-4">
              Recommended Bundle
            </p>
            <p className="text-5xl font-heading font-bold text-navy leading-none">
              {result.predicted_bundle}
            </p>
            <p className="text-navy/70 font-medium text-base mt-2">
              {result.bundle_name}
            </p>
            <div className="mt-6">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-grayMid">Confidence</span>
                <span className="font-semibold text-navy">
                  {Math.round(result.confidence * 100)}%
                </span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal rounded-full transition-all duration-700"
                  style={{ width: `${result.confidence * 100}%` }}
                />
              </div>
            </div>
            <p className="text-[11px] text-grayMid mt-4">
              {result.inference_time_ms}ms inference
            </p>
            <p className="text-[11px] text-grayMid mt-1">
              Source: {result.from_cache ? "Redis cache" : "Model inference"}
            </p>
          </Card>

          {/* Probability Chart */}
          <Card>
            <h3 className="font-heading font-semibold text-navy text-sm mb-4">
              Probability Distribution
            </h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={probData} layout="vertical" margin={{ left: 0, right: 10 }}>
                <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 10, fill: "#4B5563" }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `${v}%`} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {probData.map((entry) => (
                    <Cell
                      key={entry.id}
                      fill={
                        entry.id === result.predicted_bundle
                          ? BUNDLE_COLORS[entry.id] || "#C8102E"
                          : "#E5E7EB"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Explanation */}
          <Card>
            <h3 className="font-heading font-semibold text-navy text-sm mb-4">
              Key Factors
            </h3>
            {explanation && (
              <div className="space-y-3">
                {explanation.explanation.top_positive_factors.map((f) => (
                  <FactorRow key={f.feature} feature={f.feature} impact={f.impact} positive />
                ))}
                {explanation.explanation.top_negative_factors.map((f) => (
                  <FactorRow key={f.feature} feature={f.feature} impact={f.impact} positive={false} />
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <style jsx global>{`
        .input-field {
          width: 100%;
          border: 1px solid #E5E7EB;
          border-radius: 0.625rem;
          padding: 0.6rem 0.875rem;
          font-size: 0.8125rem;
          color: #1F2937;
          background: white;
          outline: none;
          transition: box-shadow 0.15s, border-color 0.15s;
        }
        .input-field:focus {
          box-shadow: 0 0 0 3px rgba(200, 16, 46, 0.1);
          border-color: #C8102E;
        }
      `}</style>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="block">
      <label htmlFor={htmlFor} className="block text-[11px] font-medium text-grayMid uppercase tracking-wider mb-1.5">
        {label}
      </label>
      {children}
    </div>
  );
}

function FactorRow({ feature, impact, positive }: { feature: string; impact: number; positive: boolean }) {
  const barW = Math.min(Math.abs(impact) * 200, 60);
  return (
    <div className="flex items-center gap-2 text-xs">
      {positive ? (
        <TrendingUp size={13} className="text-emerald-500 shrink-0" />
      ) : (
        <TrendingDown size={13} className="text-red-500 shrink-0" />
      )}
      <span className="text-grayDark truncate w-32" title={feature}>
        {feature}
      </span>
      <div className="flex-1 flex items-center">
        <div
          className={`h-1.5 rounded-full ${positive ? "bg-emerald-400" : "bg-red-400"}`}
          style={{ width: `${barW}%` }}
        />
      </div>
      <span className={`font-mono text-[11px] ${positive ? "text-emerald-600" : "text-red-500"}`}>
        {impact > 0 ? "+" : ""}{impact.toFixed(3)}
      </span>
    </div>
  );
}
