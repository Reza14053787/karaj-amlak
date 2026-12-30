export interface Env {
  DB: D1Database;
  INGEST_TOKEN?: string;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization"
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "karaj-amlak-api" });
    }

    if (url.pathname === "/api/sources") {
      return json([
        "دیوار", "شیپور", "کیلید", "دلتا", "بالکن",
        "آقای ملک", "سه سوت", "ایملک", "ملکانا", "کاشانی"
      ]);
    }

    if (url.pathname === "/api/listings" && request.method === "GET") {
      const clauses: string[] = [];
      const values: (string | number)[] = [];

      const filters: [string, string, boolean?][] = [
        ["source", "source"],
        ["neighborhood", "neighborhood"],
        ["propertyType", "property_type"],
        ["transactionType", "transaction_type"]
      ];

      for (const [param, column] of filters) {
        const value = url.searchParams.get(param);
        if (value) {
          clauses.push(`${column} = ?`);
          values.push(value);
        }
      }

      const numericFilters: [string, string, string][] = [
        ["minPrice", "price", ">="], ["maxPrice", "price", "<="],
        ["minArea", "area", ">="], ["maxArea", "area", "<="]
      ];

      for (const [param, column, op] of numericFilters) {
        const raw = url.searchParams.get(param);
        if (raw !== null && raw !== "" && Number.isFinite(Number(raw))) {
          clauses.push(`${column} ${op} ?`);
          values.push(Number(raw));
        }
      }

      const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
      const limitRaw = Number(url.searchParams.get("limit") || 100);
      const limit = Math.min(Math.max(limitRaw, 1), 500);

      const result = await env.DB.prepare(
        `SELECT * FROM listings ${where} ORDER BY first_seen_at DESC LIMIT ${limit}`
      ).bind(...values).all();

      return json({ results: result.results, count: result.results.length });
    }

    if (url.pathname === "/api/listings" && request.method === "POST") {
      if (!env.INGEST_TOKEN ||
          request.headers.get("Authorization") !== `Bearer ${env.INGEST_TOKEN}`) {
        return json({ error: "Unauthorized" }, 401);
      }

      let body: Record<string, unknown>;
      try {
        body = await request.json() as Record<string, unknown>;
      } catch {
        return json({ error: "Invalid JSON" }, 400);
      }

      if (typeof body.source !== "string" || typeof body.title !== "string") {
        return json({ error: "source and title are required" }, 400);
      }

      const fields = [
  "source",
  "source_listing_id",
  "title",
  "url",
  "property_type",
  "transaction_type",
  "neighborhood",
  "area",
  "rooms",
  "floor",
  "units_per_floor",
  "price",
  "deposit",
  "rent",
  "built_year",
  "advertiser_type",
  "phone",
  "agency",
  "parking_type",
  "deed_type",
  "features_json",
  "latitude",
  "longitude",
  "published_at",
  "last_seen_at"
];
      const values = fields.map((field) => body[field] ?? null);
      const placeholders = fields.map(() => "?").join(", ");

      const result = await env.DB.prepare(
        `INSERT INTO listings (${fields.join(", ")}) VALUES (${placeholders})`
      ).bind(...values).run();

      return json({ ok: true, id: result.meta.last_row_id }, 201);
    }

    return json({ error: "Not found" }, 404);
  }
};
