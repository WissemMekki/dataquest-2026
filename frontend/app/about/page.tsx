import { Shield, Github, Database, BarChart3, Globe, Cpu } from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";

const techStack = [
  { icon: Cpu, name: "XGBoost", desc: "Gradient boosting classifier" },
  { icon: BarChart3, name: "FastAPI", desc: "High-performance Python API" },
  { icon: Globe, name: "Next.js 14", desc: "React framework with App Router" },
  { icon: Database, name: "SHAP", desc: "Model explainability" },
];

const team = [
  { name: "Team Member 1", role: "ML Engineer" },
  { name: "Team Member 2", role: "Full-Stack Developer" },
  { name: "Team Member 3", role: "Data Scientist" },
];

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <PageHeader title="About This Project" />

      <Card className="mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Shield className="text-teal" size={32} />
          <h2 className="font-heading font-bold text-xl text-navy">
            Insurance Bundle Recommender
          </h2>
        </div>
        <p className="text-grayDark leading-relaxed">
          Built for the <strong>DataQuest Hackathon</strong>, this system predicts
          the most suitable insurance coverage bundle for customers based on their
          profile, policy history, and behavioral indicators. It combines an
          XGBoost classification model trained on 60,000+ customer records with a
          modern web interface and real-time SHAP-based explainability, enabling
          underwriters and agents to make data-driven recommendations with
          transparent reasoning.
        </p>
      </Card>

      {/* Tech Stack */}
      <h3 className="font-heading font-semibold text-navy border-l-4 border-teal pl-4 mb-4">
        Tech Stack
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {techStack.map((t) => (
          <Card key={t.name} className="text-center hover:shadow-md transition-shadow">
            <t.icon className="mx-auto text-navy mb-2" size={28} />
            <p className="font-heading font-semibold text-navy text-sm">{t.name}</p>
            <p className="text-grayMid text-xs mt-1">{t.desc}</p>
          </Card>
        ))}
      </div>

      {/* Team */}
      <h3 className="font-heading font-semibold text-navy border-l-4 border-teal pl-4 mb-4">
        Team
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {team.map((m) => (
          <Card key={m.name} className="text-center">
            <div className="w-16 h-16 rounded-full bg-navy mx-auto mb-3 flex items-center justify-center text-white font-heading font-bold text-lg">
              {m.name
                .split(" ")
                .map((w) => w[0])
                .join("")}
            </div>
            <p className="font-semibold text-navy text-sm">{m.name}</p>
            <p className="text-grayMid text-xs">{m.role}</p>
          </Card>
        ))}
      </div>

      {/* Footer */}
      <div className="text-center py-6 border-t border-grayLight">
        <a
          href="https://github.com/Mindctrll/dataquest"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-navy hover:bg-navy-light text-white font-semibold rounded-lg px-6 py-3 transition-colors"
        >
          <Github size={18} /> View on GitHub
        </a>
        <p className="text-gold text-sm mt-4 font-medium">
          Powered by OLEA Insurance Solutions
        </p>
      </div>
    </div>
  );
}
