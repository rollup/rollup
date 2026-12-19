import TwoslashFloatingVue from '@shikijs/vitepress-twoslash/client';
import '@shikijs/vitepress-twoslash/style.css';
import { createPinia } from 'pinia';
import type { Theme } from 'vitepress';
import defaultTheme from 'vitepress/theme';
import { h } from 'vue';
import './custom.css';
import OutlineScrollSync from './OutlineScrollSync';

const pinia = createPinia();
const theme: Theme = {
	...defaultTheme,
	enhanceApp(context) {
		context.app.use(pinia);
		context.app.use(TwoslashFloatingVue);
	},
	Layout() {
		return h(defaultTheme.Layout, null, {
			'aside-outline-after': () => h(OutlineScrollSync)
		});
	}
};

export { theme as default };
