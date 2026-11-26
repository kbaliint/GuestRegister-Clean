import { createApp } from 'vue'
import Aura from '@primeuix/themes/aura';
import PrimeVue from 'primevue/config';
import App from './App.vue'
import { AnimateOnScroll, ConfirmationService, DialogService, FocusTrap, KeyFilter, StyleClass, ToastService, Tooltip } from 'primevue';
import './assets/css/main.css';
import { router } from './router';
import { createI18n } from 'vue-i18n';
import { primevueLocales } from './i18n/PrimevueLocales/primevueLocale'
import { createPinia } from 'pinia';
 
import en from './i18n/en-GB.json'
import hu from './i18n/hu-HU.json'
const primevueConfig :any= {
  theme: {
    preset: Aura,
    options: {
      darkModeSelector: ".theme-dark",
       cssLayer: {name: 'primevue',order: 'theme, base, primevue'}
    },
  },
}

const currentLocale = localStorage.getItem('locale') || 'en-GB'
 if (currentLocale === 'hu-HU') {
  primevueConfig.locale = primevueLocales.hu
}

export const i18n = createI18n({
  legacy: false,
  locale: currentLocale,
  fallbackLocale: 'en-GB',
  messages: {
    'en-GB': en,
    'hu-HU': hu
  },
  fallbackWarn: false,
missingWarn: false
})

const app = createApp(App)


app.directive('keyfilter', KeyFilter);
app.directive('tooltip', Tooltip);
app.directive('animateonscroll', AnimateOnScroll);
app.directive('focustrap', FocusTrap);
app.directive('styleclass', StyleClass);
app.use(ToastService)
app.use(ConfirmationService)
app.use(DialogService)
app.use(i18n)
app.use(PrimeVue, primevueConfig);
app.use(createPinia());
app.use(router);
app.mount("#app");

                        
                    