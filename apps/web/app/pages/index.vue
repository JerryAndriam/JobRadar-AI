<script setup lang="ts">
const route = useRoute()
const { signInWithGoogle, error, configured } = useAuth()
const loading = ref(false)

const authError = route.query.auth_error
const authErrorMessage = Array.isArray(authError) ? authError[0] : authError
if (typeof authErrorMessage === 'string' && authErrorMessage) {
  error.value = authErrorMessage
}

onMounted(() => {
  if (route.query.auth_error) {
    const url = new URL(window.location.href)
    url.searchParams.delete('auth_error')
    window.history.replaceState({}, '', url.toString())
  }
})

async function handleGoogle() {
  loading.value = true
  try {
    await signInWithGoogle()
  } finally {
    // Si la redirection OAuth démarre, la page change ; sinon on réactive le bouton.
    setTimeout(() => {
      loading.value = false
    }, 1200)
  }
}
</script>

<template>
  <main class="page">
    <div class="shell">
      <section class="left">
        <header class="brand-row">
          <div class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" width="22" height="22">
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.2" />
              <circle cx="11" cy="11" r="2.5" stroke="currentColor" stroke-width="1.2" />
              <path d="M11 4.5V2M11 20v-2.5M17.5 11H20M2 11h2.5M15.8 6.2l1.7-1.7M4.5 17.5l1.7-1.7M15.8 15.8l1.7 1.7M4.5 4.5l1.7 1.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
              <circle cx="11" cy="11" r="1" fill="currentColor" />
            </svg>
          </div>
          <span class="brand-name">JobRadar<span class="brand-ai">AI</span></span>
        </header>

        <div class="hero-copy">
          <p class="eyebrow">
            <span class="eyebrow-line" aria-hidden="true"></span>
            Veille emploi intelligente
          </p>
          <h1>
            Les bonnes offres
            <span class="accent">viennent à vous.</span>
          </h1>
          <p class="lead">
            JobRadar détecte les opportunités pertinentes, les analyse par rapport à votre profil
            et prépare des candidatures prêtes à relire. <strong>Vous gardez la main.</strong>
          </p>
        </div>

        <div class="visual" aria-hidden="true">
          <svg class="visual-svg" viewBox="0 0 520 360" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="pulse" cx="0" cy="0" r="1" gradientTransform="translate(250 180) rotate(90) scale(140)">
                <stop stop-color="#111315" stop-opacity="0.05"/>
                <stop offset="1" stop-color="#111315" stop-opacity="0"/>
              </radialGradient>
            </defs>

            <!-- Radar rings -->
            <circle cx="250" cy="180" r="150" stroke="#E6E7E8" stroke-width="1"/>
            <circle cx="250" cy="180" r="110" stroke="#E6E7E8" stroke-width="1" stroke-opacity="0.85"/>
            <circle cx="250" cy="180" r="70" stroke="#E6E7E8" stroke-width="1"/>
            <circle cx="250" cy="180" r="32" stroke="#E6E7E8" stroke-width="1"/>
            <circle cx="250" cy="180" r="150" fill="url(#pulse)"/>

            <!-- Cross lines -->
            <path d="M250 30V330M100 180H400" stroke="#E6E7E8" stroke-width="1" stroke-opacity="0.8"/>
            <path d="M144 74l212 212M356 74L144 286" stroke="#F0F1F2" stroke-width="1"/>

            <!-- Sweep -->
            <g class="sweep">
              <path d="M250 180L250 30A150 150 0 0 1 379.9 105z" fill="#34383D" fill-opacity="0.045"/>
              <path d="M250 180L250 30" stroke="#34383D" stroke-width="1.2" stroke-linecap="round"/>
              <circle cx="250" cy="30" r="3" fill="#34383D"/>
            </g>

            <!-- Center -->
            <circle cx="250" cy="180" r="5" fill="#111315"/>
            <circle cx="250" cy="180" r="10" stroke="#111315" stroke-width="1"/>

            <!-- Job dots -->
            <g class="dot dot-a">
              <circle cx="340" cy="120" r="5" fill="#FFFFFF" stroke="#34383D" stroke-width="1.2"/>
              <circle cx="340" cy="120" r="2" fill="#34383D"/>
            </g>
            <g class="dot dot-b">
              <circle cx="165" cy="110" r="4" fill="#FFFFFF" stroke="#6B7075" stroke-width="1.1"/>
              <circle cx="165" cy="110" r="1.5" fill="#6B7075"/>
            </g>
            <g class="dot dot-c">
              <circle cx="340" cy="260" r="4" fill="#FFFFFF" stroke="#6B7075" stroke-width="1.1"/>
              <circle cx="340" cy="260" r="1.5" fill="#6B7075"/>
            </g>

            <!-- Floating card: offer -->
            <g class="float-card float-a">
              <rect x="332" y="72" width="156" height="74" rx="8" fill="#FFFFFF" stroke="#E6E7E8"/>
              <rect x="346" y="86" width="54" height="5" rx="2.5" fill="#202124"/>
              <rect x="346" y="99" width="96" height="4" rx="2" fill="#AEB2B6"/>
              <rect x="346" y="109" width="72" height="4" rx="2" fill="#E6E7E8"/>
              <rect x="346" y="126" width="44" height="14" rx="4" fill="#F7F7F7" stroke="#E6E7E8"/>
              <text x="353" y="136" font-size="7" fill="#34383D">92% match</text>
            </g>

            <!-- Floating card: analysis -->
            <g class="float-card float-b">
              <rect x="28" y="228" width="168" height="82" rx="8" fill="#FFFFFF" stroke="#E6E7E8"/>
              <rect x="42" y="242" width="62" height="5" rx="2.5" fill="#202124"/>
              <rect x="42" y="256" width="110" height="4" rx="2" fill="#AEB2B6"/>
              <rect x="42" y="266" width="88" height="4" rx="2" fill="#E6E7E8"/>
              <path d="M42 282l6 4 10-10" stroke="#34383D" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>
              <text x="64" y="286" font-size="7" fill="#6B7075">Profil compatible</text>
            </g>

            <!-- Small label -->
            <g class="float-card float-c">
              <rect x="48" y="52" width="110" height="36" rx="18" fill="#FFFFFF" stroke="#E6E7E8"/>
              <circle cx="68" cy="70" r="3" fill="#34383D"/>
              <text x="78" y="73" font-size="8" fill="#34383D">3 nouvelles offres</text>
            </g>
          </svg>
        </div>

        <div class="trust-row">
          <span class="trust-item">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M3 8.5 6.2 11.5 13 4.5" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Analyse pertinente
          </span>
          <span class="trust-item">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M3 8.5 6.2 11.5 13 4.5" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Candidature préparée
          </span>
          <span class="trust-item">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M3 8.5 6.2 11.5 13 4.5" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Validation humaine
          </span>
        </div>
      </section>

      <section class="right">
        <div class="auth-card">
          <h2 class="auth-title">Connexion</h2>
          <p class="auth-lead">
            Accédez à votre espace personnel pour suivre les offres,
            préparer vos candidatures et garder le contrôle.
          </p>

          <button class="google-btn" type="button" :disabled="loading" @click="handleGoogle">
            <svg class="google-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path fill="#4285F4" d="M21.805 10.023h-9.79v3.955h5.627c-.243 1.36-.984 2.514-2.097 3.289v2.732h3.39c1.984-1.827 3.129-4.52 3.129-7.715 0-.744-.067-1.459-.19-2.148z"/>
              <path fill="#34A853" d="M12.015 22c2.835 0 5.213-.94 6.95-2.546l-3.39-2.732c-.94.63-2.143 1.002-3.56 1.002-2.739 0-5.058-1.85-5.886-4.338H2.623v2.821A9.996 9.996 0 0 0 12.015 22z"/>
              <path fill="#FBBC05" d="M6.129 13.386A6.01 6.01 0 0 1 5.816 11.5c0-.654.113-1.287.313-1.886V6.793H2.623A9.996 9.996 0 0 0 1.515 11.5c0 1.614.386 3.141 1.108 4.707l3.506-2.821z"/>
              <path fill="#EA4335" d="M12.015 5.876c1.542 0 2.926.53 4.015 1.569l3.013-3.013C17.223 2.72 14.846 1.5 12.015 1.5A9.996 9.996 0 0 0 2.623 6.793l3.506 2.821c.828-2.488 3.147-4.338 5.886-4.338z"/>
            </svg>
            <span>{{ loading ? 'Redirection vers Google...' : 'Continuer avec Google' }}</span>
          </button>

          <p v-if="error" class="error" role="alert">{{ error }}</p>

          <p v-if="!configured" class="config-hint">
            Configuration requise : renseignez <code>NUXT_PUBLIC_SUPABASE_URL</code> et
            <code>NUXT_PUBLIC_SUPABASE_ANON_KEY</code> dans <code>.env</code>.
          </p>

          <p class="validation-note">Aucune candidature envoyée sans votre validation explicite.</p>
        </div>

        <p class="footnote">Madagascar · Télétravail international</p>
      </section>
    </div>
  </main>
