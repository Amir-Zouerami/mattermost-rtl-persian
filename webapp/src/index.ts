import styles from './styles.css?raw';
import fontUrl from './fonts/Vazirmatn-Variable.woff2?url';

const PLUGIN_ID = 'dev.zouerami.mattermost-rtl-persian';
const STYLE_ID = 'mm-rtl-persian-styles';
const STORAGE_PREFIX = 'mm-rtl-persian-enabled';

type TextDirection = 'rtl' | 'ltr' | 'neutral';

const LETTER_REGEX = /\p{L}/u;
const GENERATED_CLASS_NAMES = [
	'mm-rtl-persian-post',
	'mm-rtl-persian-ltr-post',
	'mm-rtl-persian-persian-post',
	'mm-rtl-persian-neutral-post',
	'mm-rtl-persian-rtl-block',
	'mm-rtl-persian-ltr-block',
	'mm-rtl-persian-neutral-block',
];

const DIRECTION_CLASS_BY_DIRECTION: Record<TextDirection, string> = {
	rtl: 'mm-rtl-persian-rtl-block',
	ltr: 'mm-rtl-persian-ltr-block',
	neutral: 'mm-rtl-persian-neutral-block',
};

type DirectionCacheEntry = {
	text: string;
	direction: TextDirection;
};

const directionCache = new WeakMap<HTMLElement, DirectionCacheEntry>();

const IGNORED_DIRECTION_SELECTOR = 'pre, code, kbd, samp, script, style';

// Native message text, plus the reply body rendered by the Best Reply plugin.
const MESSAGE_BODY_SELECTOR = ':is(.post-message__text, .quoted-reply-post__body)';
const QUOTE_CONTENT_SELECTOR = '.quoted-reply-quote__content';
const QUOTE_MESSAGE_SELECTOR = '.quoted-reply-quote__message';

// Quote cards are plain text, so mentions, channels and hashtags get the same
// isolation that Mattermost's link elements get from CSS.
const LRI = '\u2066';
const PDI = '\u2069';
const LTR_REFERENCE_REGEX = /(?<![A-Za-z0-9._/\u2066-])(?:@[A-Za-z0-9]|[~#][A-Za-z])(?:[A-Za-z0-9._-]*[A-Za-z0-9_])?/g;
const ISOLATED_REFERENCE_REGEX = /\u2066([@~#][A-Za-z0-9._-]+)\u2069/g;

// Matches a clock time such as 10:56, 09.29 or ۱۰:۵۶.
const CLOCK_TIME_REGEX = /\p{Nd}\s?[:.h]\s?\p{Nd}{2}/u;

const DIRECTION_TARGETS = [
	MESSAGE_BODY_SELECTOR,
	'#post_textbox',
	'#reply_textbox',
	'#edit_textbox',

	'.focalboard-body .Editable',
	'.focalboard-body textarea',
	'.focalboard-body input.Editable',
	'.focalboard-body .octo-editor-preview',
	'.focalboard-body .octo-editor-preview p',
	'.focalboard-body .MarkdownEditor',
	'.focalboard-body .comment-markdown',
	'.focalboard-body .comment-markdown p',

	'.Kanban .octo-titletext',
	'.Kanban .Label',
	'.Kanban .Label-text',
	'.Kanban .Editable',
	'.Kanban .octo-propertyvalue',
	'.Kanban .Person-item',
	'.Kanban .Button span',
	'.octo-board-header .Label',
	'.octo-board-header .Label-text',
	'.octo-board-header .Editable',
	'.octo-board-body .octo-titletext',
	'.octo-board-body .Label',
	'.octo-board-body .Label-text',
	'.octo-board-body .octo-propertyvalue',
];

const BLOCK_DIRECTION_TARGETS = [
	`${MESSAGE_BODY_SELECTOR} > h1`,
	`${MESSAGE_BODY_SELECTOR} > h2`,
	`${MESSAGE_BODY_SELECTOR} > h3`,
	`${MESSAGE_BODY_SELECTOR} > h4`,
	`${MESSAGE_BODY_SELECTOR} > h5`,
	`${MESSAGE_BODY_SELECTOR} > h6`,
	`${MESSAGE_BODY_SELECTOR} > p`,
	`${MESSAGE_BODY_SELECTOR} > ul.markdown__list`,
	`${MESSAGE_BODY_SELECTOR} > ol.markdown__list`,
	`${MESSAGE_BODY_SELECTOR} blockquote`,
	`${MESSAGE_BODY_SELECTOR} blockquote p`,
	`${MESSAGE_BODY_SELECTOR} .table-responsive`,
	`${MESSAGE_BODY_SELECTOR} .markdown__table th`,
	`${MESSAGE_BODY_SELECTOR} .markdown__table td`,
];

const POST_DIRECTION_SCORE_TARGETS = [
	`${MESSAGE_BODY_SELECTOR} > h1`,
	`${MESSAGE_BODY_SELECTOR} > h2`,
	`${MESSAGE_BODY_SELECTOR} > h3`,
	`${MESSAGE_BODY_SELECTOR} > h4`,
	`${MESSAGE_BODY_SELECTOR} > h5`,
	`${MESSAGE_BODY_SELECTOR} > h6`,
	`${MESSAGE_BODY_SELECTOR} > p`,
	`${MESSAGE_BODY_SELECTOR} > ul.markdown__list`,
	`${MESSAGE_BODY_SELECTOR} > ol.markdown__list`,
	`${MESSAGE_BODY_SELECTOR} > blockquote`,
	`${MESSAGE_BODY_SELECTOR} > .table-responsive`,
];

const PERSIAN_DATE_PARTS_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	year: 'numeric',
});

const PERSIAN_TIME_FORMATTER = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
	hour: '2-digit',
	minute: '2-digit',
	hour12: false,
});

