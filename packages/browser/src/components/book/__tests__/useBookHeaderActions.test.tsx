import { UserPermission } from '@stump/graphql'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'

import { useBookHeaderActions } from '../useBookHeaderActions'

const mockPermissionState = vi.hoisted(() => ({
	canEditMetadata: false,
	editMetadataPermission: '',
	tagMutations: [] as unknown[],
}))

vi.mock('@stump/client', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@stump/client')>()
	return {
		...actual,
		useGraphQLMutation: () => ({
			mutate: (variables: unknown) => mockPermissionState.tagMutations.push(variables),
			isPending: false,
		}),
		useSDK: () => ({ sdk: { media: { downloadURL: () => '/download' } } }),
	}
})

vi.mock('@/context', () => ({
	useAppContext: () => ({
		checkPermission: (permission: string) =>
			permission === mockPermissionState.editMetadataPermission &&
			mockPermissionState.canEditMetadata,
	}),
}))

vi.mock('@/hooks/useTranslate', () => ({
	useTranslate: () => ({
		t: (key: string) => key,
		translate: (key: string) => key,
	}),
}))

vi.mock('@/paths', () => ({
	usePaths: () => ({ bookReader: (id: string) => `/books/${id}/read` }),
}))

vi.mock('../useBookThumbnailActions', () => ({
	useBookThumbnailActions: () => ({ canUpload: false, dialogs: null }),
}))

vi.mock('../useBookReadingActions', () => ({
	useBookReadingActions: () => ({
		isReading: false,
		isPreviouslyCompleted: false,
		isUntouched: true,
		links: { fromBeginning: '/read', resume: '/read', incognito: '/read?incognito=true' },
		completeBook: vi.fn(),
		deleteCurrentSession: vi.fn(),
		deleteReadHistory: vi.fn(),
	}),
}))

describe('useBookHeaderActions', () => {
	beforeEach(() => {
		mockPermissionState.canEditMetadata = false
		mockPermissionState.editMetadataPermission = UserPermission.EditMetadata
		mockPermissionState.tagMutations = []
	})

	it('adds tag management to the card menu only with EditMetadata permission', () => {
		const queryClient = new QueryClient()
		const wrapper = ({ children }: React.PropsWithChildren) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		)
		const book = {
			id: 'book-id',
			resolvedName: 'Sample Book',
			pages: 100,
			extension: 'cbz',
			tags: [],
			readProgress: null,
			readHistory: [],
		} as never

		const { result, rerender } = renderHook(() => useBookHeaderActions(book, true), { wrapper })
		const itemsWithoutPermission = result.current.actions.flatMap(
			(group) => group.items as { label: string; subItems?: { label: string }[] }[],
		)
		expect(
			itemsWithoutPermission.some((item) => item.label === 'webApp.bookOverviewScene.tags.title'),
		).toBe(false)

		mockPermissionState.canEditMetadata = true
		rerender()
		const itemsWithPermission = result.current.actions.flatMap(
			(group) => group.items as { label: string; subItems?: { label: string }[] }[],
		)
		const tagMenu = itemsWithPermission.find(
			(item) => item.label === 'webApp.bookOverviewScene.tags.title',
		)
		expect(tagMenu?.subItems?.[0]?.label).toBe('webApp.bookOverviewScene.tags.edit')
	})

	it('separates edit from the ten popular tags and toggles a tag directly', () => {
		mockPermissionState.canEditMetadata = true
		const queryClient = new QueryClient()
		const wrapper = ({ children }: React.PropsWithChildren) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		)
		const popularTags = Array.from({ length: 10 }, (_, index) => ({
			id: index + 1,
			name: `Tag ${index + 1}`,
			mediaCount: 100 - index,
		}))
		const book = {
			id: 'book-id',
			resolvedName: 'Sample Book',
			pages: 100,
			extension: 'cbz',
			tags: [],
			readProgress: null,
			readHistory: [],
		} as never
		const { result } = renderHook(() => useBookHeaderActions(book, true, popularTags), { wrapper })
		const items = result.current.actions.flatMap(
			(group) =>
				group.items as {
					label: string
					subItems?: {
						label: string
						leftIcon?: React.ReactNode
						keepOpen?: boolean
						separatorAfter?: boolean
						onClick?: () => void
					}[]
				}[],
		)
		const tagMenu = items.find((item) => item.label === 'webApp.bookOverviewScene.tags.title')
		const subItems = tagMenu?.subItems ?? []

		expect(subItems).toHaveLength(11)
		expect(subItems[0]?.label).toBe('webApp.bookOverviewScene.tags.edit')
		expect(subItems[0]?.separatorAfter).toBe(true)
		expect(subItems[1]?.leftIcon).toMatchObject({ type: 'span', props: { className: 'size-4' } })
		expect(subItems[1]?.keepOpen).toBe(true)
		expect(subItems.slice(1).map((item) => item.label)).toEqual(popularTags.map((tag) => tag.name))

		act(() => subItems[1]?.onClick?.())
		expect(mockPermissionState.tagMutations.at(-1)).toEqual({
			id: 'book-id',
			tags: ['Tag 1'],
		})
	})
})
