import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS'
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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authorization = request.headers.get('Authorization');
    if (!authorization) return json({ error: 'Missing authorization token' }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } }
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) return json({ error: 'Invalid session' }, 401);

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: caller } = await adminClient.from('profiles').select('role').eq('id', user.id).single();
    if (caller?.role !== 'admin') return json({ error: 'Only admins can manage users' }, 403);

    const body = await request.json();

    if (request.method === 'DELETE') {
      if (!body.userId || body.userId === user.id) return json({ error: 'Invalid user' }, 400);
      const { error } = await adminClient.auth.admin.deleteUser(body.userId);
      if (error) throw error;
      return json({ success: true });
    }

    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

    const validRoles = ['admin', 'student', 'coach', 'counselor', 'parent'];
    if (!body.email || !body.password || !body.name || !validRoles.includes(body.role)) {
      return json({ error: 'Name, email, password, and a valid role are required' }, 400);
    }

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: {
        name: body.name,
        role: body.role,
        class_name: body.className || '',
        school: body.school || '',
        title: body.title || ''
      }
    });
    if (createError) throw createError;

    const userId = created.user.id;
    if (body.pathwayIds?.length) {
      const memberships = body.pathwayIds.map((pathwayId: string) => ({ profile_id: userId, pathway_id: pathwayId }));
      const { error } = await adminClient.from('profile_pathways').insert(memberships);
      if (error) throw error;
    }

    if (body.role === 'parent' && body.childIds?.length) {
      const links = body.childIds.map((studentId: string) => ({ parent_id: userId, student_id: studentId }));
      const { error } = await adminClient.from('parent_students').insert(links);
      if (error) throw error;
    }

    return json({ userId }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 400);
  }
});
