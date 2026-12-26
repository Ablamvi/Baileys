import { proto } from 'protococktail'
import { DEFAULT_CONNECTION_CONFIG } from '../../Defaults'
import { initAuthCreds } from '../../Utils/auth-utils'
import { Browsers } from '../../Utils/browser-utils'
import {
	buildPairingQRData,
	getCompanionPlatformId,
	getPairingCodePlatform
} from '../../Utils/companion-reg-client-utils'
import { generateRegistrationNode } from '../../Utils/validate-connection'

describe('Android companion pairing identity', () => {
	it('uses the Chrome companion ID while keeping the Android phone display', () => {
		const browser = Browsers.androidPhone('Chrome')
		expect(getCompanionPlatformId(browser)).toBe('1')
		expect(getPairingCodePlatform(browser)).toEqual({ id: '1', display: 'Android (Chrome)' })
	})

	it('embeds the Chrome companion ID in the Android pairing QR', () => {
		const qr = buildPairingQRData('ref', 'noise', 'identity', 'adv', Browsers.androidPhone('Chrome'))
		expect(qr.split('#')[1]?.split(',')[4]).toBe('1')
	})
})

describe('generateRegistrationNode', () => {
	it('uses an Android 15 phone companion identity by default', () => {
		const payload = generateRegistrationNode(initAuthCreds(), DEFAULT_CONNECTION_CONFIG)
		const props = proto.DeviceProps.decode(payload.devicePairingData!.deviceProps!)
		expect(DEFAULT_CONNECTION_CONFIG.browser).toEqual(Browsers.androidPhone('Chrome'))
		expect(payload.userAgent?.platform).toBe(proto.ClientPayload.UserAgent.Platform.ANDROID)
		expect(payload.userAgent?.osVersion).toBe('15')
		expect(payload.webInfo).toBeNull()
		expect(props.os).toBe('Chrome')
		expect(props.platformType).toBe(proto.DeviceProps.PlatformType.ANDROID_PHONE)
	})

	it('uses the macOS user-agent identity for non-Android profiles', () => {
		const payload = generateRegistrationNode(initAuthCreds(), {
			...DEFAULT_CONNECTION_CONFIG,
			browser: Browsers.macOS('Chrome')
		})
		expect(payload.userAgent?.platform).toBe(proto.ClientPayload.UserAgent.Platform.MACOS)
		expect(payload.userAgent?.device).toBe('Mac')
		expect(payload.userAgent?.osVersion).toBe('14.4.1')
		expect(payload.userAgent?.osBuildNumber).toBe('23E224')
	})

	it('advertises group history support in the companion history sync config, as WA Web does', () => {
		const payload = generateRegistrationNode(initAuthCreds(), DEFAULT_CONNECTION_CONFIG)
		const props = proto.DeviceProps.decode(payload.devicePairingData!.deviceProps!)
		expect(props.historySyncConfig?.supportGroupHistory).toBe(true)
		expect(props.historySyncConfig?.supportMessageAssociation).toBe(true)
	})

	it.each([
		['macOS', Browsers.macOS('Desktop'), proto.ClientPayload.WebInfo.WebSubPlatform.WEB_BROWSER],
		['Windows', Browsers.windows('Desktop'), proto.ClientPayload.WebInfo.WebSubPlatform.WIN_HYBRID]
	])('asks for full history as %s Desktop with a sub-platform WhatsApp accepts', (_, browser, webSubPlatform) => {
		const payload = generateRegistrationNode(initAuthCreds(), {
			...DEFAULT_CONNECTION_CONFIG,
			browser,
			syncFullHistory: true
		})
		expect(payload.webInfo?.webSubPlatform).toBe(webSubPlatform)

		const props = proto.DeviceProps.decode(payload.devicePairingData!.deviceProps!)
		expect(props.platformType).toBe(proto.DeviceProps.PlatformType.DESKTOP)
		expect(props.requireFullSync).toBe(true)
	})
})
