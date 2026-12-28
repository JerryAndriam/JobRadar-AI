export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  if (profileError) {
    throwSupabaseError(profileError, 'Erreur profil', 'Impossible de charger le profil.')
  }

  let ensuredProfile = profile
  if (!ensuredProfile) {
    const { data: created, error: createErrorProfile } = await supabase
      .from('profiles')
      .upsert(
        {
          id: user.id,
          user_id: user.id,
          contact_email: user.email ?? null,
          full_name:
            (user.user_metadata?.full_name as string | undefined) ||
            (user.user_metadata?.name as string | undefined) ||
            null,
        },
        { onConflict: 'id' },
      )
      .select('*')
      .single()

    if (createErrorProfile || !created) {
      throwSupabaseError(
        createErrorProfile,
        'Erreur création profil',
        'Impossible de créer votre profil.',
      )
    }
    ensuredProfile = created
  }

  const [skillsResult, experiencesResult, educationResult, projectsResult] = await Promise.all([
    supabase
      .from('profile_skills')
      .select('*')
      .eq('profile_id', ensuredProfile.id)
      .order('created_at', { ascending: true }),
    supabase
      .from('work_experiences')
      .select('*')
      .eq('profile_id', ensuredProfile.id)
      .order('is_current', { ascending: false })
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('profile_educations')
      .select('*')
      .eq('profile_id', ensuredProfile.id)
      .order('is_current', { ascending: false })
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('profile_projects')
      .select('*')
      .eq('profile_id', ensuredProfile.id)
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
  ])

  if (skillsResult.error) {
    throwSupabaseError(skillsResult.error, 'Erreur compétences', 'Impossible de charger vos compétences.')
  }
  if (experiencesResult.error) {
    throwSupabaseError(
      experiencesResult.error,
      'Erreur expériences',
      'Impossible de charger vos expériences.',
    )
  }
  if (educationResult.error) {
    throwSupabaseError(
      educationResult.error,
      'Erreur formations',
      'Impossible de charger vos formations.',
    )
  }
  if (projectsResult.error) {
    throwSupabaseError(projectsResult.error, 'Erreur projets', 'Impossible de charger vos projets.')
  }

  return {
    profile: normalizeProfileRow(ensuredProfile as Record<string, unknown>),
    skills: (skillsResult.data || []).map((row) => normalizeSkillRow(row as Record<string, unknown>)),
    experiences: (experiencesResult.data || []).map((row) =>
      normalizeExperienceRow(row as Record<string, unknown>),
    ),
    education: (educationResult.data || []).map((row) =>
      normalizeEducationRow(row as Record<string, unknown>),
    ),
    projects: (projectsResult.data || []).map((row) =>
      normalizeProjectRow(row as Record<string, unknown>),
    ),
  }
})
