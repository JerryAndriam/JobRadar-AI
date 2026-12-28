export default defineEventHandler(async (event) => {
  const { supabase, user } = await requireUser(event)
  const body = await readBody(event)

  const parsed = parseProfilePayload(body)
  if (!parsed.data || parsed.errors.length > 0) {
    throw createError({
      statusCode: 400,
      message: parsed.errors[0] || 'Données de profil invalides.',
      data: { message: parsed.errors[0] || 'Données de profil invalides.', errors: parsed.errors },
    })
  }

  const payload = parsed.data

  const { data: savedProfile, error: profileError } = await supabase
    .from('profiles')
    .upsert(toProfileRow(user.id, payload.profile), { onConflict: 'id' })
    .select('*')
    .single()

  if (profileError || !savedProfile) {
    throwSupabaseError(profileError, 'Erreur profil', 'Impossible d’enregistrer le profil.')
  }

  const profileId = String((savedProfile as Record<string, unknown>).id || user.id)

  const { error: deleteSkillsError } = await supabase
    .from('profile_skills')
    .delete()
    .eq('profile_id', profileId)

  if (deleteSkillsError) {
    throwSupabaseError(
      deleteSkillsError,
      'Erreur compétences',
      'Impossible d’enregistrer vos compétences.',
    )
  }

  const skillRows = toSkillRows(profileId, payload.skills)
  if (skillRows.length > 0) {
    const { error: insertSkillsError } = await supabase.from('profile_skills').insert(skillRows)
    if (insertSkillsError) {
      throwSupabaseError(
        insertSkillsError,
        'Erreur compétences',
        'Impossible d’enregistrer vos compétences.',
      )
    }
  }

  const { error: deleteExperiencesError } = await supabase
    .from('work_experiences')
    .delete()
    .eq('profile_id', profileId)

  if (deleteExperiencesError) {
    throwSupabaseError(
      deleteExperiencesError,
      'Erreur expériences',
      'Impossible d’enregistrer vos expériences.',
    )
  }

  const experienceRows = toExperienceRows(profileId, payload.experiences)
  if (experienceRows.length > 0) {
    const { error: insertExperiencesError } = await supabase
      .from('work_experiences')
      .insert(experienceRows)
    if (insertExperiencesError) {
      throwSupabaseError(
        insertExperiencesError,
        'Erreur expériences',
        'Impossible d’enregistrer vos expériences.',
      )
    }
  }

  const { error: deleteEducationError } = await supabase
    .from('profile_educations')
    .delete()
    .eq('profile_id', profileId)

  if (deleteEducationError) {
    throwSupabaseError(
      deleteEducationError,
      'Erreur formations',
      'Impossible d’enregistrer vos formations.',
    )
  }

  const educationRows = toEducationRows(profileId, payload.education)
  if (educationRows.length > 0) {
    const { error: insertEducationError } = await supabase
      .from('profile_educations')
      .insert(educationRows)
    if (insertEducationError) {
      throwSupabaseError(
        insertEducationError,
        'Erreur formations',
        'Impossible d’enregistrer vos formations.',
      )
    }
  }

  const { error: deleteProjectsError } = await supabase
    .from('profile_projects')
    .delete()
    .eq('profile_id', profileId)

  if (deleteProjectsError) {
    throwSupabaseError(
      deleteProjectsError,
      'Erreur projets',
      'Impossible d’enregistrer vos projets.',
    )
  }

  const projectRows = toProjectRows(profileId, payload.projects)
  if (projectRows.length > 0) {
    const { error: insertProjectsError } = await supabase
      .from('profile_projects')
      .insert(projectRows)
    if (insertProjectsError) {
      throwSupabaseError(
        insertProjectsError,
        'Erreur projets',
        'Impossible d’enregistrer vos projets.',
      )
    }
  }

  // Relecture pour retourner l'état normalisé.
  const [skillsResult, experiencesResult, educationResult, projectsResult] = await Promise.all([
    supabase
      .from('profile_skills')
      .select('*')
      .eq('profile_id', profileId)
      .order('created_at', { ascending: true }),
    supabase
      .from('work_experiences')
      .select('*')
      .eq('profile_id', profileId)
      .order('is_current', { ascending: false })
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('profile_educations')
      .select('*')
      .eq('profile_id', profileId)
      .order('is_current', { ascending: false })
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('profile_projects')
      .select('*')
      .eq('profile_id', profileId)
      .order('start_date', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false }),
  ])

  if (skillsResult.error || experiencesResult.error || educationResult.error || projectsResult.error) {
    throwSupabaseError(
      skillsResult.error || experiencesResult.error || educationResult.error || projectsResult.error,
      'Erreur profil',
      'Impossible de recharger le profil enregistré.',
    )
  }

  return {
    profile: normalizeProfileRow(savedProfile as Record<string, unknown>),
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
    saved: true,
  }
})
