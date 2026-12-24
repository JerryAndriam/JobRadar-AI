<script setup lang="ts">
const modules = [
  {
    name: 'Profil candidat',
    description:
      'Compétences, expériences, langues, préférences, mobilité et disponibilité.',
  },
  {
    name: 'Documents',
    description:
      'CV PDF original conservé, variantes versionnées et lettres facultatives.',
  },
  {
    name: 'Inbox',
    description:
      'Offres normalisées, dédupliquées, notées et expliquées.',
  },
  {
    name: 'Candidatures',
    description:
      'Brouillon, contrôle qualité, instantané approuvé et suivi des envois.',
  },
]
</script>

<template>
  <main class="shell">
    <header class="topbar">
      <span class="brand">JobRadar<span class="brand-dot">AI</span></span>
      <span class="badge">Socle v0.1 · Lot 1</span>
    </header>

    <section class="hero">
      <p class="eyebrow">Recherche d'emploi · Madagascar · Télétravail international</p>
      <h1>Les bonnes offres viennent à vous. Vous gardez la décision.</h1>
      <p class="lead">
        JobRadar AI détecte les opportunités pertinentes, les évalue par rapport
        à votre profil et prépare des candidatures soumises à votre validation
        explicite avant tout envoi.
      </p>
      <div class="actions">
        <a class="button primary" href="/api/health">État du service</a>
        <span class="caption">Interface Nuxt 4 · Supabase · n8n · Gateway OpenCode</span>
      </div>
    </section>

    <section class="grid" aria-label="Modules du système">
      <article v-for="item in modules" :key="item.name" class="card">
        <h2>{{ item.name }}</h2>
        <p>{{ item.description }}</p>
      </article>
    </section>

    <footer class="footer">
      <span>Fond blanc permanent · Palette monochrome · Aucun envoi sans approbation</span>
    </footer>
  </main>
</template>

<style scoped>
.shell {
  max-width: 1040px;
  margin: 0 auto;
  padding: 32px 24px 48px;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 24px;
  border-bottom: 1px solid var(--jr-line);
}

.brand {
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--jr-deep);
}

.brand-dot {
  margin-left: 4px;
  color: var(--jr-text-secondary);
  font-weight: 400;
}

.badge {
  padding: 4px 10px;
  border: 1px solid var(--jr-line);
  border-radius: 999px;
  color: var(--jr-text-secondary);
  font-size: 12px;
}

.hero {
  padding: 72px 0 56px;
  max-width: 720px;
}

.eyebrow {
  margin: 0 0 16px;
  color: var(--jr-text-secondary);
  font-size: 13px;
}

h1 {
  margin: 0 0 20px;
  color: var(--jr-deep);
  font-size: clamp(30px, 5vw, 44px);
  font-weight: 500;
  line-height: 1.15;
  letter-spacing: -0.025em;
}

.lead {
  margin: 0 0 28px;
  color: var(--jr-anthracite);
  font-size: 17px;
  line-height: 1.65;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}

.button {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 18px;
  border-radius: var(--jr-radius);
  text-decoration: none;
  font-size: 14px;
}

.button.primary {
  background: var(--jr-graphite);
  color: var(--jr-white);
}

.button.primary:hover {
  background: var(--jr-deep);
}

.caption {
  color: var(--jr-text-secondary);
  font-size: 13px;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

.card {
  padding: 20px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
}

.card h2 {
  margin: 0 0 8px;
  color: var(--jr-graphite);
  font-size: 15px;
  font-weight: 600;
}

.card p {
  margin: 0;
  color: var(--jr-text-secondary);
  font-size: 13px;
}

.footer {
  margin-top: 48px;
  padding-top: 20px;
  border-top: 1px solid var(--jr-line);
  color: var(--jr-text-secondary);
  font-size: 12px;
}

@media (max-width: 640px) {
  .shell {
    padding: 20px 16px 32px;
  }

  .hero {
    padding: 48px 0 40px;
  }
}
</style>