</template>

<style scoped>
.page {
  min-height: 100vh;
  background: var(--jr-white);
  overflow: hidden;
}
.shell {
  width: min(1200px, calc(100% - 48px));
  min-height: 100vh;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 48px;
  align-items: center;
  padding: 40px 0;
}
.left {
  padding: 12px 12px 12px 0;
}
.brand-row {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 44px;
  animation: fadeUp 600ms ease both;
}
.brand-mark {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  color: var(--jr-deep);
  background: var(--jr-white);
}
.brand-name {
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--jr-deep);
}
.brand-ai {
  margin-left: 4px;
  color: var(--jr-text-secondary);
  font-weight: 400;
}
.hero-copy {
  max-width: 620px;
  animation: fadeUp 600ms 70ms ease both;
}
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 20px;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--jr-text-secondary);
}
.eyebrow-line {
  width: 28px;
  height: 1px;
  background: var(--jr-muted);
}
h1 {
  margin: 0;
  font-size: clamp(34px, 4.6vw, 56px);
  line-height: 1.08;
  letter-spacing: -0.035em;
  font-weight: 500;
  color: var(--jr-deep);
}
h1 .accent {
  display: block;
  color: var(--jr-anthracite);
  font-weight: 400;
  letter-spacing: -0.03em;
}
.lead {
  margin: 24px 0 0;
  max-width: 540px;
  font-size: 17px;
  line-height: 1.75;
  color: var(--jr-text-secondary);
}
.lead strong {
  color: var(--jr-anthracite);
  font-weight: 500;
}
.visual {
  margin: 28px 0 0;
  max-width: 560px;
  animation: fadeUp 700ms 140ms ease both;
}
.visual-svg {
  width: 100%;
  height: auto;
  display: block;
}
.visual-svg text {
  font-family: var(--jr-font);
}
.sweep {
  transform-origin: 250px 180px;
  animation: sweep 18s linear infinite;
}
.dot-a {
  animation: pulseDot 4s ease-in-out infinite;
  transform-origin: 340px 120px;
}
.dot-b {
  animation: pulseDot 4s 1.2s ease-in-out infinite;
  transform-origin: 165px 110px;
}
.dot-c {
  animation: pulseDot 4s 2.2s ease-in-out infinite;
  transform-origin: 340px 260px;
}
.float-a { animation: floatY 7s ease-in-out infinite; }
.float-b { animation: floatY 8s 1s ease-in-out infinite; }
.float-c { animation: floatY 6.5s 0.5s ease-in-out infinite; }
.trust-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 24px;
  margin-top: 28px;
  animation: fadeUp 600ms 210ms ease both;
}
.trust-item {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-size: 13px;
  color: var(--jr-text-secondary);
}
.trust-item svg {
  color: var(--jr-anthracite);
  flex-shrink: 0;
}

