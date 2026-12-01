import { useGraphQL, useSDK } from '@stump/client'
import { graphql } from '@stump/graphql'
import { useMemo } from 'react'

const query = graphql(`
	query PopularMediaTags {
		tags {
			id
			name
			mediaCount
		}
	}
`)

export type PopularMediaTag = {
	id: number
	name: string
	mediaCount?: number | null
}

export function getPopularMediaTags(tags: PopularMediaTag[]) {
	return [...tags]
		.map((tag) => ({ ...tag, mediaCount: tag.mediaCount ?? 0 }))
		.sort((a, b) => b.mediaCount - a.mediaCount || a.name.localeCompare(b.name))
		.slice(0, 10)
}

export function usePopularMediaTags(enabled: boolean) {
	const { sdk } = useSDK()
	const { data } = useGraphQL(query, sdk.cacheKey('tags', ['mediaUsage']), undefined, { enabled })

	return useMemo(() => getPopularMediaTags(data?.tags ?? []), [data])
}
