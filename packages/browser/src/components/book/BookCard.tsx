import { getThumbnailTintColor } from '@stump/client'
import { formatBytes } from '@stump/client'
import { Badge, Button, cn, DropdownMenu, ProgressBar, Text } from '@stump/components'
import { FragmentType, graphql, useFragment } from '@stump/graphql'
import { BookOpen, EllipsisVertical, EyeOff, FileText } from 'lucide-react'
import pluralize from 'pluralize'
import { memo, useCallback, useMemo } from 'react'

import { Link } from '@/context'
import { usePreferences } from '@/hooks/usePreferences'
import { useTheme } from '@/hooks/useTheme'
import { useTranslate } from '@/hooks/useTranslate'
import { usePaths } from '@/paths'
import { usePrefetchBooksAfterCursor } from '@/scenes/book/BooksAfterCursor'
import { isEbookExtension, isEbookReadProgress, readProgressPercent } from '@/utils/readingProgress'

import { ThumbnailImage } from '../thumbnail/ThumbnailImage'
import { BookHeaderActionsData, useBookHeaderActions } from './useBookHeaderActions'
import { usePrefetchBook } from './useBookOverview'
import { PopularMediaTag } from './usePopularMediaTags'

export const BookCardFragment = graphql(`
	fragment BookCard on Media {
		id
		resolvedName
		extension
		pages
		size
		status
		thumbnail {
			url
			metadata {
				averageColor
				colors {
					color
					percentage
				}
				thumbhash
			}
			height
			width
		}
		readProgress {
			percentageCompleted
			page
			updatedAt
			locator {
				href
			}
		}
		readHistory {
			__typename
			completedAt
		}
		tags {
			id
			name
		}
		createdAt
		libraryConfig {
			skipBookOverview
		}
	}
`)

type Props = {
	fragment: FragmentType<typeof BookCardFragment>
	readingLink?: boolean
	onSelect?: () => void
	fullWidth?: boolean
	actionsMenu?: boolean
	popularTags?: PopularMediaTag[]
}

const BookCard = memo(function BookCard({
	fragment,
	readingLink,
	onSelect,
	fullWidth = true,
	actionsMenu = false,
	popularTags = [],
}: Props) {
	const data = useFragment(BookCardFragment, fragment)
	const paths = usePaths()

	const {
		preferences: { thumbnailRatio, tagsDisplayCount },
	} = usePreferences()
	const { isDarkVariant, getColor: getThemeColor } = useTheme()

	const prefetchBook = usePrefetchBook()
	const prefetchBooksAfterCursor = usePrefetchBooksAfterCursor()

	const prefetch = useCallback(
		() => Promise.all([prefetchBook(data.id), prefetchBooksAfterCursor(data.id)]),
		[prefetchBook, prefetchBooksAfterCursor, data.id],
	)

	const progress = useMemo(() => {
		if (!data.readProgress && !data.readHistory) {
			return null
		} else if (data.readProgress) {
			const percent = readProgressPercent(data.readProgress, data.pages, data.extension)
			if (percent != null) {
				return percent
			}
		} else if (data.readHistory?.length) {
			return 100
		}

		return null
	}, [data])

	const placeholderData = useMemo(() => {
		const meta = data.thumbnail.metadata
		if (!meta) return undefined
		return {
			averageColor: meta.averageColor,
			colors: meta.colors,
			thumbhash: meta.thumbhash,
		}
	}, [data.thumbnail.metadata])

	const href = useMemo(() => {
		if (onSelect) {
			return undefined
		}

		const shouldSkipOverview = data.libraryConfig?.skipBookOverview === true

		return readingLink || shouldSkipOverview
			? paths.bookReader(data.id, {
					isEpub: isEbookExtension(data.extension),
					page: isEbookExtension(data.extension)
						? undefined
						: (data.readProgress?.page ?? undefined),
				})
			: paths.bookOverview(data.id)
	}, [readingLink, data.id, data.extension, onSelect, data.readProgress, data.libraryConfig, paths])

	const isMissing = data.status === 'MISSING'
	const isEbookProgress = isEbookReadProgress(data.readProgress, data.extension)
	const pagesLeft = data.pages - (data.readProgress?.page || 0)
	const progressPercent = progress ?? 0
	const showActionsMenu = actionsMenu && !onSelect

	const renderSubtitle = () => {
		if (isMissing) {
			return (
				<Text size="xs" className="text-warning uppercase">
					File Missing
				</Text>
			)
		}

		const tags = data.tags || []
		const tagsToShow = tagsDisplayCount === -1 ? tags : tags.slice(0, tagsDisplayCount)
		const remainingTags = tags.length - tagsToShow.length
		const showTags = tagsDisplayCount > 0 && tagsToShow.length > 0

		// Build each piece independently first
		const percentBadge =
			progressPercent > 0 && progressPercent < 100 ? (
				<Text size="xs" variant="muted">
					{progressPercent}%
				</Text>
			) : progressPercent === 100 ? (
				<Text size="xs" variant="muted">
					Completed
				</Text>
			) : null

		const sizeBadge =
			progressPercent === 0 ? (
				<Text size="xs" variant="muted">
					{formatBytes(data.size.valueOf())}
				</Text>
			) : null

		const pagesLeftBadge =
			!isEbookProgress && progressPercent > 0 && progressPercent < 100 ? (
				<Text size="xs" variant="muted">
					{pagesLeft} {pluralize('page', pagesLeft)} left
				</Text>
			) : null

		const tagsBadges = showTags ? (
			<span
				title={tags.map((tag) => tag.name).join(', \n')}
				className="gap-0.5 min-w-0 flex overflow-hidden"
			>
				{tagsToShow.map((tag) => (
					<Text key={tag.id} size="xs" variant="muted" className="line-clamp-1">
						{tag.name}
					</Text>
				))}
				{remainingTags > 0 && (
					<Text size="xs" variant="muted">
						+{remainingTags}
					</Text>
				)}
			</span>
		) : null

		// Layout: [progress% | size] [tags] [pages left]
		return (
			<div className="gap-1 min-w-0 flex items-center justify-between">
				<div className="gap-1 min-w-0 flex flex-shrink-0 items-center whitespace-nowrap">
					{percentBadge}
					{sizeBadge}
				</div>
				{tagsBadges}
				{pagesLeftBadge && (
					<span className="flex-shrink-0 whitespace-nowrap">{pagesLeftBadge}</span>
				)}
			</div>
		)
	}

	const handleClick = onSelect ? () => onSelect() : undefined

	const Comp = href ? Link : 'div'
	const props = href ? { to: href } : {}

	const thumbnailAverageColor = placeholderData?.averageColor
	const backgroundColor = useMemo(() => {
		if (thumbnailAverageColor) {
			return getThumbnailTintColor(thumbnailAverageColor, { dark: isDarkVariant })
		}
		return (
			getThemeColor('thumbnail.stack.series') ??
			(isDarkVariant ? 'oklch(0.35 0.01 52.14)' : 'oklch(0.9 0.01 52.14)')
		)
	}, [thumbnailAverageColor, isDarkVariant, getThemeColor])

	return (
		<div
			onClick={handleClick}
			className={cn(
				'group relative',
				fullWidth ? 'w-full' : 'w-40 sm:w-[10.666rem] md:w-48 shrink-0',
			)}
		>
			<div
				className={cn(
					'-inset-0.5 absolute -z-10 rounded-thumbnail',
					'scale-95 opacity-0 duration-100',
					'group-hover:scale-100 group-hover:opacity-100',
					'group-focus-visible:scale-100 group-focus-visible:opacity-100',
				)}
				style={{ backgroundColor: backgroundColor }}
			/>

			{/* @ts-expect-error: Link and div share the rendered content props */}
			<Comp
				{...props}
				onMouseEnter={prefetch}
				className={cn(
					'gap-1 p-1 relative flex flex-col rounded-lg border border-transparent transition-colors duration-100',
					'focus-visible:outline-none',
					'overflow-hidden',
				)}
			>
				<div className="relative w-full" style={{ aspectRatio: thumbnailRatio }}>
					<ThumbnailImage
						src={data.thumbnail.url}
						alt={data.resolvedName}
						size={{ width: '100%', height: '100%' }}
						placeholderData={placeholderData}
						lazy
						borderAndShadowStyle={{
							shadowColor: 'rgba(0, 0, 0, 0.15)',
							shadowRadius: 2,
						}}
					/>
				</div>

				{progressPercent > 0 && (
					<ProgressBar
						value={progressPercent}
						max={100}
						variant="primary-dark"
						size="sm"
						className="-mt-0.5"
					/>
				)}

				<div className={cn('gap-0.5 px-0.5 flex h-[52px] flex-col', showActionsMenu && 'pr-9')}>
					<Text
						size="sm"
						className="min-w-0 font-medium leading-tight line-clamp-2 whitespace-normal"
					>
						{data.resolvedName}
					</Text>
					{renderSubtitle()}
				</div>
			</Comp>

			{showActionsMenu && <BookCardActionsMenu fragment={data} popularTags={popularTags} />}
		</div>
	)
})

