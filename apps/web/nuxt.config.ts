export default defineNuxtConfig({
  compatibilityDate: '2026-12-24',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      title: 'JobRadar AI',
      htmlAttrs: { lang: 'fr' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'color-scheme', content: 'light' },
        { name: 'theme-color', content: '#FFFFFF' },
        {
          name: 'description',
          content:
            "JobRadar AI — détecte les offres d'emploi pertinentes, les évalue et prépare des candidatures soumises à validation humaine.",
        },
      ],
    },
  },
  typescript: {
    strict: true,
  },
})