const PERSIAN_RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat('fa-IR', {
	numeric: 'auto',
	style: 'long',
});

const ENGLISH_RELATIVE_TIME_FORMATTER = new Intl.RelativeTimeFormat('en', {
	numeric: 'auto',
	style: 'long',
});

declare global {
	interface Window {
		registerPlugin?: (id: string, plugin: Plugin) => void;
	}
}

type PluginRegistry = {
	registerMainMenuAction?: (text: string, action: () => void, mobileIcon?: unknown) => string;
};

type ReduxStore = {
	getState?: () => {
		entities?: {
			users?: {
				currentUserId?: string;
			};
		};
	};
};

function formatPersianDate(date: Date) {
	const parts = PERSIAN_DATE_PARTS_FORMATTER.formatToParts(date);

	const weekday = parts.find(part => part.type === 'weekday')?.value ?? '';
	const day = parts.find(part => part.type === 'day')?.value ?? '';
	const month = parts.find(part => part.type === 'month')?.value ?? '';
	const year = parts.find(part => part.type === 'year')?.value ?? '';

	return `${weekday} ${day} ${month} ${year}`;
}

function formatRelativeTime(date: Date, locale: 'fa' | 'en') {
	const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000);
	const absSeconds = Math.abs(diffSeconds);

	const divisions: Array<[Intl.RelativeTimeFormatUnit, number]> = [
		['year', 60 * 60 * 24 * 365],
		['month', 60 * 60 * 24 * 30],
		['week', 60 * 60 * 24 * 7],
		['day', 60 * 60 * 24],
		['hour', 60 * 60],
		['minute', 60],
		['second', 1],
	];

	const [unit, secondsInUnit] = divisions.find(([, seconds]) => absSeconds >= seconds) ?? ['second', 1];

	const value = Math.round(diffSeconds / secondsInUnit);
	const formatter = locale === 'fa' ? PERSIAN_RELATIVE_TIME_FORMATTER : ENGLISH_RELATIVE_TIME_FORMATTER;

	return formatter.format(value, unit);
}

