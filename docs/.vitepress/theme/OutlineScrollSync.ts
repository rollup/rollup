import { useRoute } from 'vitepress';
import { defineComponent, onMounted, onUnmounted, watch } from 'vue';

// 32px for VitePress's .aside-curtain plus 32px (one outline item) of breathing room
const ASIDE_BOTTOM_MARGIN = 64;

function getScrollBehavior(instant: boolean): ScrollBehavior {
	if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		return 'instant';
	}
	return 'smooth';
}

function scrollAsideToActiveLink(
	asideContainer: HTMLElement,
	activeLink: HTMLElement | null,
	instant: boolean
): void {
	if (asideContainer.scrollHeight <= asideContainer.clientHeight) {
		return;
	}

	const behavior = getScrollBehavior(instant);

	if (!activeLink) {
		asideContainer.scrollTo({ behavior, top: 0 });
		return;
	}

	const containerBounds = asideContainer.getBoundingClientRect();
	const linkBounds = activeLink.getBoundingClientRect();
	const topMargin = parseFloat(getComputedStyle(asideContainer).paddingTop) || 0;
	const visibleTop = containerBounds.top + topMargin;
	const visibleBottom = Math.max(
		containerBounds.bottom - ASIDE_BOTTOM_MARGIN,
		visibleTop + linkBounds.height
	);

	if (linkBounds.top < visibleTop) {
		asideContainer.scrollTo({
			behavior,
			top: asideContainer.scrollTop + (linkBounds.top - visibleTop)
		});
	} else if (linkBounds.bottom > visibleBottom) {
		asideContainer.scrollTo({
			behavior,
			top: asideContainer.scrollTop + (linkBounds.bottom - visibleBottom)
		});
	} else {
		// Cancel any in-flight smooth scroll that would move the now-visible active link out of view
		asideContainer.scrollTo({
			behavior: 'instant',
			top: asideContainer.scrollTop
		});
	}
}

export default defineComponent({
	name: 'OutlineScrollSync',
	setup() {
		const route = useRoute();
		let asideContainer: HTMLElement | null = null;
		let isNavigationSync = true;
		let observer: MutationObserver | null = null;
		let previousActiveHref: string | null = null;
		let previousActiveLink: HTMLAnchorElement | null = null;

		onMounted(() => {
			const outlineContainer = document.querySelector<HTMLElement>('.VPDocAsideOutline');
			const container = outlineContainer?.closest<HTMLElement>('.aside-container') ?? null;
			if (!outlineContainer || !container) {
				return;
			}
			asideContainer = container;

			const syncActiveOutlineLink = () => {
				const activeLink =
					outlineContainer.querySelector<HTMLAnchorElement>('.outline-link.active');
				const activeHref = activeLink?.getAttribute('href') ?? null;
				if (activeLink === previousActiveLink && activeHref === previousActiveHref) {
					return;
				}
				if (container.clientHeight === 0) {
					return;
				}
				previousActiveLink = activeLink;
				previousActiveHref = activeHref;
				const instant = isNavigationSync;
				isNavigationSync = false;
				scrollAsideToActiveLink(container, activeLink, instant);
			};

			observer = new MutationObserver(syncActiveOutlineLink);
			observer.observe(outlineContainer, {
				attributeFilter: ['class'],
				attributes: true,
				childList: true,
				subtree: true
			});

			syncActiveOutlineLink();
		});

		watch(
			() => route.path,
			() => {
				isNavigationSync = true;
				previousActiveHref = null;
				previousActiveLink = null;
				if (asideContainer) {
					asideContainer.scrollTop = 0;
				}
			}
		);

		onUnmounted(() => {
			observer?.disconnect();
			observer = null;
			asideContainer = null;
			previousActiveHref = null;
			previousActiveLink = null;
		});

		return () => null;
	}
});
