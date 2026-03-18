"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  Network,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { MOCK_ANALYSIS, type LogAnalysis } from "@/lib/mockAnalysis";
import { cn } from "@/lib/utils";

function normalizeAnalysis(raw: unknown): LogAnalysis | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const analysisCandidate =
    (obj.analysis as unknown) ??
    (obj.data as unknown) ??
    (obj.result as unknown) ??
    (obj.response as unknown) ??
    obj;

  if (!analysisCandidate || typeof analysisCandidate !== "object") return null;
  const a = analysisCandidate as Record<string, unknown>;

  const primary_issue = typeof a.primary_issue === "string" ? a.primary_issue : "";
  const severity = typeof a.severity === "string" ? a.severity : "unknown";
  const confidence =
    typeof a.confidence === "number"
      ? a.confidence
      : typeof a.confidence_score === "number"
        ? a.confidence_score
        : NaN;

  const evidence = Array.isArray(a.evidence) ? a.evidence.filter((x) => typeof x === "string") : [];
  const explanation = typeof a.explanation === "string" ? a.explanation : "";
  const next_steps = Array.isArray(a.next_steps)
    ? a.next_steps.filter((x) => typeof x === "string")
    : [];
  const secondary_issues = Array.isArray(a.secondary_issues)
    ? a.secondary_issues.filter((x) => typeof x === "string")
    : [];

  if (!primary_issue && !explanation && !evidence.length && !next_steps.length) return null;

  return {
    success: typeof obj.success === "boolean" ? obj.success : true,
    analysis: {
      primary_issue,
      secondary_issues,
      severity,
      confidence: Number.isFinite(confidence) ? confidence : 0,
      evidence,
      explanation,
      next_steps,
    },
  };
}

function severityMeta(sev: string) {
  const s = sev.toLowerCase();
  if (s === "critical") {
    return {
      label: "Critical",
      icon: ShieldAlert,
      badge: "destructive" as const,
      tone: "text-destructive",
    };
  }
  if (s === "high") {
    return {
      label: "High",
      icon: AlertTriangle,
      badge: "secondary" as const,
      tone: "text-orange-600 dark:text-orange-400",
    };
  }
  return {
    label: sev,
    icon: CheckCircle2,
    badge: "outline" as const,
    tone: "text-foreground",
  };
}

export default function DashboardClient() {
  const router = useRouter();

  const [uploadedFile, setUploadedFile] = React.useState<{
    name: string;
    size: number;
    type?: string;
  } | null>(null);

  const [data, setData] = React.useState<LogAnalysis>(MOCK_ANALYSIS);
  const [analysisLoadError, setAnalysisLoadError] = React.useState<string | null>(null);
  const meta = severityMeta(data.analysis.severity);
  const SeverityIcon = meta.icon;

  React.useEffect(() => {
    try {
      const raw = sessionStorage.getItem("uploadedFile");
      if (!raw) return;
      setUploadedFile(JSON.parse(raw));
    } catch {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    try {
      const raw = sessionStorage.getItem("analysisResult");
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      const normalized = normalizeAnalysis(parsed);
      if (!normalized) {
        setAnalysisLoadError("Could not read analysis response; showing mock data.");
        return;
      }
      setData(normalized);
    } catch {
      setAnalysisLoadError("Could not read analysis response; showing mock data.");
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <header className="flex flex-col gap-4 border-b pb-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm text-muted-foreground">AI Log Analyzer</div>
              <div className="truncate text-xl font-semibold leading-tight">
                Dashboard
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <FileText className="size-4" />
                  {uploadedFile?.name ?? "Mock upload"}
                </span>
                {uploadedFile ? (
                  <span className="text-muted-foreground/60">•</span>
                ) : null}
                {uploadedFile ? (
                  <span>{(uploadedFile.size / 1024).toFixed(1)} KB</span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => router.push("/")}>
              <ArrowLeft />
              New upload
            </Button>
            <Button
              variant="outline"
              onClick={() => document.documentElement.classList.toggle("dark")}
            >
              Toggle theme
            </Button>
          </div>
        </header>

        <main className="grid gap-6 py-6 lg:grid-cols-12">
          <section className="grid gap-6 lg:col-span-8">
            {analysisLoadError ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                {analysisLoadError}
              </div>
            ) : null}
            <Card>
              <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
                <div className="space-y-1">
                  <CardTitle className="text-base text-muted-foreground">
                    Primary issue
                  </CardTitle>
                  <div className="text-2xl font-semibold">
                    {data.analysis.primary_issue}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={meta.badge}
                    className="gap-1.5 px-3 py-1 text-sm font-semibold"
                  >
                    {/* <SeverityIcon className={cn("size-4", meta.tone)} /> */}
                    {meta.label}
                  </Badge>
                  <Badge variant="outline" className="gap-1.5 px-4 py-2 font-semibold">
                    Confidence {(data.analysis.confidence * 100).toFixed(0)}%
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Confidence</span>
                    <span className="font-medium">
                      {(data.analysis.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  <Progress value={data.analysis.confidence * 100} />
                </div>

                <div className="rounded-lg border bg-card p-4">
                  <div className="text-sm font-medium">Explanation</div>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">
                    {data.analysis.explanation}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Evidence</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.analysis.evidence.map((e, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border bg-secondary/40 p-3 font-mono text-xs leading-5 text-foreground"
                  >
                    {e}
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>

          <aside className="grid gap-6 lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recommended next steps</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ol className="space-y-2 text-sm">
                  {data.analysis.next_steps.map((s, idx) => (
                    <li key={idx} className="flex gap-3">
                      <div className="mt-0.5 grid h-6 w-8 place-items-center px-2 rounded-md bg-secondary text-xs font-semibold text-secondary-foreground">
                        {idx + 1}
                      </div>
                      <div className="leading-6 text-foreground">{s}</div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Secondary issues</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.analysis.secondary_issues.length ? (
                  data.analysis.secondary_issues.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-lg border p-3"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{s}</div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          Possible cascade from primary issue
                        </div>
                      </div>
                      <Network className="size-4 text-muted-foreground" />
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-muted-foreground">
                    No secondary issues detected.
                  </div>
                )}
              </CardContent>
            </Card>
          </aside>
        </main>
      </div>
    </div>
  );
}

