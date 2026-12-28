<script setup lang="ts">
const route = useRoute()
const { user, signOut, error } = useAuth()

const email = computed(() => user.value?.email || '')
const displayName = computed(() => {
  const metadata = (user.value?.user_metadata || {}) as Record<string, unknown>
  const candidate =
    typeof metadata.full_name === 'string'
      ? metadata.full_name
      : typeof metadata.name === 'string'
        ? metadata.name
        : ''
  if (candidate.trim()) return candidate.trim()
  return email.value ? email.value.split('@')[0] || '' : ''
})
const initial = computed(() => (displayName.value || email.value || 'J').trim().charAt(0).toUpperCase())

const navigation = [
  {
    to: '/app',
    label: 'Vue d’ensemble',
    icon: 'M3.5 3.5h5.5v5.5H3.5zM11 3.5h5.5v5.5H11zM3.5 11h5.5v5.5H3.5zM11 11h5.5v5.5H11z',
  },
  {
    to: '/app/inbox',
    label: 'Inbox',
    icon: 'M10 2.5l7 3.5v8l-7 3.5-7-3.5V6zM3 6l7 3.5L17 6M10 9.5v8',
  },
  {
    to: '/app/applications',
    label: 'Candidatures',
    icon: 'M6 2.5h8v15H6zM8.5 6.5h3M8.5 10h3M8.5 13.5h2',
  },
  {
    to: '/app/documents',
    label: 'Documents',
    icon: 'M5 2.5h6.5L15 6v11.5H5zM11.5 2.5V6H15M7.5 9.5h5M7.5 12.5h5M7.5 15.5h3',
  },
  {
    to: '/app/profile',
    label: 'Profil',
    icon: 'M10 10a3 3 0 100-6 3 3 0 000 6zM4 17c.5-2.8 2.9-4.5 6-4.5s5.5 1.7 6 4.5',
  },
  {
    to: '/app/sources',
    label: 'Sources',
    icon: 'M4 4a12 12 0 0112 12M4 9a7 7 0 017 7M5 17h.01',
  },
  {
    to: '/app/settings',
    label: 'Paramètres',
    icon: 'M4 6h12M4 10h12M4 14h12M7 4v4M13 8v4M7 12v4',
  },
]

const currentPath = computed(() => route.path.replace(/\/+$/, '') || '/')

function isActive(to: string) {
  if (to === '/app') return currentPath.value === '/app'
  return currentPath.value === to || currentPath.value.startsWith(`${to}/`)
}
</script>

