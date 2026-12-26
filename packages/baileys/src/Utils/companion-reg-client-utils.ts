import type { WABrowserDescription } from '../Types'

/** WhatsApp's number for each app that can be linked, used in QR codes and pairing codes. */
export enum CompanionWebClientType {
	/** Not known. */
	UNKNOWN = 0,
	/** Chrome. */
	CHROME = 1,
	/** Edge. */
	EDGE = 2,
	/** Firefox. */
	FIREFOX = 3,
	/** Internet Explorer. */
	IE = 4,
	/** Opera. */
	OPERA = 5,
	/** Safari. */
	SAFARI = 6,
	/** The desktop app, except on Windows. */
	ELECTRON = 7,
	/** The desktop app on Windows. */
	UWP = 8,
	/** Any other app. */
	OTHER_WEB_CLIENT = 9
}

const BROWSER_TO_COMPANION_WEB_CLIENT: Record<string, CompanionWebClientType> = {
	Chrome: CompanionWebClientType.CHROME,
	Edge: CompanionWebClientType.EDGE,
	Firefox: CompanionWebClientType.FIREFOX,
	IE: CompanionWebClientType.IE,
	Opera: CompanionWebClientType.OPERA,
	Safari: CompanionWebClientType.SAFARI
}

/**
 * Finds WhatsApp's number for a `browser` option.
 *
 * @param browser - the option
 * @returns the number
 */
export const getCompanionWebClientType = ([os, browserName]: WABrowserDescription): CompanionWebClientType => {
	// Android companion profiles are browser-first: ['Chrome', 'Android', '15'].
	// Desktop profiles remain OS-first: ['Mac OS', 'Chrome', '14.4.1'].
	const name = browserName.toLocaleLowerCase().includes('android') ? os : browserName
	if (name === 'Desktop') {
		return os === 'Windows' ? CompanionWebClientType.UWP : CompanionWebClientType.ELECTRON
	}

	return BROWSER_TO_COMPANION_WEB_CLIENT[name] || CompanionWebClientType.OTHER_WEB_CLIENT
}

/**
 * Like {@link getCompanionWebClientType}, but gives text, as stanzas need it.
 *
 * @param browser - the `browser` option
 * @returns the number as text
 */
export const getCompanionPlatformId = (browser: WABrowserDescription): string => {
	return getCompanionWebClientType(browser).toString()
}

/**
 * The platform fields of a pairing-code request.
 * Android browser descriptions are browser-first; other descriptions are OS-first.
 */
export const getPairingCodePlatform = (browser: WABrowserDescription): { id: string; display: string } => {
	const isAndroid = browser[1].toLocaleLowerCase().includes('android')
	return {
		id: getCompanionPlatformId(browser),
		display: isAndroid ? `${browser[0]} (${browser[1]})` : `${browser[1]} (${browser[0]})`
	}
}

/**
 * Builds the text of a QR code.
 *
 * @param ref - the reference WhatsApp sent
 * @param noiseKeyB64 - your public noise key, as base64
 * @param identityKeyB64 - your public identity key, as base64
 * @param advB64 - `advSecretKey` of the credentials
 * @param browser - the `browser` option
 * @returns the text to show as a QR code
 */
export const buildPairingQRData = (
	ref: string,
	noiseKeyB64: string,
	identityKeyB64: string,
	advB64: string,
	browser: WABrowserDescription
): string => {
	return (
		'https://wa.me/settings/linked_devices#' +
		[ref, noiseKeyB64, identityKeyB64, advB64, getCompanionPlatformId(browser)].join(',')
	)
}
