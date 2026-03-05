type ProgressStatus = "idle" | "running" | "done" | "error";

type ProgressSnapshot = {
    status: ProgressStatus;
    phase: string | null;
    percent: number;
    etaSeconds: number | null;
    totalStrings: number | null;
    startedAt: number | null;
    finishedAt: number | null;
    translationSeconds: number | null;
    verificationSeconds: number | null;
    error: string | null;
};

const progress: ProgressSnapshot = {
    status: "idle",
    phase: null,
    percent: 0,
    etaSeconds: null,
    totalStrings: null,
    startedAt: null,
    finishedAt: null,
    translationSeconds: null,
    verificationSeconds: null,
    error: null,
};

export function startJob(totalStrings: number): void {
    progress.status = "running";
    progress.phase = "Starting";
    progress.percent = 0;
    progress.etaSeconds = null;
    progress.totalStrings = totalStrings;
    progress.startedAt = Date.now();
    progress.finishedAt = null;
    progress.translationSeconds = null;
    progress.verificationSeconds = null;
    progress.error = null;
}

export function setPhase(
    phase: string,
    percent: number,
    etaSeconds: number | null,
): void {
    progress.phase = phase;
    progress.percent = Math.max(0, Math.min(100, Math.round(percent)));
    progress.etaSeconds = etaSeconds;
}

export function setTiming(stage: "translation" | "verification", seconds: number): void {
    if (stage === "translation") {
        progress.translationSeconds = seconds;
    } else {
        progress.verificationSeconds = seconds;
    }
}

export function setDone(): void {
    progress.status = "done";
    progress.phase = "Completed";
    progress.percent = 100;
    progress.etaSeconds = 0;
    progress.finishedAt = Date.now();
}

export function setError(message: string): void {
    progress.status = "error";
    progress.error = message;
    progress.finishedAt = Date.now();
}

export function getProgress(): ProgressSnapshot {
    return { ...progress };
}
