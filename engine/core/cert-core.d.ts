export interface CertFiles {
  root: string;
  dir: string;
  code: string;
  meta: any;
  dag: any;
  bank: any[];
  progress: any;
}

export declare class CoreError extends Error {
  code: string;
  constructor(code: string, message: string);
}

export declare function normCode(s: string): string;
export declare function nowIso(): string;
export declare function readJson(p: string): any;
export declare function writeJson(p: string, v: unknown): void;
export declare function writeJsonAtomic(p: string, v: unknown): void;
export declare function exists(p: string): boolean;
export declare function resolveCert(cwd: string, requested?: string): CertFiles;
export declare function loadCert(root: string, code: string): CertFiles;
export declare function domainWeights(meta: any): Record<string, number>;
export declare function isVerified(q: any): boolean;
export declare function computeReadiness(c: CertFiles): any;
export declare function saveProgress(c: CertFiles): void;
export declare function shuffle<T>(arr: T[]): T[];
export declare function selectQuestion(c: CertFiles, opts?: any): { q: any; it: any; due: boolean } | null;
export declare function pickCandidate(c: CertFiles, opts: any): { q: any; it: any; due: boolean } | null;
export declare function evaluateAnswer(q: any, selected: string[]): any;
export declare function gradeAnswer(c: CertFiles, q: any, opts: any): any;
export declare function appendStudyLog(c: CertFiles, line: string): void;
export declare function toCard(c: CertFiles, q: any): any;
export declare function resolveImages(q: any, opts?: { cert?: string; root?: string }): any[];
export declare function findDagNode(nodes: any[], id: string): any;
export declare function theorySection(c: CertFiles, anchor: string): string;
export declare function teachingCard(c: CertFiles, nodeId: string, reason?: string): any;
