import { FragmentType, graphql, useFragment } from '@stump/graphql'
import { useLocation } from 'react-router'

import { EntityHeader } from '@/components/sharedLayout'
import { useTranslate } from '@/hooks/useTranslate'
import { usePaths } from '@/paths'

import { useBookHeaderActions } from './useBookHeaderActions'

const fragment = graphql(`
	fragment BookHeader on Media {
		id
		resolvedName
		pages
		extension
		readProgress {
			page
			locator {
				href
			}
		}
		readHistory {
			__typename
		}
		tags {
			id
			name
		}
		series {
			id
			resolvedName
		}
		library {
			id
			name
		}
	}
`)

type Props = {
	fragment: FragmentType<typeof fragment>
	onInfoClick?: () => void
}

// TODO(i8n): localize analysis

export function BookHeader({ fragment: fragmentRef, onInfoClick }: Props) {
	const book = useFragment(fragment, fragmentRef)
	const location = useLocation()
	const paths = usePaths()

	const { translate } = useTranslate()
	const { actions, canManage, dialogs } = useBookHeaderActions(book)

	const tabs = [
		{
			isActive: location.pathname === paths.bookOverview(book.id),
			label: translate('shared.common.overview'),
			to: paths.bookOverview(book.id),
		},
		{
			isActive: location.pathname === paths.bookReadingTimeline(book.id),
			label: translate('shared.readingTimeline.title'),
			to: paths.bookReadingTimeline(book.id),
		},
	]

	return (
		<>
			<EntityHeader
				name={book.resolvedName}
				parents={[
					{
						label: book.library.name,
						to: book.series ? paths.library(book.library.id) : paths.libraryBooks(book.library.id),
					},
					...(book.series
						? [{ label: book.series.resolvedName, to: paths.seriesOverview(book.series.id) }]
						: []),
				]}
				tabs={tabs}
				actions={actions.length ? actions : undefined}
				settingsLink={canManage ? paths.bookManagement(book.id) : undefined}
				onInfoClick={onInfoClick}
			/>

			{dialogs}
		</>
	)
}
