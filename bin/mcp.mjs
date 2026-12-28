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

const RO_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
};

// Verified against oci-api-gateway/openapi/lever.openapi-3.0.3.json.
const JOB_POSTING_SCHEMA = {
  type: "object",
  properties: {
    recordType: { type: "string" },
    status: { type: "string" },
    jobId: { type: "string" },
    nativeId: { type: "string" },
    requisitionId: { type: "string" },
    ats: { type: "string" },
    companySlug: { type: "string" },
    companyName: { type: "string" },
    companyDomain: { type: "string" },
    companyIndustry: { type: "string" },
    companyTicker: { type: "string" },
    companyExchange: { type: "string" },
    companyEmployeeCount: { type: "integer" },
    companyRevenueUsd: { type: "integer" },
    companyHqCountry: { type: "string" },
    companyIsPublic: { type: "boolean" },
    companyYcBatch: { type: "string" },
    companyLinkedInUrl: { type: "string" },
    companyWebsite: { type: "string" },
    boardRegion: { type: "string" },
    title: { type: "string" },
    department: { type: "string" },
    departments: { type: "array", items: { type: "string" } },
    normalizedDepartment: { type: "string" },
    team: { type: "string" },
    location: { type: "string" },
    locations: { type: "array", items: { type: "string" } },
    locationsText: { type: "string" },
    workplaceType: { type: "string" },
    isRemote: { type: "boolean" },
    employmentType: { type: "string" },
    seniority: { type: "string" },
    salaryMin: { type: "number" },
    salaryMax: { type: "number" },
    hourlyMin: { type: "number" },
    hourlyMax: { type: "number" },
    salaryCurrency: { type: "string" },
    salaryPeriod: { type: "string" },
    salaryAnnualMinUsd: { type: "number" },
    salaryAnnualMaxUsd: { type: "number" },
    salaryRaw: { type: "string" },
    salarySource: { type: "string" },
    hasEquity: { type: "boolean" },
    equityType: { type: "string" },
    hasBonus: { type: "boolean" },
    hasCommission: { type: "boolean" },
    techStack: { type: "array", items: { type: "string" } },
    benefitsSignals: { type: "array", items: { type: "string" } },
    countryCode: { type: "string" },
    region: { type: "string" },
    jobUrl: { type: "string" },
    applyUrl: { type: "string" },
    publishedAt: { type: "string" },
    updatedAt: { type: "string" },
    postedDaysAgo: { type: "integer" },
    freshnessStatus: { type: "string" },
    descriptionSnippet: { type: "string" },
    descriptionText: { type: "string" },
    descriptionHtml: { type: "string" },
    descriptionMarkdown: { type: "string" },
    applicationQuestions: { type: "array", items: { type: "object" } },
    fallbackAts: { type: "boolean" },
    scrapedAt: { type: "string" },
  },
};

const SUMMARY_SCHEMA = {
  type: "object",
  properties: {
    recordType: { type: "string" },
    companyName: { type: "string" },
    companyDomain: { type: "string" },
    companySlug: { type: "string" },
    ats: { type: "string" },
    boardUrl: { type: "string" },
    boardRegion: { type: "string" },
    status: { type: "string" },
    error: { type: "string" },
    totalOpenJobs: { type: "integer" },
    boardTotalJobs: { type: "integer" },
    isTruncated: { type: "boolean" },
    matchedJobs: { type: "integer" },
    freshJobs7d: { type: "integer" },
    freshJobs30d: { type: "integer" },
    remoteJobs: { type: "integer" },
    hybridJobs: { type: "integer" },
    onsiteJobs: { type: "integer" },
    unknownJobs: { type: "integer" },
    remoteSharePct: { type: "number" },
    departmentCounts: { type: "object" },
    seniorityCounts: { type: "object" },
    topTechStack: { type: "array", items: { type: "object" } },
    topTechNames: { type: "string" },
    topLocations: { type: "array", items: { type: "object" } },
    jobsWithSalary: { type: "integer" },
    salaryCoveragePct: { type: "number" },
    jobsWithEquity: { type: "integer" },
    medianSalaryMidUsd: { type: "number" },
    minSalaryUsd: { type: "number" },
    maxSalaryUsd: { type: "number" },
    companyIndustry: { type: "string" },
    companyTicker: { type: "string" },
    companyExchange: { type: "string" },
    companyEmployeeCount: { type: "integer" },
    companyRevenueUsd: { type: "integer" },
    companyIsPublic: { type: "boolean" },
    companyYcBatch: { type: "string" },
    companyWebsite: { type: "string" },
    linkedInUrl: { type: "string" },
    fallbackAts: { type: "boolean" },
    newestJobAt: { type: "string" },
    newestJobDaysAgo: { type: "integer" },
    hiringActivityStatus: { type: "string" },
    scrapedAt: { type: "string" },
  },
};

