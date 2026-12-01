import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'

import BookCard, { BookCardActionsMenu } from '../BookCard'

vi.mock('@stump/graphql', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@stump/graphql')>()
	return {
		...actual,
		useFragment: (_fragment: unknown, data: unknown) => data,
	}
})

vi.mock('@/hooks/useTranslate', () => ({
	useTranslate: () => ({
		t: (key: string) => key,
		translate: (key: string) => key,
	}),
}))

vi.mock('@/paths', () => ({
	usePaths: () => ({
		bookOverview: (id: string) => `/books/${id}`,
		bookReader: (id: string) => `/books/${id}/read`,
	}),
}))

vi.mock('@/context', () => ({
	Link: ({ children, to, ...props }: React.PropsWithChildren<{ to: string }>) => (
		<a href={to} {...props}>
			{children}
		</a>
	),
}))

vi.mock('@/hooks/usePreferences', () => ({
	usePreferences: () => ({ preferences: { thumbnailRatio: 0.7 } }),
}))

vi.mock('@/hooks/useTheme', () => ({
	useTheme: () => ({ isDarkVariant: false, getColor: () => undefined }),
}))

vi.mock('@/scenes/book/BooksAfterCursor', () => ({
	usePrefetchBooksAfterCursor: () => vi.fn(),
}))

vi.mock('@/components/thumbnail/ThumbnailImage', () => ({
	ThumbnailImage: () => <div data-testid="book-thumbnail" />,
}))

vi.mock('../useBookOverview', () => ({
	usePrefetchBook: () => vi.fn(),
}))

vi.mock('../useBookHeaderActions', () => ({
	BookHeaderActionsFragment: {},
	useBookHeaderActions: () => ({
		actions: [
			{
				items: [
					{
						label: 'Tags',
						subItems: [{ label: 'Popular tag', keepOpen: true }],
					},
				],
			},
		],
		dialogs: null,
		readingActions: {
			isReading: false,
			isPreviouslyCompleted: false,
			links: {
				fromBeginning: '/books/book-id/read',
				incognito: '/books/book-id/read?incognito=true',
				resume: '/books/book-id/read',
			},
		},
	}),
}))

describe('BookCardActionsMenu', () => {
	it('renders a visible trigger and opens the book actions', async () => {
		const user = userEvent.setup()
		render(
			<MemoryRouter>
				<BookCardActionsMenu fragment={{ id: 'book-id', resolvedName: 'Sample Book' } as never} />
			</MemoryRouter>,
		)

		const trigger = screen.getByRole('button', { name: 'More options' })
		expect(trigger).toBeVisible()
		expect(trigger).toHaveClass('right-2', 'bottom-7', 'absolute')

		await user.click(trigger)
		expect(await screen.findByText('shared.common.overview')).toBeVisible()
	})

	it('keeps the menu open after choosing a keepOpen item', async () => {
		const user = userEvent.setup()
		render(
			<MemoryRouter>
				<BookCardActionsMenu fragment={{ id: 'book-id', resolvedName: 'Sample Book' } as never} />
			</MemoryRouter>,
		)

		const trigger = screen.getByRole('button', { name: 'More options' })
		await user.click(trigger)
		await user.click(await screen.findByText('Tags'))
		await user.click(await screen.findByText('Popular tag'))

		expect(trigger).toHaveAttribute('aria-expanded', 'true')
	})

	it('shows the trigger on a card when actionsMenu is enabled', () => {
		const fragment = {
			id: 'book-id',
			resolvedName: 'Sample Book',
			extension: 'pdf',
			pages: 100,
			size: 1024,
			status: 'READY',
			thumbnail: { url: '/cover.jpg', metadata: null, height: 300, width: 200 },
			readProgress: null,
			readHistory: [],
			createdAt: '2026-01-01T00:00:00Z',
			libraryConfig: { skipBookOverview: true },
		} as never

		const { rerender } = render(
			<MemoryRouter>
				<BookCard fragment={fragment} actionsMenu />
			</MemoryRouter>,
		)

		expect(screen.getByRole('button', { name: 'More options' })).toBeVisible()

		rerender(
			<MemoryRouter>
				<BookCard fragment={fragment} />
			</MemoryRouter>,
		)
		expect(screen.queryByRole('button', { name: 'More options' })).not.toBeInTheDocument()
	})
})
