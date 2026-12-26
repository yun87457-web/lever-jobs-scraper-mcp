#!/usr/bin/env node
/**
 * Lever Jobs Scraper & Global US+EU Careers MCP Server (Zero-Dependency Node.js 18+ stdio Bridge)
 *
 * Run locally via:
 *   npx -y lever-jobs-scraper-mcp
 *
 * Authentication:
 *   - APIFY_TOKEN (Apify Standby Streamable HTTP MCP backend — free Apify accounts include $5/mo credit)
 */
import readline from "node:readline";

const SERVER_NAME = "lever-jobs-scraper-mcp";
const SERVER_VERSION = "2.0.0";
const APIFY_MCP_URL =
  process.env.MCP_ENDPOINT_OVERRIDE ||
  "https://spiky-closet--lever-jobs-scraper.apify.actor/mcp";
const APIFY_URL = "https://apify.com/spiky_closet/lever-jobs-scraper";
const FETCH_TIMEOUT_MS = 65000;

const TOOLS = [
  {
    name: "search_lever_jobs",
    description:
      "Search live US & EU Lever job postings by company name, domain, board slug, eu:{slug}, single jobIds ('zoox:<uuid>', 'eu:<slug>:<uuid>', or Lever job URL), or globally across 1,663 live-verified US+EU Lever boards (61K+ hydrated jobs, refreshed every 2h) via searchAllCompanies=true. Supports boardRegion ('all'|'us'|'eu'), dual-layer 7-interval USD salaries + Palantir JD recovery, equity/bonus/commission signals, /apply form questions (includeQuestions=true), /teams, /departments & /locations structures, 89 YC startups, 1,000 official LinkedIn URLs, 20 SEC tickers, and Cross-ATS fallback.",
    annotations: {
      title: "Search Lever Jobs (Direct US/EU, Single-Job & Global Index)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      properties: {
        companies: { type: "array", items: { type: "string" }, description: "Company names, domains, slugs, eu:{slug}, or Lever US/EU URLs (e.g. ['Zoox', 'Match Group', 'Palantir', 'Veeva', 'eu:aavelabs'])." },
        companySlugs: { type: "array", items: { type: "string" }, description: "Explicit Lever board slugs (e.g. ['zoox', 'matchgroup', 'palantir', 'eu:aavelabs'])." },
        jobIds: { type: "array", items: { type: "string" }, description: "Single-job lookups ('zoox:<uuid>', 'eu:<slug>:<uuid>', or Lever US/EU job URL)." },
        mode: { type: "string", enum: ["jobs", "summary", "teams", "departments", "locations"], default: "jobs" },
        searchAllCompanies: { type: "boolean", default: false, description: "Search globally across all 1,663 indexed US & EU Lever boards (61K+ hydrated jobs)." },
        boardRegion: { type: "string", enum: ["all", "us", "eu"], default: "all", description: "Lever API hosting cluster ('us' = api.lever.co, 'eu' = api.eu.lever.co, 'all' = both)." },
        leverOnly: { type: "boolean", default: false, description: "Reject non-Lever Cross-ATS fallback companies with $0 charge." },
        titleKeywords: { type: "array", items: { type: "string" } },
        keywords: { type: "array", items: { type: "string" } },
        excludeKeywords: { type: "array", items: { type: "string" } },
        descriptionSearch: { type: "array", items: { type: "string" } },
        locations: { type: "array", items: { type: "string" } },
        excludeLocations: { type: "array", items: { type: "string" } },
        excludeCompanies: { type: "array", items: { type: "string" } },
        remoteOnly: { type: "boolean", default: false },
        workplaceTypes: { type: "array", items: { type: "string" } },
        employmentTypes: { type: "array", items: { type: "string" } },
        commitments: { type: "array", items: { type: "string" } },
        teams: { type: "array", items: { type: "string" } },
        departments: { type: "array", items: { type: "string" } },
        seniorities: { type: "array", items: { type: "string" } },
        minSalaryUsd: { type: "integer", default: 0 },
        maxSalaryUsd: { type: "integer", default: 0 },
        hasEquity: { type: "boolean", default: false },
        mustMentionTech: { type: "array", items: { type: "string" } },
        postedAfter: { type: "string" },
        ycOnly: { type: "boolean", default: false },
        publicOnly: { type: "boolean", default: false },
        companyIndustry: { type: "array", items: { type: "string" } },
        includeQuestions: { type: "boolean", default: false },
        includeDescription: { type: "boolean", default: false },
        descriptionType: { type: "string", enum: ["plain", "html", "markdown", "both"], default: "plain" },
        maxItems: { type: "integer", default: 25 },
      },
    },
  },
  {
    name: "resolve_lever_company",
    description:
      "Resolve any company name, domain, slug, or career URL to its live US or EU Lever board slug, boardRegion, open job count, official website, LinkedIn URL, Y Combinator batch (89 YC companies), and SEC EDGAR ticker/exchange (20 public issuers). Identifies non-Lever ATS platforms automatically.",
    annotations: {
      title: "Resolve Lever Company Board & Metadata",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      properties: {
        company: { type: "string", description: "Company name, domain, slug, or URL (e.g. 'Palantir', 'zoox.com', 'matchgroup', 'eu:aavelabs')." },
      },
      required: ["company"],
    },
  },
  {
    name: "get_lever_hiring_signals",
    description:
      "Generate 1-row-per-company hiring-signal summaries for 1-50 Lever employers (or globally across 1,663 US+EU Lever boards via searchAllCompanies=true): live open role counts, boardRegion, 7d/30d velocity, remote/hybrid share %, median USD salary, equity share, top JD tech stack, official LinkedIn URL, YC batch, and SEC firmographics.",
    annotations: {
      title: "Get Lever Company Hiring Signals",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      properties: {
        companies: { type: "array", items: { type: "string" } },
        searchAllCompanies: { type: "boolean", default: false },
        boardRegion: { type: "string", enum: ["all", "us", "eu"], default: "all" },
        ycOnly: { type: "boolean", default: false },
        publicOnly: { type: "boolean", default: false },
        companyIndustry: { type: "array", items: { type: "string" } },
        locations: { type: "array", items: { type: "string" } },
        mustMentionTech: { type: "array", items: { type: "string" } },
        minSalaryUsd: { type: "integer", default: 0 },
        hasEquity: { type: "boolean", default: false },
        maxItems: { type: "integer", default: 25 },
      },
    },
  },
];

