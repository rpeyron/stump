import { FragmentType, useFragment } from '@stump/graphql'
import { createColumnHelper, OnChangeFn, SortingState } from '@tanstack/react-table'
import { useCallback, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { orderingToTableSort, tableSortToOrdering, useFilterContext } from '@/components/filters'
import { EntityTable, EntityTableProps } from '@/components/table'
import { useBooksLayout } from '@/stores/layout'

import { BookCardActionsMenu, BookCardFragment } from '../BookCard'
import { buildBookColumns } from '.'
import { defaultColumns } from './columns'

type Props = Omit<EntityTableProps<FragmentType<typeof BookCardFragment>>, 'columns'> & {
	layoutKey?: string
	actionsMenu?: boolean
}

const actionColumnHelper = createColumnHelper<FragmentType<typeof BookCardFragment>>()

// Note: I needed global for book search page
export default function BookTable({ layoutKey = 'global', actionsMenu = false, ...props }: Props) {
	const configuration = useBooksLayout(
		layoutKey,
		useShallow((state) => ({
			columns: state.columns,
		})),
	)
	const { ordering, setOrdering } = useFilterContext()

	const columns = useMemo(() => {
		const configuredColumns = configuration.columns?.length
			? buildBookColumns(configuration.columns)
			: defaultColumns
		return actionsMenu ? [...configuredColumns, actionsColumn] : configuredColumns
	}, [configuration.columns, actionsMenu])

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

const actionsColumn = actionColumnHelper.display({
	cell: ({ row: { original } }) => <BookTableActionsCell fragment={original} />,
	header: () => null,
	id: 'book-actions',
	size: 44,
})

function BookTableActionsCell({ fragment }: { fragment: FragmentType<typeof BookCardFragment> }) {
	const book = useFragment(BookCardFragment, fragment)
	return <BookCardActionsMenu fragment={book} inline />
}
