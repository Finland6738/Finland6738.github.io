// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const locales = {
  en: 'en', it: 'it-IT', de: 'de-DE', es: 'es-ES', fr: 'fr-FR',
  pt: 'pt-BR', zh: 'zh-CN', ko: 'ko-KR', ja: 'ja-JP',
};

export default defineConfig({
  site: 'https://finland6738.github.io',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      i18n: { defaultLocale: 'en', locales },
      filter: (page) => page !== 'https://finland6738.github.io/',
    }),
  ],
});
