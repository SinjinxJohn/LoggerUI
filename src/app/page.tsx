"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileUp, Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export default function Home() {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const [file, setFile] = React.useState<File | null>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const DEBUG = process.env.NEXT_PUBLIC_DEBUG_ANALYZE === "1";

  function onPickFile(f: File | null) {
    setError(null);
    setFile(f);
  }

  async function onAnalyze() {
    if (!file) {
      setError("Please choose a log file to analyze.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      // We keep the file info locally for UX; the dashboard uses mock analysis for now.
      sessionStorage.setItem(
        "uploadedFile",
        JSON.stringify({ name: file.name, size: file.size, type: file.type }),
      );
    } catch {
      // ignore (private mode / disabled storage)
    }

    try {
      if (DEBUG) {
        // eslint-disable-next-line no-console
        console.log("[analyze] starting", { name: file.name, size: file.size, type: file.type });
        // Pause on click so you can step through fetch/response parsing in DevTools.
        // (Enable by setting NEXT_PUBLIC_DEBUG_ANALYZE=1)
        // eslint-disable-next-line no-debugger
        debugger;
      }

      const form = new FormData();
      form.append("logfile", file);

      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 45_000);

      const res = await fetch("https://ai-log-analyzer-4dz0.onrender.com/api/v1/analyze-file", {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
      window.clearTimeout(timeout);

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(text || `Analyze failed (${res.status})`);
      }

      const text = await res.text();
      if (DEBUG) {
        // eslint-disable-next-line no-console
        console.log("[analyze] response", { status: res.status, textPreview: text.slice(0, 600) });
      }

      const json = (text ? JSON.parse(text) : null) as unknown;
      try {
        sessionStorage.setItem("analysisResult", JSON.stringify(json));
      } catch {
        // ignore
      }

      setIsAnalyzing(false);
      router.push("/dashboard");
    } catch (e) {
      const message =
        e instanceof DOMException && e.name === "AbortError"
          ? "Analyze request timed out (45s). Check Network tab / backend logs."
          : e instanceof Error
            ? e.message
            : "Failed to analyze file.";
      setError(message);
      setIsAnalyzing(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-12">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="size-5" />
            </div>
            <div>
              <div className="text-sm text-muted-foreground">AI Log Analyzer</div>
              <div className="text-lg font-semibold leading-tight">Upload & analyze logs</div>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => document.documentElement.classList.toggle("dark")}
          >
            Toggle theme
          </Button>
        </header>

        <main className="flex flex-1 items-center justify-center py-10">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle>Analyze a log file</CardTitle>
              <CardDescription>
                Upload any log file (mock analysis for now) and we’ll take you to the dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div
                className={cn(
                  "group relative rounded-xl border border-dashed p-8 transition-colors",
                  isDragging ? "border-ring bg-accent/50" : "border-border",
                )}
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                  const dropped = e.dataTransfer.files?.[0];
                  onPickFile(dropped ?? null);
                }}
              >
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground">
                    <FileUp className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="font-medium">
                      Drag & drop your log file, or{" "}
                      <button
                        type="button"
                        className="text-primary underline underline-offset-4"
                        onClick={() => inputRef.current?.click()}
                      >
                        browse
                      </button>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Supported: .log
                    </div>
                  </div>
                </div>

                <Input
                  ref={inputRef}
                  type="file"
                  className="sr-only"
                  onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <div className="text-sm font-medium">Selected file</div>
                <div className="rounded-lg border bg-card p-3 text-sm">
                  {file ? (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate font-medium">{file.name}</div>
                        <div className="text-muted-foreground">
                          {(file.size / 1024).toFixed(1)} KB
                        </div>
                      </div>
                      <Button variant="ghost" onClick={() => onPickFile(null)}>
                        Clear
                      </Button>
                    </div>
                  ) : (
                    <div className="text-muted-foreground">No file selected</div>
                  )}
                </div>
                {error ? <div className="text-sm text-destructive">{error}</div> : null}
              </div>

              <div className="flex items-center justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => inputRef.current?.click()}
                  disabled={isAnalyzing}
                >
                  Choose file
                </Button>
                <Button onClick={onAnalyze} disabled={isAnalyzing || !file}>
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="animate-spin" />
                      Analyzing…
                    </>
                  ) : (
                    "Analyze & open dashboard"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
