import { useGraphQLMutation, useSDK } from '@stump/client'
import { type DropdownItemGroup } from '@stump/components'
import { graphql, Media, UserPermission } from '@stump/graphql'
import {
	BookMinus,
	BookOpenCheck,
	BookX,
	Check,
	Download,
	FileSearch,
	Image,
	ImagePlus,
	ImageUp,
	Pencil,
	Send,
	Tag,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { useAppContext } from '@/context'
import { useTranslate } from '@/hooks/useTranslate'

import { BookTag, BookTagEditorDialog, useBookTagEditor } from './BookTagEditor'
import DeleteHistoryConfirmation from './DeleteHistoryConfirmation'
import EmailBookDialog from './EmailBookDialog'
import { useBookReadingActions } from './useBookReadingActions'
import { useBookThumbnailActions } from './useBookThumbnailActions'
import { PopularMediaTag } from './usePopularMediaTags'

const analyzeMutation = graphql(`
	mutation BookHeaderAnalyze($id: ID!) {
		analyzeMedia(id: $id)
	}
`)

const MANAGE_PERMISSIONS = [
	UserPermission.ManageLibrary,
	UserPermission.EditThumbnails,
	UserPermission.EditMetadata,
]

export type BookHeaderActionsData = Pick<Media, 'id' | 'resolvedName' | 'pages' | 'extension'> &
	Parameters<typeof useBookReadingActions>[0] & { tags: BookTag[] }

export function useBookHeaderActions(
	book: BookHeaderActionsData,
	includeTagActions = false,
	popularTags: PopularMediaTag[] = [],
) {
	const { t, translate } = useTranslate()
	const { sdk } = useSDK()
	const { checkPermission } = useAppContext()
	const readingActions = useBookReadingActions(book)
	const {
		isReading,
		isPreviouslyCompleted,
		isUntouched,
		completeBook,
		deleteCurrentSession,
		deleteReadHistory,
	} = readingActions
	const thumbnail = useBookThumbnailActions({
		bookId: book.id,
		pages: book.pages,
		extension: book.extension,
	})
	const { selected: selectedTags, handleChange: changeTags } = useBookTagEditor({
		mediaId: book.id,
		tags: book.tags,
	})
	const { mutate: analyze, isPending: isAnalyzing } = useGraphQLMutation(analyzeMutation, {
		onSuccess: () => toast.success('Analysis started'),
		onError: (error) => {
			console.error(error)
			toast.error('Failed to start analysis')
		},
	})

	const [showEmailDialog, setShowEmailDialog] = useState(false)
	const [showDeleteHistoryConfirmation, setShowDeleteHistoryConfirmation] = useState(false)
	const [showTagEditor, setShowTagEditor] = useState(false)

	const canManage = MANAGE_PERMISSIONS.some((permission) => checkPermission(permission))
	const canDownload = checkPermission(UserPermission.DownloadFile)
	const canAnalyze = checkPermission(UserPermission.ManageLibrary)
	const canEditThumbnail = checkPermission(UserPermission.EditThumbnails)
	const canEditTags = checkPermission(UserPermission.EditMetadata)
	const selectedTagNames = new Set(book.tags.map((tag) => tag.name.toLowerCase()))
	const tagMenuItems = [
		{
			label: translate('webApp.bookOverviewScene.tags.edit'),
			leftIcon: <Pencil />,
			onClick: () => setShowTagEditor(true),
			separatorAfter: true,
		},
		...popularTags.map((tag) => {
			const normalizedName = tag.name.toLowerCase()
			const isSelected = selectedTagNames.has(normalizedName)
			return {
				label: tag.name,
				leftIcon: isSelected ? <Check /> : <span className="size-4" aria-hidden="true" />,
				isActive: isSelected,
				keepOpen: true,
				onClick: () =>
					changeTags(
						isSelected
							? selectedTags.filter((selected) => selected.value !== normalizedName)
							: [...selectedTags, { label: tag.name, value: normalizedName }],
					),
			}
		}),
	]
	const canEmail =
		checkPermission(UserPermission.EmailSend) || checkPermission(UserPermission.EmailArbitrarySend)

	const actions = [
		{
			items: [
				...(isUntouched || isReading
					? [
							{
								label: translate('shared.bookActions.markAsRead.label'),
								leftIcon: <BookOpenCheck />,
								onClick: completeBook,
							},
						]
					: []),
				...(isReading
					? [
							{
								label: translate('shared.bookActions.clearProgress.label'),
								leftIcon: <BookMinus />,
								onClick: deleteCurrentSession,
							},
						]
					: []),
				...(isPreviouslyCompleted
					? [
							{
								label: translate('shared.bookActions.deleteReadHistory.label'),
								leftIcon: <BookX />,
								variant: 'destructive' as const,
								onClick: () => setShowDeleteHistoryConfirmation(true),
							},
						]
					: []),
			],
		},
		{
			items: [
				...(canDownload
					? [
							{
								label: translate('shared.common.download'),
								leftIcon: <Download />,
								onClick: () => downloadFile(sdk.media.downloadURL(book.id)),
							},
						]
					: []),
				...(canEmail
					? [
							{
								label: translate('shared.common.email'),
								leftIcon: <Send />,
								onClick: () => setShowEmailDialog(true),
							},
						]
					: []),
			],
		},
		{
			items: [
				...(includeTagActions && canEditTags
					? [
							{
								label: translate('webApp.bookOverviewScene.tags.title'),
								leftIcon: <Tag />,
								subItems: tagMenuItems,
							},
						]
					: []),
				...(canAnalyze
					? [
							{
								label: translate('shared.bookActions.analyze'),
								leftIcon: <FileSearch />,
								disabled: isAnalyzing,
								onClick: () => analyze({ id: book.id }),
							},
						]
					: []),
				...(canEditThumbnail
					? [
							{
								label: translate('shared.common.thumbnail'),
								leftIcon: <Image />,
								subItems: [
									{
										label: t('thumbnailSelector.chooseAPage'),
										leftIcon: <ImagePlus />,
										onClick: thumbnail.openPageSelector,
									},
									...(thumbnail.canUpload
										? [
												{
													label: t('thumbnailSelector.uploadImage'),
													leftIcon: <ImageUp />,
													onClick: thumbnail.openUpload,
												},
											]
										: []),
								],
							},
						]
					: []),
			],
		},
	].filter((group) => group.items.length > 0) satisfies DropdownItemGroup[]

	const dialogs = (
		<>
			{canEmail && (
				<EmailBookDialog
					mediaId={book.id}
					isOpen={showEmailDialog}
					onClose={() => setShowEmailDialog(false)}
				/>
			)}
			{canEditThumbnail && thumbnail.dialogs}
			{includeTagActions && canEditTags && (
				<BookTagEditorDialog
					mediaId={book.id}
					tags={book.tags}
					isOpen={showTagEditor}
					onClose={() => setShowTagEditor(false)}
				/>
			)}
			<DeleteHistoryConfirmation
				name={book.resolvedName}
				isOpen={showDeleteHistoryConfirmation}
				onCancel={() => setShowDeleteHistoryConfirmation(false)}
				onConfirm={() => {
					deleteReadHistory()
					setShowDeleteHistoryConfirmation(false)
				}}
			/>
		</>
	)

	return { actions, canManage, dialogs, readingActions }
}

const downloadFile = (url: string) => {
	const anchor = document.createElement('a')
	anchor.href = url
	anchor.download = ''
	anchor.click()
}
