import { test, expect } from 'playwright-test-coverage';
import { SELECTORS } from './constants';

// What the Home Assistant iOS app does when it is opened through an "Open Page" shortcut:
// the web view loads the default dashboard, and as soon as the frontend is ready the app
// asks it to navigate to the shortcut's dashboard. Two dashboards load in quick succession.
const NAVIGATION_DELAYS = [0, 200, 1000];

for (const delay of NAVIGATION_DELAYS) {

	test(`Dashboard loaded ${delay} ms after the previous one gets its own options`, async ({ page }) => {

		await page.addInitScript((delay: number) => {
			const define = customElements.define.bind(customElements);
			let navigated = false;
			customElements.define = (name, constructor, options) => {
				if (name === 'ha-panel-lovelace') {
					const connectedCallback = constructor.prototype.connectedCallback;
					constructor.prototype.connectedCallback = function (...args: unknown[]) {
						if (!navigated) {
							navigated = true;
							window.setTimeout(() => {
								history.pushState(null, '', '/lovelace-header/0');
								window.dispatchEvent(new CustomEvent('location-changed'));
							}, delay);
						}
						return connectedCallback?.apply(this, args);
					};
				}
				return define(name, constructor, options);
			};
		}, delay);

		await page.goto('/lovelace/0');
		await expect(page).toHaveURL(/\/lovelace-header\/0$/);
		await expect(page.locator('hui-view')).toBeVisible();

		await expect(page.locator(SELECTORS.HEADER)).toBeHidden();

	});

}