/* Right / auth */
.right {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 12px 0 12px 12px;
  animation: fadeUp 600ms 140ms ease both;
}
.auth-card {
  width: min(440px, 100%);
  background: var(--jr-white);
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  padding: 36px 32px 30px;
  box-shadow: 0 1px 2px rgba(17, 19, 21, 0.02), 0 8px 28px rgba(17, 19, 21, 0.035);
}
.auth-title {
  margin: 0;
  font-size: 28px;
  line-height: 1.2;
  font-weight: 500;
  color: var(--jr-deep);
  letter-spacing: -0.025em;
}
.auth-lead {
  margin: 14px 0 26px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--jr-text-secondary);
}
.google-btn {
  width: 100%;
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 0 20px;
  border: 1px solid var(--jr-line);
  border-radius: var(--jr-radius);
  background: var(--jr-white);
  color: var(--jr-graphite);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 180ms ease, border-color 180ms ease, transform 120ms ease, box-shadow 180ms ease;
}
.google-btn:hover:not(:disabled) {
  background: var(--jr-mist);
  border-color: var(--jr-muted);
  box-shadow: 0 2px 8px rgba(17, 19, 21, 0.04);
}
.google-btn:active:not(:disabled) { transform: translateY(1px); }
.google-btn:focus-visible { outline: 2px solid var(--jr-graphite); outline-offset: 2px; }
.google-btn:disabled { opacity: 0.65; cursor: default; }
.google-icon { flex-shrink: 0; }
.error {
  margin: 16px 0 0;
  padding: 12px 14px;
  border: 1px solid var(--jr-line);
  border-radius: 8px;
  background: var(--jr-mist);
  font-size: 13px;
  line-height: 1.6;
  color: var(--jr-anthracite);
}
.config-hint {
  margin: 16px 0 0;
  padding: 12px 14px;
  border: 1px solid var(--jr-line);
  border-radius: 8px;
  background: var(--jr-mist);
  font-size: 12px;
  line-height: 1.7;
  color: var(--jr-text-secondary);
}
.config-hint code {
  font-size: 11px;
  background: var(--jr-white);
  border: 1px solid var(--jr-line);
  padding: 1px 5px;
  border-radius: 4px;
  word-break: break-word;
}
.validation-note {
  margin: 22px 0 0;
  padding-top: 18px;
  border-top: 1px solid var(--jr-line);
  font-size: 13px;
  line-height: 1.7;
  color: var(--jr-text-secondary);
}
.footnote {
  margin: 18px 0 0;
  padding-left: 2px;
  font-size: 12px;
  color: var(--jr-text-secondary);
  letter-spacing: 0.01em;
}

