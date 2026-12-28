interface PgClientLike {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
  release?: () => void;
  end?: () => Promise<void>;
}

const getEnv = (key: string): string | undefined => {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.[key];
};

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });

const isValidUserId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-zA-Z0-9_-]{3,128}$/.test(value);

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed. Use POST.' }, 405);
  }

  const databaseUrl = getEnv('DATABASE_URL');
  if (!databaseUrl) {
    return jsonResponse(
      {
        error: 'Cloud save database is not configured. Game continues using local IndexedDB save.',
        configured: false,
      },
      503
    );
  }

  // Optional API token enforcement for public deployments
  const requiredToken = getEnv('CLOUD_SAVE_API_TOKEN');
  if (requiredToken) {
    const authHeader = req.headers.get('authorization') || '';
    if (authHeader !== `Bearer ${requiredToken}`) {
      return jsonResponse({ error: 'Unauthorized.' }, 401);
    }
  }

  let payload: { userId?: unknown; saveData?: unknown; schemaVersion?: unknown };
  try {
    const rawText = await req.text();
    if (rawText.length > 262_144) {
      return jsonResponse({ error: 'Save payload exceeds maximum allowed size (256 KB).' }, 413);
    }
    payload = JSON.parse(rawText) as { userId?: unknown; saveData?: unknown; schemaVersion?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  if (!isValidUserId(payload.userId)) {
    return jsonResponse(
      { error: 'Invalid userId. Use 3-128 alphanumeric, underscore, or hyphen characters.' },
      400
    );
  }

  if (!payload.saveData || typeof payload.saveData !== 'object' || Array.isArray(payload.saveData)) {
    return jsonResponse({ error: 'saveData must be a valid JSON object.' }, 400);
  }

  const schemaVersion =
    typeof payload.schemaVersion === 'number' && Number.isInteger(payload.schemaVersion) && payload.schemaVersion > 0
      ? payload.schemaVersion
      : 1;

  let client: PgClientLike | null = null;
  try {
    const pgModuleName = 'pg';
    const pgMod = (await import(/* @vite-ignore */ pgModuleName)) as {
      Client?: new (opts: { connectionString: string; ssl?: { rejectUnauthorized: boolean } }) => PgClientLike;
      default?: {
        Client?: new (opts: { connectionString: string; ssl?: { rejectUnauthorized: boolean } }) => PgClientLike;
      };
    };
    const ClientCtor = pgMod.Client ?? pgMod.default?.Client;
    if (!ClientCtor) {
      return jsonResponse({ error: 'PostgreSQL driver (pg) is not installed in the function bundle.' }, 503);
    }
    client = new ClientCtor({
      connectionString: databaseUrl,
      ssl: databaseUrl.includes('localhost') ? undefined : { rejectUnauthorized: true },
    });
    const connectFn = (client as unknown as { connect?: () => Promise<void> }).connect;
    if (typeof connectFn === 'function') await connectFn.call(client);

    await client.query(
      `INSERT INTO campaign_saves (user_id, schema_version, save_data, updated_at)
       VALUES ($1, $2, $3::jsonb, NOW())
       ON CONFLICT (user_id)
       DO UPDATE SET
         schema_version = EXCLUDED.schema_version,
         save_data = EXCLUDED.save_data,
         updated_at = NOW()`,
      [payload.userId, schemaVersion, JSON.stringify(payload.saveData)]
    );

    return jsonResponse({ ok: true, userId: payload.userId, schemaVersion });
  } catch {
    return jsonResponse({ error: 'Failed to persist campaign save.' }, 500);
  } finally {
    try {
      await client?.end?.();
    } catch {
      // ignore close errors
    }
  }
}