export function BookCardActionsMenu({
	fragment,
	inline = false,
	popularTags = [],
}: {
	fragment: BookHeaderActionsData
	inline?: boolean
	popularTags?: PopularMediaTag[]
}) {
	const paths = usePaths()
	const { translate } = useTranslate()
	const { actions, dialogs, readingActions } = useBookHeaderActions(fragment, true, popularTags)
	const readLabel = readingActions.isReading
		? 'shared.common.continue'
		: readingActions.isPreviouslyCompleted
			? 'shared.common.readAgain'
			: 'shared.common.read'

	return (
		<>
			<DropdownMenu
				align="end"
				contentWrapperClassName="w-60"
				trigger={
					<Button
						variant="secondary"
						size="icon"
						className={inline ? 'size-7' : 'right-2 bottom-7 size-7 shadow-sm absolute z-10'}
						aria-label="More options"
					>
						<EllipsisVertical className="size-4" />
					</Button>
				}
				groups={[
					...actions,
					{
						items: [
							{
								label: translate('shared.common.read'),
								leftIcon: <BookOpen />,
								subItems: [
									{
										label: translate(readLabel),
										href: readingActions.isReading
											? readingActions.links.resume
											: readingActions.links.fromBeginning,
									},
									...(readingActions.isReading
										? [
												{
													label: translate('shared.bookActions.readFromBeginning'),
													href: readingActions.links.fromBeginning,
												},
											]
										: []),
									{
										label: translate('shared.bookActions.readIncognito'),
										leftIcon: <EyeOff />,
										href: readingActions.links.incognito,
									},
									...(readingActions.links.nativePdf
										? [
												{
													label: translate('shared.bookActions.openNativePdf'),
													leftIcon: <FileText />,
													href: readingActions.links.nativePdf,
												},
											]
										: []),
								],
							},
							{
								label: translate('shared.common.overview'),
								leftIcon: <FileText />,
								href: paths.bookOverview(fragment.id),
							},
						],
					},
				]}
			/>
			{dialogs}
		</>
	)
}

export default BookCard
