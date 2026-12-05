import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const args = process.argv.slice(2);
const portFlagIdx = args.findIndex((a) => a === "-p" || a === "--port");
const portEq = args.find((a) => a.startsWith("--port="));
const explicitPort =
  portFlagIdx >= 0 ? args[portFlagIdx + 1] : portEq ? portEq.slice("--port=".length) : process.env.PORT;
const port = Number(explicitPort || 3000);

function isPortOpen(p) {
  return new Promise((resolve) => {
    const sock = net.createConnection({ port: p, host: "127.0.0.1" });
    sock.once("connect", () => {
      sock.destroy();
      resolve(true);
    });
    sock.once("error", () => {
      sock.destroy();
      resolve(false);
    });
  });
}

function listeningPids(p) {
  try {
    const out = execFileSync("lsof", ["-nP", `-iTCP:${p}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8" });
    return out
      .split(/\s+/)
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);
  } catch {
    return [];
  }
}

function processInfo(pid) {
  try {
    const cmd = execFileSync("ps", ["-p", String(pid), "-o", "command="], { encoding: "utf8" }).trim();
    const cwdOut = execFileSync("lsof", ["-a", "-p", String(pid), "-d", "cwd", "-Fn"], { encoding: "utf8" });
    const cwdLine = cwdOut.split("\n").find((l) => l.startsWith("n"));
    const cwd = cwdLine ? cwdLine.slice(1).trim() : "";
    return { cmd, cwd };
  } catch {
    return { cmd: "", cwd: "" };
  }
}

async function waitForPortClose(p, timeoutMs = 3000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (!(await isPortOpen(p))) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return !(await isPortOpen(p));
}

if (await isPortOpen(port)) {
  const pids = listeningPids(port);
  const projectRoot = process.cwd();
  const isOurs =
    !explicitPort &&
    pids.length > 0 &&
    pids.every((pid) => {
      const { cmd, cwd } = processInfo(pid);
      return (cmd.includes("next-server") || cmd.includes("next")) && (cwd === projectRoot || cmd.includes(projectRoot));
    });

  if (isOurs) {
    console.log(`\n[keshora] Stopping existing dev server on http://localhost:${port} (PID ${pids.join(", ")})…`);
    for (const pid of pids) {
      try {
        process.kill(pid, "SIGTERM");
      } catch {}
    }
    if (!(await waitForPortClose(port, 3000))) {
      for (const pid of pids) {
        try {
          process.kill(pid, "SIGKILL");
        } catch {}
      }
      await waitForPortClose(port, 1500);
    }
    fs.rmSync(path.join(projectRoot, ".next"), { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
  } else {
    console.error(`\n[keshora] Port ${port} is already in use by another process (${pids.join(", ") || "unknown"}).`);
    console.error(`[keshora] Stop that process or run an isolated instance with: PORT=3001 npm run dev\n`);
    process.exit(1);
  }
}

const distDir = process.env.NEXT_DIST_DIR || (port === 3000 ? ".next" : `.next-dev-${port}`);
const nextBin = path.join(process.cwd(), "node_modules", ".bin", "next");
const child = spawn(nextBin, ["dev", ...args], {
  stdio: "inherit",
  env: { ...process.env, PORT: String(port), NEXT_DIST_DIR: distDir },
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => child.kill(sig));
}

child.on("exit", (code, sig) => {
  if (sig) process.kill(process.pid, sig);
  process.exit(code ?? 0);
});