const STRUCTURE_ROW_SCHEMA = {
  type: "object",
  properties: {
    recordType: { type: "string" },
    ats: { type: "string" },
    companySlug: { type: "string" },
    companyName: { type: "string" },
    companyDomain: { type: "string" },
    boardRegion: { type: "string" },
    name: { type: "string" },
    department: { type: "string" },
    countryCode: { type: "string" },
    openJobsCount: { type: "integer" },
    remoteCount: { type: "integer" },
    salariedCount: { type: "integer" },
    scrapedAt: { type: "string" },
  },
};

const TOOLS = [
  {
    name: "search_lever_jobs",
    title: "Search Lever Jobs (Direct US/EU, Single-Job & Global Index)",
    description:
      "Search live US and EU Lever job postings by company name, domain, board slug, eu:{slug}, single jobIds ('zoox:<uuid>', 'eu:<slug>:<uuid>', or Lever job URL), or globally across 1,663 live-verified US+EU Lever boards (61K+ hydrated jobs, refreshed every 2h) via searchAllCompanies=true. Supports boardRegion ('all'|'us'|'eu'), dual-layer 7-interval USD salaries, equity/bonus/commission signals, /apply form questions (includeQuestions=true), teams/departments/locations structure modes, 89 YC startups, 1,000 official LinkedIn URLs, 20 SEC tickers, and Cross-ATS fallback (disable via leverOnly=true). Use search_lever_jobs when you need job postings, single-job UUID lookups, or board structure rows. Use resolve_lever_company instead when you only need to look up a company's live US/EU Lever board slug and metadata. Use get_lever_hiring_signals instead when you want 1-row-per-company hiring velocity, median USD pay, equity share, and tech stack summaries. Defaults: mode='jobs', boardRegion='all', maxItems=25 (no cursor pagination), includeQuestions=false, includeDescription=false, descriptionType='plain'. Requires APIFY_TOKEN at call time. Pricing: FREE ($0 creator fee; user pays Apify compute, ~$0.00006/batch run; filtered-out and closed_job rows cost $0). Returns MCP isError=true if APIFY_TOKEN is missing, tool name is unknown, or upstream returns HTTP errors/timeouts.",
    annotations: {
      title: "Search Lever Jobs (Direct US/EU, Single-Job & Global Index)",
      ...RO_ANNOTATIONS,
    },
    inputSchema: {
      type: "object",
      properties: {
        companies: { type: "array", items: { type: "string" }, description: "Company names, domains, slugs, eu:{slug}, or Lever US/EU URLs (e.g. ['Zoox', 'Match Group', 'Palantir', 'Veeva', 'eu:aavelabs'])." },
        companySlugs: { type: "array", items: { type: "string" }, description: "Explicit Lever board slugs (e.g. ['zoox', 'matchgroup', 'palantir', 'eu:aavelabs'])." },
        jobIds: { type: "array", items: { type: "string" }, description: "Single-job lookups ('zoox:<uuid>', 'eu:<slug>:<uuid>', or Lever US/EU job URL)." },
        mode: { type: "string", enum: ["jobs", "summary", "teams", "departments", "locations"], default: "jobs", description: "Output mode: job postings ('jobs'), company summaries ('summary'), or board structure rows ('teams'|'departments'|'locations')." },
        searchAllCompanies: { type: "boolean", default: false, description: "Search globally across all 1,663 indexed US & EU Lever boards (61K+ hydrated jobs)." },
        boardRegion: { type: "string", enum: ["all", "us", "eu"], default: "all", description: "Lever API hosting cluster ('us' = api.lever.co, 'eu' = api.eu.lever.co, 'all' = both)." },
        leverOnly: { type: "boolean", default: false, description: "Reject non-Lever Cross-ATS fallback companies with $0 charge." },
        titleKeywords: { type: "array", items: { type: "string" }, description: "Keywords matched against job title." },
        keywords: { type: "array", items: { type: "string" }, description: "General search keywords." },
        excludeKeywords: { type: "array", items: { type: "string" }, description: "Whole-word keywords to exclude." },
        descriptionSearch: { type: "array", items: { type: "string" }, description: "Keywords matched inside job descriptions." },
        locations: { type: "array", items: { type: "string" }, description: "Location filters to include." },
        excludeLocations: { type: "array", items: { type: "string" }, description: "Location filters to exclude." },
        excludeCompanies: { type: "array", items: { type: "string" }, description: "Company names or slugs to exclude." },
        remoteOnly: { type: "boolean", default: false, description: "Return only remote roles." },
        workplaceTypes: { type: "array", items: { type: "string" }, description: "Workplace type filters (e.g. remote, hybrid, onsite)." },
        employmentTypes: { type: "array", items: { type: "string" }, description: "Employment type filters." },
        commitments: { type: "array", items: { type: "string" }, description: "Lever commitment filters." },
        teams: { type: "array", items: { type: "string" }, description: "Lever team filters." },
        departments: { type: "array", items: { type: "string" }, description: "Department filters." },
        seniorities: { type: "array", items: { type: "string" }, description: "Seniority filters." },
        minSalaryUsd: { type: "integer", default: 0, description: "Minimum annualized USD salary filter." },
        maxSalaryUsd: { type: "integer", default: 0, description: "Maximum annualized USD salary filter." },
        hasEquity: { type: "boolean", default: false, description: "Return only roles mentioning equity compensation." },
        mustMentionTech: { type: "array", items: { type: "string" }, description: "Required tech stack signals." },
        postedAfter: { type: "string", description: "Filter jobs posted after this ISO date." },
        ycOnly: { type: "boolean", default: false, description: "Return only Y Combinator-backed employers." },
        publicOnly: { type: "boolean", default: false, description: "Return only publicly traded companies." },
        companyIndustry: { type: "array", items: { type: "string" }, description: "Industry filters." },
        includeQuestions: { type: "boolean", default: false, description: "Hydrate /apply application form questions post-filter." },
        includeDescription: { type: "boolean", default: false, description: "Include full job descriptions." },
        descriptionType: { type: "string", enum: ["plain", "html", "markdown", "both"], default: "plain", description: "Format of returned description content." },
        maxItems: { type: "integer", default: 25, minimum: 1, description: "Maximum items to return (no cursor pagination)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        count: { type: "integer" },
        items: { type: "array", items: JOB_POSTING_SCHEMA },
        summaries: { type: "array", items: SUMMARY_SCHEMA },
        teams: { type: "array", items: STRUCTURE_ROW_SCHEMA },
        departments: { type: "array", items: STRUCTURE_ROW_SCHEMA },
        locations: { type: "array", items: STRUCTURE_ROW_SCHEMA },
      },
    },
  },
  {
    name: "resolve_lever_company",
    title: "Resolve Lever Company Board & Metadata",
    description:
      "Resolve one company name, domain, slug, or career URL to its live US or EU Lever board slug, boardRegion, open job count, official website, LinkedIn URL, Y Combinator batch (89 YC companies), and SEC EDGAR ticker/exchange (20 public issuers), while identifying non-Lever ATS platforms automatically. Use resolve_lever_company when you need to confirm a company's Lever board slug, cluster, or firmographics before querying roles. Use search_lever_jobs instead to fetch actual job postings or board structures. Use get_lever_hiring_signals instead for hiring velocity, median pay, remote share, and top tech stack summaries. No pagination (single-company lookup). Requires APIFY_TOKEN at call time. Pricing: FREE ($0 creator fee; user pays Apify compute). Returns MCP isError=true if APIFY_TOKEN is missing or upstream fails.",
    annotations: {
      title: "Resolve Lever Company Board & Metadata",
      ...RO_ANNOTATIONS,
    },
    inputSchema: {
      type: "object",
      properties: {
        company: { type: "string", description: "Company name, domain, slug, or URL (e.g. 'Palantir', 'zoox.com', 'matchgroup', 'eu:aavelabs')." },
      },
      required: ["company"],
    },
    outputSchema: {
      type: "object",
      properties: {
        input: { type: "string" },
        companyName: { type: "string" },
        companyDomain: { type: "string" },
        platform: { type: "string" },
        slug: { type: "string" },
        boardUrl: { type: "string" },
        apiUrl: { type: "string" },
        boardRegion: { type: "string" },
        companyIndustry: { type: "string" },
        companyTicker: { type: "string" },
        companyExchange: { type: "string" },
        companyEmployeeCount: { type: "integer" },
        companyRevenueUsd: { type: "integer" },
        companyHqCountry: { type: "string" },
        companyIsPublic: { type: "boolean" },
        companyYcBatch: { type: "string" },
        companyLinkedInUrl: { type: "string" },
        companyWebsite: { type: "string" },
        companyDescription: { type: "string" },
        detectedVia: { type: "string" },
        jobCountHint: { type: "integer" },
        boardTotalJobs: { type: "integer" },
        detected: { type: "boolean" },
        latencyMs: { type: "integer" },
        error: { type: "string" },
      },
    },
  },
  {
    name: "get_lever_hiring_signals",
    title: "Get Lever Company Hiring Signals",
    description:
      "Generate 1-row-per-company hiring-signal summaries for 1-50 Lever employers (or globally across 1,663 US+EU Lever boards via searchAllCompanies=true): live open role counts, boardRegion, 7d/30d velocity, remote/hybrid share %, median USD salary, equity share, top JD tech stack, official LinkedIn URL, YC batch, and SEC firmographics. Use get_lever_hiring_signals when you want aggregated employer-level hiring metrics. Use search_lever_jobs instead when you need individual job postings or /teams, /departments, /locations breakdowns. Use resolve_lever_company instead when you only need a single company's board slug and metadata. Defaults: searchAllCompanies=false, boardRegion='all', maxItems=25 (no cursor pagination). Requires APIFY_TOKEN at call time. Pricing: FREE ($0 creator fee; user pays Apify compute, ~$0.00006/batch run). Returns MCP isError=true if APIFY_TOKEN is missing or upstream fails.",
    annotations: {
      title: "Get Lever Company Hiring Signals",
      ...RO_ANNOTATIONS,
    },
    inputSchema: {
      type: "object",
      properties: {
        companies: { type: "array", items: { type: "string" }, description: "Company names, domains, slugs, or Lever URLs." },
        searchAllCompanies: { type: "boolean", default: false, description: "Aggregate across all 1,663 indexed US+EU Lever boards." },
        boardRegion: { type: "string", enum: ["all", "us", "eu"], default: "all", description: "Lever API hosting cluster filter." },
        ycOnly: { type: "boolean", default: false, description: "Return only Y Combinator-backed employers." },
        publicOnly: { type: "boolean", default: false, description: "Return only publicly traded companies." },
        companyIndustry: { type: "array", items: { type: "string" }, description: "Industry filters." },
        locations: { type: "array", items: { type: "string" }, description: "Location filters." },
        mustMentionTech: { type: "array", items: { type: "string" }, description: "Required tech stack signals." },
        minSalaryUsd: { type: "integer", default: 0, description: "Minimum annualized USD salary filter." },
        hasEquity: { type: "boolean", default: false, description: "Filter to companies with roles mentioning equity." },
        maxItems: { type: "integer", default: 25, minimum: 1, description: "Maximum company summaries to return (no cursor pagination)." },
      },
    },
    outputSchema: {
      type: "object",
      properties: {
        count: { type: "integer" },
        summaries: { type: "array", items: SUMMARY_SCHEMA },
      },
    },
  },
];

function ensureStructuredContent(obj) {
  const res = obj?.result;
  if (!res || res.isError || res.structuredContent !== undefined || !Array.isArray(res.content)) {
    return obj;
  }
  const txt = res.content.find((c) => c?.type === "text" && typeof c.text === "string")?.text;
  if (!txt) return obj;
  try {
    const parsed = JSON.parse(txt);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      res.structuredContent = parsed;
    }
  } catch {}
  return obj;
}

function writeMsg(msg) {
  process.stdout.write(JSON.stringify(ensureStructuredContent(msg)) + "\n");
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
    const requested = typeof params?.protocolVersion === "string" ? params.protocolVersion : "2025-03-26";
    const protocolVersion = requested === "2025-06-18" ? "2025-06-18" : "2025-03-26";
    return writeMsg({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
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

  // Always answer tools/list locally so inspectors pass with placeholder tokens and receive full schemas.
  if (method === "tools/list") {
    if (!hasId) return;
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
