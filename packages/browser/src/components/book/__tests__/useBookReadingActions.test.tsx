import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import { PropsWithChildren } from 'react'

import { useBookReadingActions } from '../useBookReadingActions'

vi.mock('@stump/client', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@stump/client')>()
	return {
		...actual,
		useGraphQLMutation: (_mutation: unknown, options: { onSuccess?: () => void }) => ({
			mutate: () => options.onSuccess?.(),
		}),
	}
})

vi.mock('@/hooks/useTranslate', () => ({
	useTranslate: () => ({ translate: (key: string) => key }),
}))

vi.mock('@/paths', () => ({
	usePaths: () => ({ bookReader: (id: string) => `/books/${id}/read` }),
}))

describe('useBookReadingActions', () => {
	it('invalidates library and series book lists after a reading mutation', async () => {
		const queryClient = new QueryClient()
		const libraryBooksQuery = queryClient.getQueryCache().build(queryClient, {
			queryKey: ['libraryBooks'],
		})
		const seriesBooksQuery = queryClient.getQueryCache().build(queryClient, {
			queryKey: ['seriesBooks'],
		})
		const unrelatedQuery = queryClient.getQueryCache().build(queryClient, {
			queryKey: ['unrelated'],
		})
		const wrapper = ({ children }: PropsWithChildren) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		)
		const { result } = renderHook(
			() =>
				useBookReadingActions({
					id: 'book-id',
					extension: 'cbz',
					readProgress: null,
					readHistory: null,
				}),
			{ wrapper },
		)

		await act(async () => result.current.completeBook())

		expect(libraryBooksQuery.state.isInvalidated).toBe(true)
		expect(seriesBooksQuery.state.isInvalidated).toBe(true)
		expect(unrelatedQuery.state.isInvalidated).toBe(false)
	})
})