function isArabicIndicDigit(codePoint: number) {
	return (codePoint >= 0x0660 && codePoint <= 0x0669) || (codePoint >= 0x06F0 && codePoint <= 0x06F9);
}

function isRtlStrongCharacter(character: string) {
	const codePoint = character.codePointAt(0);

	if (codePoint === undefined || isArabicIndicDigit(codePoint)) {
		return false;
	}

	return (
		(codePoint >= 0x0590 && codePoint <= 0x05FF) ||
		(codePoint >= 0x0600 && codePoint <= 0x06FF) ||
		(codePoint >= 0x0750 && codePoint <= 0x077F) ||
		(codePoint >= 0x08A0 && codePoint <= 0x08FF) ||
		(codePoint >= 0xFB1D && codePoint <= 0xFDFD) ||
		(codePoint >= 0xFE70 && codePoint <= 0xFEFC)
	);
}

function getStrongTextStats(text: string) {
	let rtl = 0;
	let ltr = 0;
	let firstDirection: TextDirection = 'neutral';

	for (const character of text) {
		if (isRtlStrongCharacter(character)) {
			rtl += 1;
			firstDirection = firstDirection === 'neutral' ? 'rtl' : firstDirection;
			continue;
		}

		if (LETTER_REGEX.test(character)) {
			ltr += 1;
			firstDirection = firstDirection === 'neutral' ? 'ltr' : firstDirection;
		}
	}

	return {rtl, ltr, firstDirection};
}

function stripLeadingDirectionalNoise(text: string) {
	let startIndex = 0;

	for (const character of text) {
		if (isRtlStrongCharacter(character) || LETTER_REGEX.test(character)) {
			break;
		}

		startIndex += character.length;
	}

	return text.slice(startIndex);
}