<template>
  <div class="app-frame">
    <aside class="sidebar">
      <div class="sidebar-head">
        <NuxtLink to="/app" class="brand" aria-label="JobRadar AI — Vue d’ensemble">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" width="18" height="18">
              <circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.3" />
              <circle cx="11" cy="11" r="2.5" stroke="currentColor" stroke-width="1.3" />
              <path d="M11 4.5V2M11 20v-2.5M17.5 11H20M2 11h2.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
              <circle cx="11" cy="11" r="1" fill="currentColor" />
            </svg>
          </span>
          <span class="brand-name">JobRadar<span class="brand-ai">AI</span></span>
        </NuxtLink>
      </div>

      <nav class="nav" aria-label="Navigation de l’espace personnel">
        <p class="nav-label">Espace personnel</p>
        <NuxtLink
          v-for="item in navigation"
          :key="item.to"
          :to="item.to"
          class="nav-item"
          :class="{ active: isActive(item.to) }"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          <svg viewBox="0 0 20 20" width="17" height="17" fill="none" aria-hidden="true">
            <path :d="item.icon" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>{{ item.label }}</span>
        </NuxtLink>
      </nav>

      <div class="sidebar-foot">
        <div class="account" :title="email">
          <span class="avatar" aria-hidden="true">{{ initial }}</span>
          <div class="account-copy">
            <p class="account-name">{{ displayName || 'Compte Google' }}</p>
            <p class="account-email" :title="email">{{ email }}</p>
          </div>
        </div>
        <button class="signout" type="button" aria-label="Se déconnecter" title="Se déconnecter" @click="signOut">
          <svg viewBox="0 0 20 20" width="16" height="16" fill="none" aria-hidden="true">
            <path d="M8 3.5H4.5v13H8M12.5 6.5L16 10l-3.5 3.5M7.5 10H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
          <span>Se déconnecter</span>
        </button>
        <p v-if="error" class="account-error" role="alert">{{ error }}</p>
      </div>
    </aside>

    <div class="workspace">
      <main class="content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-frame {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 252px minmax(0, 1fr);
  background: var(--jr-white);
  color: var(--jr-graphite);
  overflow-x: clip;
}
.sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  flex-direction: column;
  padding: 24px 16px 20px;
  border-right: 1px solid var(--jr-line);
  background: var(--jr-white);
}
.sidebar-head {
  padding: 0 8px 20px;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  border-radius: 8px;
}
.brand:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 3px;
}
.brand-mark {
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: 1px solid var(--jr-deep);
  border-radius: var(--jr-radius);
  color: var(--jr-white);
  background: var(--jr-deep);
  box-shadow: 0 6px 14px -8px rgba(17, 19, 21, 0.55);
}
.brand-name {
  color: var(--jr-deep);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.03em;
}
.brand-ai {
  margin-left: 3px;
  color: var(--jr-text-secondary);
  font-weight: 500;
}
.nav {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: 2px;
  padding-top: 16px;
  border-top: 1px solid var(--jr-line);
}
.nav-label {
  margin: 0 0 9px;
  padding: 0 11px;
  color: var(--jr-anthracite);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 11px;
  border-radius: 9px;
  color: var(--jr-anthracite);
  font-size: 13.5px;
  font-weight: 500;
  text-decoration: none;
  transition: background-color 160ms ease, color 160ms ease, box-shadow 160ms ease;
}
.nav-item svg {
  flex-shrink: 0;
  color: var(--jr-anthracite);
  transition: color 160ms ease;
}
.nav-item:hover {
  background: var(--jr-mist);
  color: var(--jr-deep);
}
.nav-item:hover svg {
  color: var(--jr-deep);
}
.nav-item.active {
  background: var(--jr-deep);
  color: var(--jr-white);
  font-weight: 600;
  box-shadow: 0 8px 18px -12px rgba(17, 19, 21, 0.7);
}
.nav-item.active svg {
  color: var(--jr-white);
}
.nav-item:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
}
.sidebar-foot {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: auto;
  padding-top: 18px;
  border-top: 1px solid var(--jr-line);
}
.account {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 0 2px;
}
.avatar {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  border: 1px solid var(--jr-graphite);
  border-radius: 50%;
  background: var(--jr-graphite);
  color: var(--jr-white);
  font-size: 12px;
  font-weight: 700;
}
.account-copy {
  min-width: 0;
}
.account-name {
  margin: 0;
  overflow: hidden;
  color: var(--jr-deep);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.account-email {
  margin: 1px 0 0;
  overflow: hidden;
  color: var(--jr-text-secondary);
  font-size: 11.5px;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.signout {
  width: 100%;
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 12px;
  border: 1px solid #d2d5d9;
  border-radius: 9px;
  background: var(--jr-white);
  color: var(--jr-deep);
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease;
}
.signout:hover {
  background: var(--jr-deep);
  border-color: var(--jr-deep);
  color: var(--jr-white);
}
.signout:focus-visible {
  outline: 2px solid var(--jr-deep);
  outline-offset: 2px;
}
.account-error {
  margin: 0;
  color: var(--jr-danger);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.5;
}
.workspace {
  min-width: 0;
}
.content {
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: 36px 42px 60px;
}
@media (max-width: 900px) {
  .app-frame {
    grid-template-columns: 1fr;
  }
  .sidebar {
    position: static;
    height: auto;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'head foot'
      'nav nav';
    align-items: center;
    gap: 12px 14px;
    padding: 14px 20px 12px;
    border-right: 0;
    border-bottom: 1px solid var(--jr-line);
  }
  .sidebar-head {
    grid-area: head;
    padding: 0;
  }
  .nav {
    grid-area: nav;
    flex-direction: row;
    gap: 6px;
    margin: 0;
    padding: 2px 0 0;
    border-top: 0;
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
  }
  .nav::-webkit-scrollbar {
    display: none;
  }
  .nav-label {
    display: none;
  }
  .nav-item {
    flex: 0 0 auto;
    padding: 8px 12px;
    font-size: 13px;
    white-space: nowrap;
  }
  .sidebar-foot {
    grid-area: foot;
    flex-direction: row;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 0;
    border-top: 0;
  }
  .account {
    gap: 8px;
    max-width: 180px;
    padding: 0;
  }
  .avatar {
    width: 31px;
    height: 31px;
  }
  .signout {
    width: 36px;
    min-height: 36px;
    padding: 0;
    gap: 0;
    border-radius: 9px;
  }
  .signout span {
    display: none;
  }
  .account-error {
    display: none;
  }
  .content {
    padding: 24px 20px 46px;
  }
}
@media (max-width: 620px) {
  .sidebar {
    padding: 12px 16px 10px;
    gap: 10px;
  }
  .brand-mark {
    width: 32px;
    height: 32px;
  }
  .brand-name {
    font-size: 16px;
  }
  .account-copy {
    display: none;
  }
  .account {
    max-width: none;
  }
  .content {
    padding: 22px 16px 42px;
  }
}
</style>
