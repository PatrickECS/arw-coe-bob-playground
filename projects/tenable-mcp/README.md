# Tenable Cloud MCP Server

MCP server for **Tenable Cloud (cloud.tenable.com)** on Windows. Exposes tools for listing and querying cloud assets, scans, and issues (vulnerabilities) from Tenable Cloud.

## Contents

- `package.json` — project metadata and scripts
- `tsconfig.json` — TypeScript compiler configuration
- `src/index.ts` — MCP server implementation (stdio transport)
- `README.md` — this file

## Prerequisites (Windows)

- [Node.js](https://nodejs.org/) 18 or later
- A Tenable Cloud account with API keys (Access Key + Secret Key)

## Setup

Open PowerShell or Command Prompt in this folder:

```powershell
cd projects/tenable-mcp
npm install
npm run build
```

## Tenable Cloud API Keys

This server requires two environment variables:

- `TENABLE_ACCESS_KEY` — your Tenable Cloud access key
- `TENABLE_SECRET_KEY` — your Tenable Cloud secret key

Generate them in Tenable Cloud: **Settings → My Account → API Keys** (or the API keys section of your Tenable Cloud organization).

Set them in your shell before running the server (PowerShell):

```powershell
$env:TENABLE_ACCESS_KEY = "your-access-key"
$env:TENABLE_SECRET_KEY = "your-secret-key"
```

Or in Command Prompt:

```cmd
set TENABLE_ACCESS_KEY=your-access-key
set TENABLE_SECRET_KEY=your-secret-key
```

## Register in Bob (mcp.json)

Add the server to your Bob MCP configuration (`mcp.json`). Use the absolute path to `build/index.js` on your Windows machine:

```json
{
  "mcpServers": {
    "tenable-mcp": {
      "command": "node",
      "args": ["C:\\Users\\<you>\\repos\\bob\\projects\\tenable-mcp\\build\\index.js"],
      "env": {
        "TENABLE_ACCESS_KEY": "${env:TENABLE_ACCESS_KEY}",
        "TENABLE_SECRET_KEY": "${env:TENABLE_SECRET_KEY}"
      }
    }
  }
}
```

Bob hot-reloads on save. Confirm `tenable-mcp` appears as connected in Bob's MCP panel.

## Available Tools

Once connected, you can ask Bob to:

- **List assets** — `List Tenable Cloud assets` → `tenable_list_assets`
- **Get an asset** — `Get Tenable asset <id>` → `tenable_get_asset`
- **List scans** — `List Tenable scans` → `tenable_list_scans`
- **Get a scan** — `Get Tenable scan <id>` → `tenable_get_scan`
- **Launch a scan** — `Launch Tenable scan "name" targeting 10.0.0.0/24` → `tenable_launch_scan`
- **List issues** — `List Tenable issues` → `tenable_list_issues` (filter by asset, state, severity)
- **Get an issue** — `Get Tenable issue <id>` → `tenable_get_issue`

## Build

```powershell
npm run build
```

This compiles `src/index.ts` to `build/index.js` and marks it executable.

## License

MIT
