import { getPopularMediaTags } from '../usePopularMediaTags'

describe('getPopularMediaTags', () => {
	it('returns at most ten tags, ordered by usage', () => {
		const tags = Array.from({ length: 12 }, (_, index) => ({
			id: index + 1,
			name: `Tag ${index + 1}`,
			mediaCount: 20 - index,
		}))
		tags.push({ id: 13, name: 'Unused tag', mediaCount: 0 })

		const popularTags = getPopularMediaTags(tags)

		expect(popularTags).toHaveLength(10)
		expect(popularTags.map((tag) => tag.name)).toEqual(
			Array.from({ length: 10 }, (_, index) => `Tag ${index + 1}`),
		)
	})

	it('includes unused tags when fewer than ten tags have usage', () => {
		const tags = [
			{ id: 1, name: 'Used', mediaCount: 1 },
			{ id: 2, name: 'Unused B', mediaCount: 0 },
			{ id: 3, name: 'Unused A', mediaCount: null },
		]

		expect(getPopularMediaTags(tags).map((tag) => tag.name)).toEqual([
			'Used',
			'Unused A',
			'Unused B',
		])
	})
})
