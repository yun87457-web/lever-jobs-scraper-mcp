# n8n-nodes-rolesignal-lever-jobs

n8n community node for detecting Lever boards, querying US/EU open roles, teams, departments, locations, and hiring signals via RapidAPI.

This is an n8n community node with native AI Agent tool support (`usableAsTool: true`) powered by RapidAPI.

## Installation

### n8n Cloud / Verified Community Nodes

Search for **Lever Jobs & Hiring Signals (RoleSignal)** in the n8n nodes panel and click **Install**.

### Self-Hosted n8n

Go to **Settings → Community Nodes → Install** and enter `n8n-nodes-rolesignal-lever-jobs`.

## Credentials

1. Subscribe to [Lever Jobs & Hiring Signals (RoleSignal) on RapidAPI](https://rapidapi.com/HYunLe/api/lever-jobs-scraper-global-61k-us-eu-careers-api) (a free trial plan is available).
2. Copy your RapidAPI key from the RapidAPI dashboard.
3. In n8n, create a **Lever Jobs & Hiring Signals (RoleSignal) API** credential and paste your RapidAPI key.
4. Click **Save** — n8n verifies the key automatically against the live endpoint.

## Operations

| Operation | Endpoint | Description |
| :--- | :--- | :--- |
| **Detect Company Board** | `GET /detect` | Resolve a company domain or name to its lever board slug |
| **Get Departments** | `GET /departments` | List departments on a Lever board |
| **Get Locations** | `GET /locations` | List locations on a Lever board |
| **Get Teams** | `GET /teams` | List teams on a Lever board |
| **Screen Companies** | `POST /screen` | Batch summarize open roles across up to 10 lever companies |
| **Search Jobs** | `POST /jobs` | Fetch normalized lever jobs with salary, remote, and tech filters |

## Worked Examples

### Example 1: Detect Company Board (`palantir.com`)

Live API response (trimmed):

```json
{
  "input": "palantir.com",
  "companyName": "Palantir Technologies",
  "companyDomain": "palantir.com",
  "platform": "lever",
  "slug": "palantir",
  "boardRegion": "us",
  "boardUrl": "https://jobs.lever.co/palantir",
  "apiUrl": "https://api.lever.co/v0/postings/palantir?mode=json",
  "companyIndustry": "data analytics software industry",
  "companyTicker": "PLTR",
  "companyExchange": "Nasdaq",
  "companyEmployeeCount": 4429
}
```

### Example 2: Search Jobs (`palantir.com`)

Live API response (trimmed):

```json
{
  "count": 2,
  "items": [
    {
      "recordType": "job",
      "jobId": "lever:palantir:10dfc8bc-99ad-4ca2-ab76-853cb90a92c2",
      "nativeId": "10dfc8bc-99ad-4ca2-ab76-853cb90a92c2",
      "jobFingerprint": "f449ac99eeef8419",
      "ats": "lever",
      "companySlug": "palantir",
      "boardRegion": "us",
      "companyName": "Palantir Technologies",
      "companyDomain": "palantir.com",
      "companyIndustry": "data analytics software industry"
    }
  ]
}
```

Use n8n's **Split Out** node to iterate over individual records in `items`, `jobs`, `ads`, or `summaries`.

## Error Handling

- `401` / `403`: Verify your RapidAPI key and active subscription to Lever Jobs & Hiring Signals (RoleSignal).
- `429`: RapidAPI rate limit or monthly quota reached. Wait briefly or upgrade your plan.
- Enable **Continue On Fail** in node settings to emit `{ "error": "..." }` instead of halting the workflow.

## AI Agent Support

`usableAsTool: true` is enabled so n8n AI Agent nodes can call this node directly as a tool.

## Compatibility

- n8n Nodes API Version: `1` (`strict: true`)
- Node Name: `leverJobs` (`Lever Jobs & Hiring Signals (RoleSignal)`)
- Credential Name: `leverJobsApi` (`Lever Jobs & Hiring Signals (RoleSignal) API`)
- Source Repository: [yun87457-web/lever-jobs-scraper-mcp](https://github.com/yun87457-web/lever-jobs-scraper-mcp)

## License

MIT
