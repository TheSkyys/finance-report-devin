import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.120.0/cors';

type KeySet = {
  default?: string;
};

type LoginBody = {
  identifier?: unknown;
  password?: unknown;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const invalidUserEmail = 'unknown-user@invalid.invalid';

function getDefaultKey(keySetVariable: string, legacyVariable: string): string {
  const keySet = Deno.env.get(keySetVariable);
  if (keySet) {
    const keys = JSON.parse(keySet) as KeySet;
    if (keys.default) return keys.default;
  }

  return Deno.env.get(legacyVariable) ?? '';
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return jsonResponse({ message: 'Method not allowed.' }, 405);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ message: 'Invalid request body.' }, 400);
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return jsonResponse({ message: 'Invalid request body.' }, 400);
  }

  const body = payload as LoginBody;
  if (
    typeof body.identifier !== 'string' ||
    typeof body.password !== 'string' ||
    !body.identifier.trim() ||
    !body.password ||
    body.identifier.length > 254
  ) {
    return jsonResponse({ message: 'Email/username and password are required.' }, 400);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const publishableKey = getDefaultKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
    const secretKey = getDefaultKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !publishableKey || !secretKey) {
      throw new Error('Supabase function keys are not configured.');
    }

    const authOptions = {
      auth: { autoRefreshToken: false, persistSession: false },
    };
    const adminClient = createClient(supabaseUrl, secretKey, authOptions);
    const authClient = createClient(supabaseUrl, publishableKey, authOptions);
    const identifier = body.identifier.trim();
    let email = emailPattern.test(identifier) ? identifier : null;

    if (!email) {
      const { data: profile, error: profileError } = await adminClient
        .from('profiles')
        .select('id')
        .eq('username', identifier.toLowerCase())
        .maybeSingle();

      if (profileError) {
        console.error('Username lookup failed:', profileError.message);
        return jsonResponse({ message: 'Login tidak dapat diproses.' }, 500);
      }

      if (profile) {
        const { data, error } = await adminClient.auth.admin.getUserById(profile.id);
        if (error) {
          console.error('Auth user lookup failed:', error.message);
          return jsonResponse({ message: 'Login tidak dapat diproses.' }, 500);
        }
        email = data.user.email ?? null;
      }
    }

    const { data, error } = await authClient.auth.signInWithPassword({
      email: email ?? invalidUserEmail,
      password: body.password,
    });

    if (error || !data.session) {
      return jsonResponse({ message: 'Email/username atau kata sandi salah.' }, 401);
    }

    return jsonResponse({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
  } catch (error) {
    console.error('Username login failed:', error);
    return jsonResponse({ message: 'Login tidak dapat diproses.' }, 500);
  }
});