function startsWithShortTechnicalLtrTokenFollowedByRtl(text: string) {
	const normalizedText = stripLeadingDirectionalNoise(text);
	const match = /^[A-Za-z][A-Za-z0-9_.#/+:-]{0,5}\s+/u.exec(normalizedText);

	if (!match) {
		return false;
	}

	return hasRtlStrongText(normalizedText.slice(match[0].length));
}

function getTextDirection(text: string): TextDirection {
	const stats = getStrongTextStats(text);

	if (stats.firstDirection === 'neutral') {
		return 'neutral';
	}

	if (
		stats.firstDirection === 'ltr' &&
		stats.rtl > stats.ltr &&
		startsWithShortTechnicalLtrTokenFollowedByRtl(text)
	) {
		return 'rtl';
	}

	return stats.firstDirection;
}

function getWeightedPostDirection(messageText: HTMLElement): TextDirection {
	let rtlScore = 0;
	let ltrScore = 0;
	let inheritedDirection: TextDirection = 'neutral';

	messageText.querySelectorAll<HTMLElement>(POST_DIRECTION_SCORE_TARGETS.join(',')).forEach(element => {
		if (element.closest(MESSAGE_BODY_SELECTOR) !== messageText) {
			return;
		}

		const trimmedText = getDirectionalText(element);

		if (!trimmedText) {
			return;
		}

		const ownDirection = getTextDirection(trimmedText);
		const direction = ownDirection === 'neutral' ? inheritedDirection : ownDirection;

		if (direction === 'neutral') {
			return;
		}

		const weight = getPostDirectionWeight(element);

		if (direction === 'rtl') {
			rtlScore += weight;
		} else {
			ltrScore += weight;
		}

		if (ownDirection !== 'neutral') {
			inheritedDirection = ownDirection;
		}
	});

	if (rtlScore === 0 && ltrScore === 0) {
		return getTextDirection(getDirectionalText(messageText));
	}

	if (rtlScore >= ltrScore) {
		return 'rtl';
	}

	return 'ltr';
}

function getPostDirectionWeight(element: HTMLElement) {
	if (element.matches('ol.markdown__list, ul.markdown__list')) {
		const directListItems = element.querySelectorAll(':scope > li').length;
		return Math.max(1, Math.min(4, directListItems));
	}

	if (element.matches('blockquote, .table-responsive')) {
		return 2;
	}

	if (element.matches('h1, h2, h3')) {
		return 1.25;
	}

	return 1;
}

function hasRtlStrongText(text: string) {
	return getStrongTextStats(text).rtl > 0;
}

function hasLetter(text: string) {
	return LETTER_REGEX.test(text);
}

function getDirectionalText(element: HTMLElement) {
	let text = '';
	const walker = document.createTreeWalker(
		element,
		NodeFilter.SHOW_TEXT,
		{
			acceptNode(node) {
				const parent = node.parentElement;

				if (parent?.closest(IGNORED_DIRECTION_SELECTOR)) {
					return NodeFilter.FILTER_REJECT;
				}

				return NodeFilter.FILTER_ACCEPT;
			},
		},
	);

	let node = walker.nextNode();

	while (node) {
		text += `${node.textContent ?? ''} `;
		node = walker.nextNode();
	}

	return text.replace(/\s+/g, ' ').trim();
}

function removeReferenceIsolation(text: string) {
	return text.replace(ISOLATED_REFERENCE_REGEX, '$1');
}

// Edits text nodes in place so that React keeps ownership of them.
function setReferenceIsolation(element: HTMLElement, isolate: boolean) {
	element.childNodes.forEach(node => {
		if (node.nodeType !== Node.TEXT_NODE) {
			return;
		}

		const current = node.nodeValue ?? '';
		const plain = removeReferenceIsolation(current);
		const next = isolate ? plain.replace(LTR_REFERENCE_REGEX, `${LRI}$&${PDI}`) : plain;

		if (next !== current) {
			node.nodeValue = next;
		}
	});
}

function addClassIfMissing(element: HTMLElement, className: string) {
	if (!element.classList.contains(className)) {
		element.classList.add(className);
	}
}

function removeClassIfPresent(element: HTMLElement, className: string) {
	if (element.classList.contains(className)) {
		element.classList.remove(className);
	}
}

function setAttributeIfChanged(element: HTMLElement, name: string, value: string) {
	if (element.getAttribute(name) !== value) {
		element.setAttribute(name, value);
	}
}

function removeAttributeIfPresent(element: HTMLElement, name: string) {
	if (element.hasAttribute(name)) {
		element.removeAttribute(name);
	}
}

function setTextContentIfChanged(element: HTMLElement, text: string) {
	if ((element.textContent ?? '') !== text) {
		element.textContent = text;
	}
}

function hasExpectedDirectionalState(element: HTMLElement, direction: TextDirection) {
	if (direction === 'neutral') {
		return !element.classList.contains('mm-rtl-persian-rtl-block') &&
			!element.classList.contains('mm-rtl-persian-ltr-block') &&
			!element.classList.contains('mm-rtl-persian-neutral-block') &&
			!element.hasAttribute('dir');
	}

	const expectedClassName = DIRECTION_CLASS_BY_DIRECTION[direction];
	const unexpectedClassName = direction === 'rtl' ? 'mm-rtl-persian-ltr-block' : 'mm-rtl-persian-rtl-block';

	return element.classList.contains(expectedClassName) &&
		!element.classList.contains(unexpectedClassName) &&
		!element.classList.contains('mm-rtl-persian-neutral-block') &&
		element.getAttribute('dir') === direction;
}

function setDirectionalClass(element: HTMLElement, direction: TextDirection) {
	if (direction === 'neutral') {
		removeClassIfPresent(element, 'mm-rtl-persian-rtl-block');
		removeClassIfPresent(element, 'mm-rtl-persian-ltr-block');
		removeClassIfPresent(element, 'mm-rtl-persian-neutral-block');
		removeAttributeIfPresent(element, 'dir');
		return;
	}

	const expectedClassName = DIRECTION_CLASS_BY_DIRECTION[direction];
	const unexpectedClassName = direction === 'rtl' ? 'mm-rtl-persian-ltr-block' : 'mm-rtl-persian-rtl-block';

	removeClassIfPresent(element, unexpectedClassName);
	removeClassIfPresent(element, 'mm-rtl-persian-neutral-block');
	addClassIfMissing(element, expectedClassName);
	setAttributeIfChanged(element, 'dir', direction);
}

class Plugin {
	private observer?: MutationObserver;
	private relativeTimeInterval?: number;
	private scheduled = false;
	private storageKey = `${STORAGE_PREFIX}:unknown`;

	public initialize(registry?: PluginRegistry, store?: ReduxStore) {
		const currentUserId = store?.getState?.()?.entities?.users?.currentUserId ?? 'unknown';
		this.storageKey = `${STORAGE_PREFIX}:${currentUserId}`;

		this.injectStyles();

		registry?.registerMainMenuAction?.('Toggle Persian RTL', () => {
			this.setEnabled(!this.isEnabled());
		});

		this.setEnabled(this.isEnabled());

		this.observer = new MutationObserver(records => {
			if (records.some(record => this.shouldReactToMutation(record))) {
				this.scheduleApply();
			}
		});

		this.observer.observe(document.body, {
			childList: true,
			subtree: true,
		});
	}

	public uninitialize() {
		this.observer?.disconnect();

		if (this.relativeTimeInterval) {
			window.clearInterval(this.relativeTimeInterval);
			this.relativeTimeInterval = undefined;
		}

		document.body.classList.remove('mm-rtl-persian-enabled');
		document.getElementById(STYLE_ID)?.remove();
		this.restoreTimestamps();
		this.removeGeneratedClasses();
	}

	private injectStyles() {
		if (document.getElementById(STYLE_ID)) {
			return;
		}

		const style = document.createElement('style');
		style.id = STYLE_ID;
		style.textContent = styles.replaceAll('__MM_RTL_PERSIAN_FONT_URL__', fontUrl);
		document.head.appendChild(style);
	}

	private isEnabled() {
		return localStorage.getItem(this.storageKey) !== 'false';
	}

	private setEnabled(enabled: boolean) {
		localStorage.setItem(this.storageKey, String(enabled));
		document.body.classList.toggle('mm-rtl-persian-enabled', enabled);

		if (enabled) {
			if (!this.relativeTimeInterval) {
				this.relativeTimeInterval = window.setInterval(() => {
					this.scheduleApply();
				}, 60_000);
			}

			this.apply();
			return;
		}

		if (this.relativeTimeInterval) {
			window.clearInterval(this.relativeTimeInterval);
			this.relativeTimeInterval = undefined;
		}

		this.restoreTimestamps();
		this.removeGeneratedClasses();
	}

	private shouldReactToMutation(record: MutationRecord) {
		if (record.type !== 'childList') {
			return false;
		}

		const targetElement = record.target instanceof HTMLElement ? record.target : record.target.parentElement;

		if (targetElement?.closest('.post__time[data-mm-rtl-persian-localized="true"]')) {
			return false;
		}

		return true;
	}

	private scheduleApply() {
		if (this.scheduled || !this.isEnabled()) {
			return;
		}

		this.scheduled = true;

		window.requestAnimationFrame(() => {
			this.scheduled = false;
			this.apply();
		});
	}

	private apply() {
		this.applyDirectionAttributes(document.body);
		this.classifyPosts();
		this.classifyDirectionalBlocks();
		this.classifyQuotes();
		this.localizeTimestamps();
	}

	private applyDirectionAttributes(root: ParentNode) {
		root.querySelectorAll<HTMLElement>(DIRECTION_TARGETS.join(',')).forEach(element => {
			if (!element.hasAttribute('dir')) {
				element.setAttribute('dir', 'auto');
			}
		});
	}

	private classifyPosts() {
		document.querySelectorAll<HTMLElement>('.post').forEach(post => {
			const messageText = post.querySelector<HTMLElement>(MESSAGE_BODY_SELECTOR);
			const trimmedText = getDirectionalText(messageText ?? post);

			if (!trimmedText) {
				post.classList.remove('mm-rtl-persian-post', 'mm-rtl-persian-ltr-post', 'mm-rtl-persian-persian-post', 'mm-rtl-persian-neutral-post');
				return;
			}

			const direction = messageText ? getWeightedPostDirection(messageText) : getTextDirection(trimmedText);
			const hasRtl = hasRtlStrongText(trimmedText);
			const isNeutral = !hasRtl && !hasLetter(trimmedText);

			post.classList.toggle('mm-rtl-persian-post', direction === 'rtl' || isNeutral);
			post.classList.toggle('mm-rtl-persian-ltr-post', direction === 'ltr');
			post.classList.toggle('mm-rtl-persian-persian-post', hasRtl);
			post.classList.toggle('mm-rtl-persian-neutral-post', isNeutral);
		});
	}

	private classifyDirectionalBlocks() {
		document.querySelectorAll<HTMLElement>(MESSAGE_BODY_SELECTOR).forEach(messageText => {
			this.clearListItemDirectionalState(messageText);

			let inheritedDirection: TextDirection = 'neutral';

			messageText.querySelectorAll<HTMLElement>(BLOCK_DIRECTION_TARGETS.join(',')).forEach(element => {
				if (element.closest(MESSAGE_BODY_SELECTOR) !== messageText) {
					return;
				}

				const trimmedText = getDirectionalText(element);
				const ownDirection = getTextDirection(trimmedText);
				const direction = trimmedText && ownDirection === 'neutral' ? inheritedDirection : ownDirection;
				const cached = directionCache.get(element);

				if (cached?.text === trimmedText && cached.direction === direction && hasExpectedDirectionalState(element, direction)) {
					if (direction !== 'neutral') {
						inheritedDirection = direction;
					}

					return;
				}

				directionCache.set(element, {text: trimmedText, direction});
				setDirectionalClass(element, direction);

				if (direction !== 'neutral') {
					inheritedDirection = direction;
				}
			});
		});
	}

	// Covers quotes in posts, link previews and the composer, so it is not scoped to .post.
	private classifyQuotes() {
		document.querySelectorAll<HTMLElement>(QUOTE_CONTENT_SELECTOR).forEach(content => {
			const message = content.querySelector<HTMLElement>(QUOTE_MESSAGE_SELECTOR);
			const direction = message ? getTextDirection(removeReferenceIsolation(getDirectionalText(message))) : 'neutral';

			if (message) {
				setReferenceIsolation(message, direction === 'rtl');
			}

			if (direction === 'neutral') {
				removeAttributeIfPresent(content, 'dir');
				return;
			}

			setAttributeIfChanged(content, 'dir', direction);
		});
	}

	private clearListItemDirectionalState(messageText: HTMLElement) {
		messageText.querySelectorAll<HTMLElement>('ol.markdown__list > li, ul.markdown__list > li').forEach(listItem => {
			const hadGeneratedDirectionClass =
				listItem.classList.contains('mm-rtl-persian-rtl-block') ||
				listItem.classList.contains('mm-rtl-persian-ltr-block') ||
				listItem.classList.contains('mm-rtl-persian-neutral-block');

			if (!hadGeneratedDirectionClass) {
				return;
			}

			removeClassIfPresent(listItem, 'mm-rtl-persian-rtl-block');
			removeClassIfPresent(listItem, 'mm-rtl-persian-ltr-block');
			removeClassIfPresent(listItem, 'mm-rtl-persian-neutral-block');

			const dir = listItem.getAttribute('dir');

			if (dir === 'rtl' || dir === 'ltr') {
				removeAttributeIfPresent(listItem, 'dir');
			}

			directionCache.delete(listItem);
		});
	}

	private localizeTimestamps() {
		const showRelativeTime = true;

		document
			.querySelectorAll<HTMLTimeElement>('.post .post__header > .badges-wrapper .post__permalink .post__time')
			.forEach(timeElement => {
				const post = timeElement.closest<HTMLElement>('.post');

				if (!post) {
					return;
				}

				/**
				 * Important:
				 * same--root / same--user are grouped follow-up messages.
				 * Mattermost may create/show their timestamp on hover.
				 * Do not localize those, otherwise the hover timestamp gets huge
				 * and can go out of view.
				 */
				if (post.classList.contains('same--root') || post.classList.contains('same--user')) {
					this.restoreTimestamp(timeElement);
					return;
				}

				const badgesWrapper = timeElement.closest('.badges-wrapper');

				if (!badgesWrapper || !badgesWrapper.parentElement?.classList.contains('post__header')) {
					return;
				}

				const datetime = timeElement.getAttribute('datetime');

				if (!datetime) {
					return;
				}

				const date = new Date(datetime);

				if (Number.isNaN(date.getTime())) {
					return;
				}

				if (timeElement.dataset.mmRtlPersianLocalized !== 'true') {
					timeElement.dataset.mmRtlPersianOriginalText = timeElement.textContent ?? '';
					timeElement.dataset.mmRtlPersianLocalized = 'true';
				}

				const shouldUsePersianTime = post.classList.contains('mm-rtl-persian-persian-post') || post.classList.contains('mm-rtl-persian-post');

				if (shouldUsePersianTime) {
					const persianTime = PERSIAN_TIME_FORMATTER.format(date);
					const persianDate = formatPersianDate(date);

					const localizedText = showRelativeTime
						? `${formatRelativeTime(date, 'fa')} - ${persianTime} - ${persianDate}`
						: `${persianTime} - ${persianDate}`;

					setTextContentIfChanged(timeElement, localizedText);
					setAttributeIfChanged(timeElement, 'dir', 'rtl');
					return;
				}

				const originalText = timeElement.dataset.mmRtlPersianOriginalText || timeElement.textContent || '';

				// Thread views already show a relative label ("1 hour ago"), so only a
				// clock time is worth keeping next to ours.
				let localizedText = originalText;

				if (showRelativeTime) {
					const relativeTime = formatRelativeTime(date, 'en');
					localizedText = CLOCK_TIME_REGEX.test(originalText) ? `${relativeTime} - ${originalText}` : relativeTime;
				}

				setTextContentIfChanged(timeElement, localizedText);
				setAttributeIfChanged(timeElement, 'dir', 'ltr');
			});
	}

	private restoreTimestamp(timeElement: HTMLTimeElement) {
		const originalText = timeElement.dataset.mmRtlPersianOriginalText;

		if (originalText) {
			setTextContentIfChanged(timeElement, originalText);
		}

		delete timeElement.dataset.mmRtlPersianOriginalText;
		delete timeElement.dataset.mmRtlPersianLocalized;
		removeAttributeIfPresent(timeElement, 'dir');
	}

	private restoreTimestamps() {
		document
			.querySelectorAll<HTMLTimeElement>('.post__time[data-mm-rtl-persian-localized="true"]')
			.forEach(timeElement => {
				this.restoreTimestamp(timeElement);
			});
	}

	private removeGeneratedClasses() {
		document.querySelectorAll<HTMLElement>(QUOTE_CONTENT_SELECTOR).forEach(content => {
			removeAttributeIfPresent(content, 'dir');
		});

		document.querySelectorAll<HTMLElement>(QUOTE_MESSAGE_SELECTOR).forEach(message => {
			setReferenceIsolation(message, false);
		});

		document.querySelectorAll<HTMLElement>(GENERATED_CLASS_NAMES.map(className => `.${className}`).join(',')).forEach(element => {
			element.classList.remove(...GENERATED_CLASS_NAMES);
		});
	}
}

window.registerPlugin?.(PLUGIN_ID, new Plugin());