/* Animations */
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes sweep {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
@keyframes pulseDot {
  0%, 100% { transform: scale(1); opacity: 0.75; }
  50% { transform: scale(1.35); opacity: 1; }
}
@keyframes floatY {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-7px); }
}

@media (max-width: 1080px) {
  .shell {
    grid-template-columns: 1fr;
    gap: 8px;
    min-height: auto;
    padding: 24px 0 40px;
  }
  .left { padding: 8px 0; }
  .right { padding: 8px 0 0; align-items: stretch; }
  .auth-card { width: 100%; max-width: 560px; }
  .visual { max-width: 520px; }
}
@media (max-width: 640px) {
  .shell {
    width: min(1200px, calc(100% - 40px));
    padding-top: 20px;
  }
  .brand-row { margin-bottom: 32px; }
  .lead { font-size: 16px; line-height: 1.75; }
  .auth-card { padding: 28px 22px; }
  .auth-title { font-size: 25px; }
  .visual { margin-top: 20px; }
}
@media (prefers-reduced-motion: reduce) {
  .brand-row, .hero-copy, .visual, .trust-row, .right,
  .sweep, .dot-a, .dot-b, .dot-c, .float-a, .float-b, .float-c {
    animation: none !important;
    transition: none !important;
  }
}
</style>
