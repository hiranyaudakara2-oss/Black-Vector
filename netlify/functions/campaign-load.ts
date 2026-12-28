interface PgClientLike {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;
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

const isValidUserId = (value: string | null): value is string =>
  typeof value === 'string' && /^[a-zA-Z0-9_-]{3,128}$/.test(value);

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed. Use GET.' }, 405);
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

  const requiredToken = getEnv('CLOUD_SAVE_API_TOKEN');
  if (requiredToken) {
    const authHeader = req.headers.get('authorization') || '';
    if (authHeader !== `Bearer ${requiredToken}`) {
      return jsonResponse({ error: 'Unauthorized.' }, 401);
    }
  }

  const url = new URL(req.url);
  const userId = url.searchParams.get('userId');
  if (!isValidUserId(userId)) {
    return jsonResponse(
      { error: 'Missing or invalid userId query parameter.' },
      400
    );
  }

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

    const res = await client.query(
      `SELECT user_id, schema_version, save_data, updated_at
       FROM campaign_saves
       WHERE user_id = $1
       LIMIT 1`,
      [userId]
    );

    if (!res.rows.length) {
      return jsonResponse({ error: 'No cloud save found for this userId.' }, 404);
    }

    const row = res.rows[0];
    return jsonResponse({
      userId: row.user_id,
      schemaVersion: row.schema_version,
      saveData: row.save_data,
      updatedAt: row.updated_at,
    });
  } catch {
    return jsonResponse({ error: 'Failed to load campaign save.' }, 500);
  } finally {
    try {
      await client?.end?.();
    } catch {
      // ignore close errors
    }
  }
}
