export declare const CERT_SCRIPTS: string[];
export declare function runCertScript(opts: {
  root: string;
  packageRoot: string;
  script: string;
  cert?: string;
  args?: string[];
}): Promise<{ ok: boolean; code: number | null; stdout: string; stderr: string; command: string }>;
