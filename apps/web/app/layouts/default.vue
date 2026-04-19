<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <header class="border-b border-slate-200 bg-white">
      <div class="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <NuxtLink to="/" class="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900">
          <span class="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
            <svg class="h-4.5 w-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M13 3 4 14h7l-1 7 9-11h-7l1-7z" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          Bolletta AI
        </NuxtLink>
        <nav class="flex gap-1 text-sm sm:gap-2">
          <NuxtLink
            to="/"
            class="rounded-md px-3 py-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            active-class="font-semibold text-brand-700 bg-brand-50"
          >
            Nuova
          </NuxtLink>
          <NuxtLink
            to="/bills"
            class="rounded-md px-3 py-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            active-class="font-semibold text-brand-700 bg-brand-50"
          >
            Lista
          </NuxtLink>
        </nav>
      </div>
    </header>
    <main class="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <slot />
    </main>
  </div>
</template>
