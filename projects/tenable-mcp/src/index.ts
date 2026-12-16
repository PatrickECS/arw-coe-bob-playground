#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import fetch from "node-fetch";

// ---------------------------------------------------------------------------
// Tenable Cloud API client
// ---------------------------------------------------------------------------

const TENABLE_BASE_URL = "https://cloud.tenable.com";

type TenableFetchOpts = {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

function apiHeaders() {
  const accessKey = process.env.TENABLE_ACCESS_KEY;
  const secretKey = process.env.TENABLE_SECRET_KEY;
  if (!accessKey || !secretKey) {
    throw new Error(
      "TENABLE_ACCESS_KEY and TENABLE_SECRET_KEY environment variables are required"
    );
  }
  return {
    "X-ApiKeys": `accessKey=${accessKey}; secretKey=${secretKey}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

async function tenableRequest(
  path: string,
  opts: TenableFetchOpts = {}
) {
  const url = `${TENABLE_BASE_URL}${path}`;
  const headers = { ...apiHeaders(), ...(opts.headers || {}) };
  const res = await fetch(url, {
    method: opts.method,
    headers,
    body: opts.body,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Tenable API ${res.status}: ${body}`);
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// MCP Server
// ---------------------------------------------------------------------------

const server = new McpServer({
  name: "tenable-mcp",
  version: "0.1.0",
});

// --- Tools: Assets ----------------------------------------------------------

server.registerTool(
  "tenable_list_assets",
  {
    description:
      "List cloud assets from Tenable Cloud. Supports optional filtering and pagination.",
    inputSchema: z.object({
      limit: z
        .number()
        .optional()
        .default(50)
        .describe("Maximum number of assets to return (default 50)."),
      offset: z
        .number()
        .optional()
        .default(0)
        .describe("Offset for pagination (default 0)."),
    }),
  },
  async ({ limit, offset }: { limit?: number; offset?: number }) => {
    try {
      const data = await tenableRequest(
        `/api/v3/assets?limit=${limit}&offset=${offset}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to list assets: ${
              error instanceof Error ? error.message : String(error)
            }`,
          },
        ],
        isError: true,
      };
    }
  }
);

server.registerTool(
  "tenable_get_asset",
  {
    description: "Get details for a single Tenable Cloud asset by its ID.",
    inputSchema: z.object({
      asset_id: z.string().describe("The asset ID to look up."),
    }),
  },
  async ({ asset_id }: { asset_id: string }) => {
    try {
      const data = await tenableRequest(`/api/v3/assets/${asset_id}`);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to get asset ${asset_id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          },
        ],
        isError: true,
      };
    }
  }
);

// --- Tools: Scans -----------------------------------------------------------

server.registerTool(
  "tenable_list_scans",
  {
    description: "List scans from Tenable Cloud.",
    inputSchema: z.object({
      limit: z
        .number()
        .optional()
        .default(50)
        .describe("Maximum number of scans to return (default 50)."),
      offset: z
        .number()
        .optional()
        .default(0)
        .describe("Offset for pagination (default 0)."),
    }),
  },
  async ({ limit, offset }: { limit?: number; offset?: number }) => {
    try {
      const data = await tenableRequest(
        `/api/v3/scans?limit=${limit}&offset=${offset}`
      );
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to list scans: ${
              error instanceof Error ? error.message : String(error)
            }`,
          },
        ],
        isError: true,
      };
    }
  }
);

server.registerTool(
  "tenable_get_scan",
  {
    description: "Get details for a single Tenable Cloud scan by its ID.",
    inputSchema: z.object({
      scan_id: z.string().describe("The scan ID to look up."),
    }),
  },
  async ({ scan_id }: { scan_id: string }) => {
    try {
      const data = await tenableRequest(`/api/v3/scans/${scan_id}`);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to get scan ${scan_id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          },
        ],
        isError: true,
      };
    }
  }
);

server.registerTool(
  "tenable_launch_scan",
  {
    description: "Launch a new scan in Tenable Cloud.",
    inputSchema: z.object({
      name: z.string().describe("Name of the scan to launch."),
      targets: z
        .string()
        .describe("Comma-separated list of target hosts or CIDR ranges to scan."),
      template_id: z
        .string()
        .optional()
        .describe(
          "Optional scan template ID. If omitted, Tenable uses the default template."
        ),
    }),
  },
  async ({
    name,
    targets,
    template_id,
  }: { name: string; targets: string; template_id?: string }) => {
    try {
      const body: Record<string, unknown> = { name, targets };
      if (template_id) body.template_id = template_id;
      const data = await tenableRequest("/api/v3/scans", {
        method: "POST",
        body: JSON.stringify(body),
      });
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to launch scan: ${
              error instanceof Error ? error.message : String(error)
            }`,
          },
        ],
        isError: true,
      };
    }
  }
);

// --- Tools: Issues ----------------------------------------------------------

server.registerTool(
  "tenable_list_issues",
  {
    description:
      "List issues (vulnerabilities) from Tenable Cloud. Supports filtering by asset, state, severity, and pagination.",
    inputSchema: z.object({
      limit: z
        .number()
        .optional()
        .default(50)
        .describe("Maximum number of issues to return (default 50)."),
      offset: z
        .number()
        .optional()
        .default(0)
        .describe("Offset for pagination (default 0)."),
      asset_id: z
        .string()
        .optional()
        .describe("Filter issues by asset ID."),
      state: z
        .string()
        .optional()
        .describe("Filter by issue state (e.g. 'open', 'closed', 'reopened')."),
      severity: z
        .string()
        .optional()
        .describe("Filter by severity (e.g. 'critical', 'high', 'medium', 'low', 'info')."),
    }),
  },
  async ({
    limit,
    offset,
    asset_id,
    state,
    severity,
  }: {
    limit?: number;
    offset?: number;
    asset_id?: string;
    state?: string;
    severity?: string;
  }) => {
    try {
      const params = new URLSearchParams({
        limit: String(limit ?? 50),
        offset: String(offset ?? 0),
      });
      if (asset_id) params.set("asset_id", asset_id);
      if (state) params.set("state", state);
      if (severity) params.set("severity", severity);
      const data = await tenableRequest(`/api/v3/issues?${params.toString()}`);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to list issues: ${
              error instanceof Error ? error.message : String(error)
            }`,
          },
        ],
        isError: true,
      };
    }
  }
);

server.registerTool(
  "tenable_get_issue",
  {
    description: "Get details for a single Tenable Cloud issue by its ID.",
    inputSchema: z.object({
      issue_id: z.string().describe("The issue ID to look up."),
    }),
  },
  async ({ issue_id }: { issue_id: string }) => {
    try {
      const data = await tenableRequest(`/api/v3/issues/${issue_id}`);
      return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to get issue ${issue_id}: ${
              error instanceof Error ? error.message : String(error)
            }`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ---------------------------------------------------------------------------
// Start the server on stdio
// ---------------------------------------------------------------------------

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("tenable-mcp running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
