import { useGraphQLMutation, useSDK } from '@stump/client'
import { type DropdownItemGroup } from '@stump/components'
import { graphql, Media, UserPermission } from '@stump/graphql'
import {
	BookMinus,
	BookOpenCheck,
	BookX,
	Download,
	FileSearch,
	Image,
	ImagePlus,
	ImageUp,
	Send,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

import { useAppContext } from '@/context'
import { useTranslate } from '@/hooks/useTranslate'

import DeleteHistoryConfirmation from './DeleteHistoryConfirmation'
import EmailBookDialog from './EmailBookDialog'
import { useBookReadingActions } from './useBookReadingActions'
import { useBookThumbnailActions } from './useBookThumbnailActions'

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
	Parameters<typeof useBookReadingActions>[0]

export function useBookHeaderActions(book: BookHeaderActionsData) {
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
	const { mutate: analyze, isPending: isAnalyzing } = useGraphQLMutation(analyzeMutation, {
		onSuccess: () => toast.success('Analysis started'),
		onError: (error) => {
			console.error(error)
			toast.error('Failed to start analysis')
		},
	})

	const [showEmailDialog, setShowEmailDialog] = useState(false)
	const [showDeleteHistoryConfirmation, setShowDeleteHistoryConfirmation] = useState(false)

	const canManage = MANAGE_PERMISSIONS.some((permission) => checkPermission(permission))
	const canDownload = checkPermission(UserPermission.DownloadFile)
	const canAnalyze = checkPermission(UserPermission.ManageLibrary)
	const canEditThumbnail = checkPermission(UserPermission.EditThumbnails)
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
