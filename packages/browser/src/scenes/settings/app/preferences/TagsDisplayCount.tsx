import { NewCard, Select } from '@stump/components'
import { useCallback } from 'react'

import { usePreferences } from '@/hooks/usePreferences'
import { useTranslate } from '@/hooks/useTranslate'

type TagsDisplayOption = 0 | 1 | 2 | 3 | 4 | 5 | -1

const TAGS_DISPLAY_OPTIONS: { value: TagsDisplayOption; label: string }[] = [
	{ value: 0, label: 'None' },
	{ value: 1, label: '1' },
	{ value: 2, label: '2' },
	{ value: 3, label: '3' },
	{ value: 4, label: '4' },
	{ value: 5, label: '5' },
	{ value: -1, label: 'All' },
]

export default function TagsDisplayCount() {
	const { t } = useTranslate()
	const {
		preferences: { tagsDisplayCount },
		update,
	} = usePreferences()

	const handleChange = useCallback(
		(value: string) => {
			update({
				tagsDisplayCount: Number(value) as TagsDisplayOption,
			})
		},
		[update],
	)

	return (
		<NewCard.Row
			label={t(getKey('label'))}
			description={t(getKey('description'))}
			className="flex-row items-center justify-between"
		>
			<div>
				<Select value={String(tagsDisplayCount)} onValueChange={handleChange}>
					<Select.Trigger size="sm">
						<Select.Value />
					</Select.Trigger>
					<Select.Content>
						{TAGS_DISPLAY_OPTIONS.map((option) => (
							<Select.Item key={option.value} value={String(option.value)}>
								{t(getKey(`options.${option.value}`))}
							</Select.Item>
						))}
					</Select.Content>
				</Select>
			</div>
		</NewCard.Row>
	)
}

const LOCALE_BASE = 'settingsScene.app/preferences.sections.tagsDisplayCount'
const getKey = (key: string) => `${LOCALE_BASE}.${key}`