function writeMsg(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function proxyApifyMcp(payload, token) {
  const res = await fetch(APIFY_MCP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Apify MCP HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("text/event-stream")) {
    const lines = text.split(/\r?\n/).filter((l) => l.startsWith("data:"));
    for (let i = lines.length - 1; i >= 0; i--) {
      const raw = lines[i].slice(5).trim();
      if (raw && raw !== "[DONE]") {
        try {
          return JSON.parse(raw);
        } catch {}
      }
    }
    throw new Error("Empty SSE response from Apify MCP endpoint");
  }
  return JSON.parse(text);
}

async function handleRequest(msg) {
  const { id, method, params } = msg;
  const hasId = id !== undefined && id !== null;

  if (method === "initialize") {
    if (!hasId) return;
    return writeMsg({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params?.protocolVersion || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
      },
    });
  }

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return;
  }

  if (method === "ping") {
    if (!hasId) return;
    return writeMsg({ jsonrpc: "2.0", id, result: {} });
  }

  if (method === "tools/list") {
    if (!hasId) return;
    const apifyToken = process.env.APIFY_TOKEN;
    if (apifyToken) {
      try {
        const remote = await proxyApifyMcp(
          { jsonrpc: "2.0", id, method: "tools/list", params: params || {} },
          apifyToken
        );
        if (remote?.result?.tools) {
          return writeMsg({ jsonrpc: "2.0", id, result: remote.result });
        }
      } catch (err) {
        process.stderr.write(`[mcp] fallback to local schema: ${err.message}\n`);
      }
    }
    return writeMsg({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
  }

  if (method === "tools/call") {
    if (!hasId) return;
    const toolName = params?.name;
    const apifyToken = process.env.APIFY_TOKEN;
    if (!TOOLS.some((t) => t.name === toolName)) {
      return writeMsg({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: `Unknown tool: ${toolName}. Available tools: ${TOOLS.map((t) => t.name).join(", ")}` }],
        },
      });
    }
    if (!apifyToken) {
      return writeMsg({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{
            type: "text",
            text: `Set APIFY_TOKEN to call live Lever Jobs Scraper tools (${APIFY_URL}). Free Apify accounts include $5/month credit (up to 5,000 jobs/month free with $0 start fee).`,
          }],
        },
      });
    }
    try {
      const remote = await proxyApifyMcp(
        { jsonrpc: "2.0", id, method: "tools/call", params },
        apifyToken
      );
      if (remote?.result !== undefined) {
        return writeMsg({ jsonrpc: "2.0", id, result: remote.result });
      }
      if (remote?.error !== undefined) {
        return writeMsg({ jsonrpc: "2.0", id, error: remote.error });
      }
      return writeMsg({
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: "Unexpected empty MCP response" }] },
      });
    } catch (err) {
      return writeMsg({
        jsonrpc: "2.0",
        id,
        result: { isError: true, content: [{ type: "text", text: `Error calling ${toolName}: ${err.message}` }] },
      });
    }
  }

  if (hasId) {
    writeMsg({
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const msg = JSON.parse(trimmed);
    handleRequest(msg).catch((err) => {
      process.stderr.write(`[mcp] unhandled error: ${err.message}\n`);
    });
  } catch (err) {
    process.stderr.write(`[mcp] JSON parse error: ${err.message}\n`);
  }
});
