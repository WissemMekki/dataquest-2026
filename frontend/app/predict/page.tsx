"use client";

import { useState } from "react";
import { Sparkles, ChevronDown, ChevronUp, TrendingUp, TrendingDown } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import { predictSingle, getExplanation } from "@/lib/api";
import type { PredictionResponse, ExplanationResponse } from "@/lib/api";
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
  const [form, setForm] = useState(DEFAULT_FORM_VALUES);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [explanation, setExplanation] = useState<ExplanationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (key: string, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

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
            <Field label="Estimated Annual Income">
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-grayMid text-sm">$</span>
                <input
                  type="number"
                  value={form.Estimated_Annual_Income}
                  onChange={(e) => set("Estimated_Annual_Income", Number(e.target.value))}
                  className="input-field pl-7"
                />
              </div>
            </Field>
            <Field label="Employment Status">
              <select value={form.Employment_Status} onChange={(e) => set("Employment_Status", e.target.value)} className="input-field">
                {["Employed", "Self-Employed", "Unemployed", "Retired", "Student"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Adults">
                <input type="number" min={0} value={form.Adult_Dependents} onChange={(e) => set("Adult_Dependents", Number(e.target.value))} className="input-field" />
              </Field>
              <Field label="Children">
                <input type="number" min={0} value={form.Child_Dependents} onChange={(e) => set("Child_Dependents", Number(e.target.value))} className="input-field" />
              </Field>
              <Field label="Infants">
                <input type="number" min={0} value={form.Infant_Dependents} onChange={(e) => set("Infant_Dependents", Number(e.target.value))} className="input-field" />
              </Field>
            </div>
            <Field label="Region">
              <select value={form.Region_Code} onChange={(e) => set("Region_Code", e.target.value)} className="input-field">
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
            <Field label="Existing Policyholder">
              <button
                type="button"
                onClick={() => set("Existing_Policyholder", form.Existing_Policyholder ? 0 : 1)}
                className={`w-11 h-6 rounded-full relative transition-colors ${form.Existing_Policyholder ? "bg-teal" : "bg-gray-200"}`}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${form.Existing_Policyholder ? "translate-x-5" : "translate-x-0.5"}`} />
              </button>
            </Field>
            <Field label={`Previous Claims: ${form.Previous_Claims_Filed}`}>
              <input type="range" min={0} max={10} value={form.Previous_Claims_Filed} onChange={(e) => set("Previous_Claims_Filed", Number(e.target.value))} className="w-full accent-teal" />
            </Field>
            <Field label={`Years Without Claims: ${form.Years_Without_Claims}`}>
              <input type="range" min={0} max={20} value={form.Years_Without_Claims} onChange={(e) => set("Years_Without_Claims", Number(e.target.value))} className="w-full accent-teal" />
            </Field>
            <Field label="Deductible Tier">
              <select value={form.Deductible_Tier} onChange={(e) => set("Deductible_Tier", e.target.value)} className="input-field">
                {["Tier_1_High_Ded", "Tier_2_Mid_Ded", "Tier_3_Low_Ded", "Tier_4_Zero_Ded"].map((o) => (
                  <option key={o} value={o}>{o.replace(/_/g, " ")}</option>
                ))}
              </select>
            </Field>
            <Field label="Payment Schedule">
              <select value={form.Payment_Schedule} onChange={(e) => set("Payment_Schedule", e.target.value)} className="input-field">
                {["Monthly", "Quarterly", "Semi-Annual", "Annual"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Vehicles">
                <input type="number" min={0} value={form.Vehicles_on_Policy} onChange={(e) => set("Vehicles_on_Policy", Number(e.target.value))} className="input-field" />
              </Field>
              <Field label="Custom Riders">
                <input type="number" min={0} value={form.Custom_Riders_Requested} onChange={(e) => set("Custom_Riders_Requested", Number(e.target.value))} className="input-field" />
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
            <Field label="Policy Start Month">
              <select value={form.Policy_Start_Month} onChange={(e) => set("Policy_Start_Month", e.target.value)} className="input-field">
                {["January","February","March","April","May","June","July","August","September","October","November","December"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </Field>
            <Field label="Start Year">
              <input type="number" value={form.Policy_Start_Year} onChange={(e) => set("Policy_Start_Year", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Start Week">
              <input type="number" min={1} max={52} value={form.Policy_Start_Week} onChange={(e) => set("Policy_Start_Week", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Start Day">
              <input type="number" min={1} max={31} value={form.Policy_Start_Day} onChange={(e) => set("Policy_Start_Day", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Days Since Quote">
              <input type="number" min={0} value={form.Days_Since_Quote} onChange={(e) => set("Days_Since_Quote", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Underwriting Days">
              <input type="number" min={0} value={form.Underwriting_Processing_Days} onChange={(e) => set("Underwriting_Processing_Days", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Policy Duration (mo)">
              <input type="number" min={0} value={form.Previous_Policy_Duration_Months} onChange={(e) => set("Previous_Policy_Duration_Months", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Policy Amendments">
              <input type="number" min={0} value={form.Policy_Amendments_Count} onChange={(e) => set("Policy_Amendments_Count", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Grace Extensions">
              <input type="number" min={0} value={form.Grace_Period_Extensions} onChange={(e) => set("Grace_Period_Extensions", Number(e.target.value))} className="input-field" />
            </Field>
            <Field label="Broker Agency Type">
              <select value={form.Broker_Agency_Type} onChange={(e) => set("Broker_Agency_Type", e.target.value)} className="input-field">
                {["Independent", "Captive", "Direct", "Brokerage"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Acquisition Channel">
              <select value={form.Acquisition_Channel} onChange={(e) => set("Acquisition_Channel", e.target.value)} className="input-field">
                {["Online", "Agent", "Broker", "Referral", "Direct"].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </Field>
            <Field label="Cancelled Post-Purchase">
              <button
                type="button"
                onClick={() => set("Policy_Cancelled_Post_Purchase", form.Policy_Cancelled_Post_Purchase ? 0 : 1)}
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
        onClick={handlePredict}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-grayMid uppercase tracking-wider mb-1.5">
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
