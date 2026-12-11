import { expect, type Locator, type Page } from '@playwright/test';
import { DEMO_PASSWORD } from './env';

export const main = (page: Page) => page.locator('main').first();

export async function login(
	page: Page,
	email: string,
	password = DEMO_PASSWORD,
): Promise<void> {
	await page.goto('/login');
	await page.getByLabel('Email').fill(email);
	await page.locator('input[type=password]').fill(password);
	await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
	await page.waitForURL((url) => url.pathname === '/');
}

export async function logout(page: Page, displayName: string): Promise<void> {
	await page
		.locator('header')
		.first()
		.getByText(displayName, { exact: true })
		.click();
	await page.getByRole('menuitem', { name: /Đăng xuất/ }).click();
	await page.waitForURL(/\/login/);
}

/** Mở chuông thông báo trên header, trả về popover. */
export async function openNotifications(page: Page): Promise<Locator> {
	await page
		.locator('header')
		.first()
		.getByText('notifications', { exact: true })
		.click();
	const popover = page.locator('.ant-popover:not(.ant-popover-hidden)').last();
	await expect(popover).toBeVisible();
	return popover;
}

/** Chọn một mục trong Select của antd (dropdown đang mở). */
export async function pickOption(
	page: Page,
	select: Locator,
	option: string | RegExp,
): Promise<void> {
	await select.click();
	await page
		.locator(
			'.ant-select-dropdown:not(.ant-select-dropdown-hidden) .ant-select-item-option',
		)
		.filter({ hasText: option })
		.first()
		.click();
}

/** Toast `message` của antd. */
export const toast = (page: Page, text: string | RegExp) =>
	page.locator('.ant-message').getByText(text).first();

export const tableRow = (scope: Locator, text: string | RegExp) =>
	scope.locator('tbody tr.ant-table-row').filter({ hasText: text }).first();
