import { useGraphQLMutation, useSDK } from '@stump/client'
import { Button, Dialog, Heading, Link, Text } from '@stump/components'
import { graphql, Tag, UserPermission } from '@stump/graphql'
import { useQueryClient } from '@tanstack/react-query'
import { Suspense, useCallback } from 'react'
import { toast } from 'sonner'

import TagSelect, { TagOption } from '@/components/TagSelect'
import { useAppContext } from '@/context'
import { useTranslate } from '@/hooks/useTranslate'
import { usePaths } from '@/paths'

const mutation = graphql(`
	mutation BookTagEditorSetTags($id: ID!, $tags: [String!]!) {
		setMediaTags(id: $id, tags: $tags) {
			id
			tags {
				id
				name
			}
		}
	}
`)

export type BookTag = Pick<Tag, 'id' | 'name'>

type Props = {
	mediaId: string
	tags: BookTag[]
}

type DialogProps = Props & {
	isOpen: boolean
	onClose: () => void
}

export function useBookTagEditor({ mediaId, tags }: Props) {
	const { sdk } = useSDK()
	const client = useQueryClient()

	const { mutate: setMediaTags } = useGraphQLMutation(mutation, {
		onSuccess: () => {
			client.refetchQueries({
				exact: false,
				predicate: ({ queryKey }) =>
					queryKey.includes(sdk.cacheKeys.bookOverview) ||
					queryKey.includes(sdk.cacheKeys.mediaById) ||
					queryKey.includes(sdk.cacheKeys.libraryBooks) ||
					queryKey.includes(sdk.cacheKeys.seriesBooks) ||
					queryKey.includes(sdk.cacheKeys.tags),
			})
		},
		onError: (error) => {
			console.error('Failed to update tags', error)
			toast.error(String(error))
		},
	})

	const selected: TagOption[] = tags.map((tag) => ({
		label: tag.name,
		value: tag.name.toLowerCase(),
	}))

	const handleChange = useCallback(
		(newSelected?: TagOption[]) => {
			setMediaTags({
				id: mediaId,
				tags: (newSelected ?? []).map((tag) => tag.label),
			})
		},
		[mediaId, setMediaTags],
	)

	return { selected, handleChange }
}

export default function BookTagEditor(props: Props) {
	const { selected, handleChange } = useBookTagEditor(props)
	const { translate } = useTranslate()

	return (
		<div className="gap-y-2 flex flex-col">
			<div>
				<Heading size="sm">{translate('webApp.bookOverviewScene.tags.title')}</Heading>
				<Text size="sm" variant="muted">
					{translate('webApp.bookOverviewScene.tags.description')}
				</Text>
			</div>

			<div className="max-w-sm">
				<TagSelect label="" selected={selected} onChange={handleChange} />
			</div>
		</div>
	)
}

export function BookTagEditorDialog({ mediaId, tags, isOpen, onClose }: DialogProps) {
	const { selected, handleChange } = useBookTagEditor({ mediaId, tags })
	const { translate } = useTranslate()
	const { checkPermission } = useAppContext()
	const paths = usePaths()
	const canManageTags = checkPermission(UserPermission.ManageLibrary)

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
			{isOpen && (
				<Dialog.Content size="sm">
					<Dialog.Header>
						<Dialog.Title>{translate('webApp.bookOverviewScene.tags.title')}</Dialog.Title>
						<Dialog.Description>
							{translate('webApp.bookOverviewScene.tags.description')}
						</Dialog.Description>
						<Dialog.Close onClick={onClose} />
					</Dialog.Header>
					<div className="min-h-28">
						<Suspense
							fallback={
								<Text size="sm" variant="muted">
									{translate('webApp.bookOverviewScene.tags.loading')}
								</Text>
							}
						>
							<TagSelect
								label={translate('webApp.bookOverviewScene.tags.title')}
								selected={selected}
								onChange={handleChange}
							/>
						</Suspense>
					</div>
					<Dialog.Footer>
						{canManageTags && (
							<Link
								to={paths.settings('tags')}
								underline={false}
								className="text-sm mr-auto text-muted-foreground hover:text-foreground"
							>
								{translate('webApp.bookOverviewScene.tags.manageAll')}
							</Link>
						)}
						<Button variant="outline" onClick={onClose}>
							{translate('webApp.bookOverviewScene.tags.close')}
						</Button>
					</Dialog.Footer>
				</Dialog.Content>
			)}
		</Dialog>
	)
}
