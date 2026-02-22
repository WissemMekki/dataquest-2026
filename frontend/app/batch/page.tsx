"use client";

import { useState, useCallback } from "react";
import { Upload, Download, FileSpreadsheet } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import { predictBatch } from "@/lib/api";
import type { BatchResponse } from "@/lib/api";
import { BUNDLE_COLORS, BUNDLE_NAMES } from "@/lib/constants";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

export default function BatchPage() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BatchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = (f: File) => {
    setFile(f);
    setResult(null);
    setError(null);
  };

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f && f.name.endsWith(".csv")) handleFile(f);
  }, []);

  const handleRun = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const res = await predictBatch(file);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Batch prediction failed.");
    } finally {
      setLoading(false);
    }
  };

  const downloadCsv = () => {
    if (!result) return;
    const header = "User_ID,Predicted_Bundle,Bundle_Name,Confidence\n";
    const rows = result.predictions
      .map((p) => `${p.User_ID ?? ""},${p.predicted_bundle},${p.bundle_name},${p.confidence}`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "predictions.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Pie chart data
  const pieData = result
    ? Object.entries(
        result.predictions.reduce<Record<number, number>>((acc, p) => {
          acc[p.predicted_bundle] = (acc[p.predicted_bundle] || 0) + 1;
          return acc;
        }, {})
      ).map(([k, v]) => ({
        name: BUNDLE_NAMES[Number(k)] || `Bundle ${k}`,
        value: v,
        id: Number(k),
      }))
    : [];

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        title="Batch Predictions"
        subtitle="Upload a CSV file to get predictions for multiple customers at once"
      />

      {/* Upload Zone */}
      <Card className="mb-6">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer ${
            dragOver ? "border-teal bg-teal/5" : "border-grayLight hover:border-teal"
          }`}
          onClick={() => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = ".csv";
            input.onchange = (e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (f) handleFile(f);
            };
            input.click();
          }}
        >
          <Upload className="mx-auto text-grayMid mb-3" size={40} />
          <p className="text-grayDark font-medium">
            Drop your CSV file here or click to browse
          </p>
          <p className="text-grayMid text-sm mt-1">Supports .csv files</p>
        </div>

        {file && (
          <div className="mt-4 flex items-center gap-3 text-sm text-navy">
            <FileSpreadsheet size={18} className="text-teal" />
            <span className="font-medium">{file.name}</span>
            <span className="text-grayMid">({(file.size / 1024).toFixed(1)} KB)</span>
          </div>
        )}
      </Card>

      {/* Run Button */}
      <button
        onClick={handleRun}
        disabled={!file || loading}
        className="w-full bg-teal hover:bg-teal-dark text-white font-semibold rounded-lg px-6 py-3.5 flex items-center justify-center gap-2 transition-colors disabled:opacity-40 mb-8"
      >
        {loading ? <><Spinner size={18} /> Processing...</> : "Run Batch Prediction"}
      </button>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-6">{error}</div>
      )}

      {/* Results */}
      {result && (
        <div className="animate-slide-up space-y-6">
          {/* Summary Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <p className="text-grayMid text-xs uppercase tracking-wide">Total Predictions</p>
              <p className="text-3xl font-heading font-bold text-navy mt-1">{result.total}</p>
            </Card>
            <Card>
              <p className="text-grayMid text-xs uppercase tracking-wide">Inference Time</p>
              <p className="text-3xl font-heading font-bold text-teal mt-1">{result.inference_time_ms}ms</p>
            </Card>
            <Card>
              <p className="text-grayMid text-xs uppercase tracking-wide">Unique Bundles</p>
              <p className="text-3xl font-heading font-bold text-gold mt-1">{pieData.length}</p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <Card>
              <h3 className="font-heading font-semibold text-navy text-sm mb-4">Bundle Distribution</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={(props) => `${props.name} (${((props.percent as number) * 100).toFixed(0)}%)`} labelLine={false}>
                    {pieData.map((entry) => (
                      <Cell key={entry.id} fill={BUNDLE_COLORS[entry.id] || "#9CA3AF"} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            {/* Download */}
            <Card className="flex flex-col justify-between">
              <div>
                <h3 className="font-heading font-semibold text-navy text-sm mb-2">Export Results</h3>
                <p className="text-grayDark text-sm mb-4">Download predictions as a CSV file for further analysis.</p>
              </div>
              <button onClick={downloadCsv} className="border-2 border-navy text-navy hover:bg-navy hover:text-white font-semibold rounded-lg px-6 py-3 flex items-center justify-center gap-2 transition-colors">
                <Download size={18} /> Download CSV
              </button>
            </Card>
          </div>

          {/* Table */}
          <Card className="overflow-x-auto">
            <h3 className="font-heading font-semibold text-navy text-sm mb-4">Prediction Details</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy text-white">
                  <th className="text-left px-4 py-3 rounded-tl-lg">User ID</th>
                  <th className="text-left px-4 py-3">Bundle</th>
                  <th className="text-left px-4 py-3">Name</th>
                  <th className="text-right px-4 py-3 rounded-tr-lg">Confidence</th>
                </tr>
              </thead>
              <tbody>
                {result.predictions.map((p, i) => (
                  <tr key={i} className={`${i % 2 === 0 ? "bg-white" : "bg-offWhite"} hover:bg-grayLight transition-colors`}>
                    <td className="px-4 py-2.5 font-mono text-xs">{p.User_ID ?? `Row ${i + 1}`}</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-block w-3 h-3 rounded-full mr-2" style={{ backgroundColor: BUNDLE_COLORS[p.predicted_bundle] }} />
                      {p.predicted_bundle}
                    </td>
                    <td className="px-4 py-2.5">{p.bundle_name}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{(p.confidence * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}
    </div>
  );
}
