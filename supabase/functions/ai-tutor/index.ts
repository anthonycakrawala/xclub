import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authorization = request.headers.get('Authorization');
    if (!authorization) return json({ error: 'Missing authorization token' }, 401);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const openAiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAiKey) return json({ error: 'AI tutor is not configured yet. Add OPENAI_API_KEY to Supabase secrets.' }, 503);

    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) return json({ error: 'Invalid session' }, 401);

    const adminClient = createClient(supabaseUrl, serviceKey);
    const [{ data: profile }, { data: memberships }] = await Promise.all([
      adminClient.from('profiles').select('name, role, class_name, portfolio_goal').eq('id', user.id).single(),
      adminClient.from('profile_pathways').select('pathways(name)').eq('profile_id', user.id)
    ]);
    if (profile?.role !== 'student') return json({ error: 'AI tutor is available to students only' }, 403);

    const { message, history = [] } = await request.json();
    if (!message?.trim()) return json({ error: 'Question is required' }, 400);
    const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
    const pathwayNames = memberships?.map((item: { pathways: { name: string } | null }) => item.pathways?.name).filter(Boolean).join(', ') || 'general extracurricular learning';
    const conversation = safeHistory
      .map((item: { role: string; content: string }) => `${item.role === 'assistant' ? 'Tutor' : 'Student'}: ${String(item.content).slice(0, 2000)}`)
      .join('\n');

    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openAiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: Deno.env.get('OPENAI_MODEL') || 'gpt-4.1-mini',
        instructions: `You are XClub AI Learning Assistant, a safe and encouraging tutor for Indonesian high-school students. The student's name is ${profile.name}, class ${profile.class_name || '-'}, and pathways are ${pathwayNames}. Their goal is ${profile.portfolio_goal || 'not set'}. Reply primarily in Indonesian unless the student uses another language. Teach step-by-step, ask guiding questions, give examples, and encourage original work. Do not claim to replace teachers or counselors. Do not provide unsafe instructions. Keep answers concise and practical.`,
        input: `${conversation ? `${conversation}\n` : ''}Student: ${String(message).slice(0, 4000)}`,
        max_output_tokens: 700
      })
    });

    const result = await response.json();
    if (!response.ok) return json({ error: result.error?.message || 'AI provider request failed' }, response.status);
    const answer = result.output_text || result.output
      ?.flatMap((item: { content?: Array<{ type: string; text?: string }> }) => item.content || [])
      .find((item: { type: string }) => item.type === 'output_text')?.text;
    if (!answer) return json({ error: 'AI provider returned an empty answer' }, 502);
    return json({ answer });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Unexpected AI tutor error' }, 400);
  }
});
