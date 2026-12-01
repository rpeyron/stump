import { FragmentType, useFragment } from '@stump/graphql'
import { createColumnHelper, OnChangeFn, SortingState } from '@tanstack/react-table'
import { useCallback, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { orderingToTableSort, tableSortToOrdering, useFilterContext } from '@/components/filters'
import { EntityTable, EntityTableProps } from '@/components/table'
import { useBooksLayout } from '@/stores/layout'

import { BookCardActionsMenu, BookCardFragment } from '../BookCard'
import { PopularMediaTag } from '../usePopularMediaTags'
import { buildBookColumns } from '.'
import { defaultColumns } from './columns'

type Props = Omit<EntityTableProps<FragmentType<typeof BookCardFragment>>, 'columns'> & {
	layoutKey?: string
	actionsMenu?: boolean
	popularTags?: PopularMediaTag[]
}

const actionColumnHelper = createColumnHelper<FragmentType<typeof BookCardFragment>>()

// Note: I needed global for book search page
export default function BookTable({
	layoutKey = 'global',
	actionsMenu = false,
	popularTags = [],
	...props
}: Props) {
	const configuration = useBooksLayout(
		layoutKey,
		useShallow((state) => ({
			columns: state.columns,
		})),
	)
	const { ordering, setOrdering } = useFilterContext()
	const actionsColumn = useMemo(
		() =>
			actionColumnHelper.display({
				cell: ({ row: { original } }) => (
					<BookTableActionsCell fragment={original} popularTags={popularTags} />
				),
				header: () => null,
				id: 'book-actions',
				size: 44,
			}),
		[popularTags],
	)

	const columns = useMemo(() => {
		const configuredColumns = configuration.columns?.length
			? buildBookColumns(configuration.columns)
			: defaultColumns
		return actionsMenu ? [...configuredColumns, actionsColumn] : configuredColumns
	}, [configuration.columns, actionsMenu, actionsColumn])

	const handleSetSorting: OnChangeFn<SortingState> = useCallback(
		(updater) => {
			if (typeof updater === 'function') {
				setOrdering(tableSortToOrdering(updater(orderingToTableSort(ordering))))
			} else {
				setOrdering(tableSortToOrdering(updater))
			}
		},
		[ordering, setOrdering],
	)

	const sorting = useMemo(() => orderingToTableSort(ordering), [ordering])

	return (
		<EntityTable
			columns={columns}
			options={{
				setSorting: handleSetSorting,
				sorting,
			}}
			{...props}
		/>
	)
}

function BookTableActionsCell({
	fragment,
	popularTags,
}: {
	fragment: FragmentType<typeof BookCardFragment>
	popularTags: PopularMediaTag[]
}) {
	const book = useFragment(BookCardFragment, fragment)
	return <BookCardActionsMenu fragment={book} inline popularTags={popularTags} />
}
