"use client";

import { useEffect, useState } from "react";
import { Brain, HardDrive, Layers } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import Spinner from "@/components/ui/Spinner";
import { getModelInfo } from "@/lib/api";
import type { ModelInfo } from "@/lib/api";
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
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">{error}</div>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="max-w-5xl mx-auto">
        <PageHeader title="Model Explorer" />
        <div className="flex items-center gap-3 text-grayMid"><Spinner /> Loading model info...</div>
      </div>
    );
  }

  const bundleData = Object.entries(info.bundle_labels).map(([k, v]) => ({
    id: Number(k),
    name: v,
  }));

  // Show feature names as a bar chart (just the list with index)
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
        <Card>
          <Brain className="text-navy mb-2" size={28} />
          <p className="text-2xl font-heading font-bold text-teal">{info.model_type}</p>
          <p className="text-grayDark text-sm mt-1">Model Type</p>
        </Card>
        <Card>
          <HardDrive className="text-navy mb-2" size={28} />
          <p className="text-2xl font-heading font-bold text-teal">{info.model_size_mb} MB</p>
          <p className="text-grayDark text-sm mt-1">Model Size</p>
        </Card>
        <Card>
          <Layers className="text-navy mb-2" size={28} />
          <p className="text-2xl font-heading font-bold text-teal">{info.n_features} features / {info.n_classes} classes</p>
          <p className="text-grayDark text-sm mt-1">Dimensions</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bundle Labels */}
        <Card>
          <h3 className="font-heading font-semibold text-navy border-l-4 border-teal pl-4 mb-4">
            Bundle Classes
          </h3>
          <div className="space-y-2">
            {bundleData.map((b) => (
              <div key={b.id} className="flex items-center gap-3 text-sm py-1.5 border-b border-grayLight last:border-0">
                <span className="w-8 h-8 rounded-lg bg-navy text-white flex items-center justify-center font-heading font-bold text-xs">
                  {b.id}
                </span>
                <span className="text-grayDark">{b.name}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Feature List */}
        <Card>
          <h3 className="font-heading font-semibold text-navy border-l-4 border-teal pl-4 mb-4">
            Top 20 Features
          </h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={featureData} layout="vertical" margin={{ left: 10, right: 10 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={160} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="index" fill="#00A09D" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* All Features */}
      <Card className="mt-6">
        <h3 className="font-heading font-semibold text-navy border-l-4 border-teal pl-4 mb-4">
          All {info.n_features} Features
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {info.feature_names.map((f) => (
            <span key={f} className="text-xs text-grayDark bg-offWhite rounded px-2.5 py-1.5 font-mono truncate" title={f}>
              {f}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
