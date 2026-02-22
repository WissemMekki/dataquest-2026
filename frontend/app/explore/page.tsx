"use client";

import { useEffect, useState } from "react";
import { Brain, HardDrive, Layers } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import { getModelInfo } from "@/lib/api";
import type { ModelInfo } from "@/lib/api";
import { BUNDLE_COLORS } from "@/lib/constants";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function ExplorePage() {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getModelInfo()
      .then(setInfo)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load model info"));
  }, []);

  if (error) {
    return (
      <div className="max-w-5xl mx-auto">
        <PageHeader title="Model Explorer" />
        <div className="bg-red-50 border border-red-100 text-red-700 rounded-xl p-4 text-sm">{error}</div>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="max-w-5xl mx-auto">
        <PageHeader title="Model Explorer" />
        <div className="flex items-center gap-3 text-grayMid text-sm"><Spinner /> Loading model info...</div>
      </div>
    );
  }

  const bundleData = Object.entries(info.bundle_labels).map(([k, v]) => ({
    id: Number(k),
    name: v,
  }));

  const featureData = info.feature_names.slice(0, 20).map((name, i) => ({
    name: name.length > 25 ? name.slice(0, 22) + "..." : name,
    index: i + 1,
  }));

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader
        title="Model Explorer"
        subtitle="Inspect the model architecture, features, and bundle classes"
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
        <Card>
          <Brain className="text-teal mb-3" size={24} />
          <p className="text-xl font-heading font-bold text-navy">{info.model_type}</p>
          <p className="text-grayMid text-xs mt-1">Model Type</p>
        </Card>
        <Card>
          <HardDrive className="text-teal mb-3" size={24} />
          <p className="text-xl font-heading font-bold text-navy">{info.model_size_mb} MB</p>
          <p className="text-grayMid text-xs mt-1">Model Size</p>
        </Card>
        <Card>
          <Layers className="text-teal mb-3" size={24} />
          <p className="text-xl font-heading font-bold text-navy">{info.n_features} / {info.n_classes}</p>
          <p className="text-grayMid text-xs mt-1">Features / Classes</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Bundle Labels */}
        <Card>
          <h3 className="font-heading font-semibold text-navy text-sm border-l-3 border-teal pl-3 mb-4">
            Bundle Classes
          </h3>
          <div className="space-y-1.5">
            {bundleData.map((b) => (
              <div key={b.id} className="flex items-center gap-3 text-sm py-2 px-2 rounded-lg hover:bg-gray-50 transition-colors">
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-heading font-bold text-xs"
                  style={{ backgroundColor: BUNDLE_COLORS[b.id] || "#3D1F1F" }}
                >
                  {b.id}
                </span>
                <span className="text-grayDark text-sm">{b.name}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Feature List */}
        <Card>
          <h3 className="font-heading font-semibold text-navy text-sm border-l-3 border-teal pl-3 mb-4">
            Top 20 Features
          </h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={featureData} layout="vertical" margin={{ left: 10, right: 10 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 10, fill: "#4B5563" }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="index" fill="#C8102E" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* All Features */}
      <Card className="mt-5">
        <h3 className="font-heading font-semibold text-navy text-sm border-l-3 border-teal pl-3 mb-4">
          All {info.n_features} Features
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5">
          {info.feature_names.map((f) => (
            <span key={f} className="text-[11px] text-grayDark bg-gray-50 rounded-lg px-2.5 py-1.5 font-mono truncate" title={f}>
              {f}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
