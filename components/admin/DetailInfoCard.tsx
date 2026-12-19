'use client'

interface DetailField {
    label: string
    value: string
}

interface DetailInfoCardProps {
    title: string
    fields: DetailField[]
}

export function DetailInfoCard({ title, fields }: DetailInfoCardProps) {
    return (
        <div className="bg-white rounded-lg border border-[#E6E8EE] p-4 space-y-3">
            {fields.map((field, i) => (
                <div key={i} className={i < fields.length - 1 ? 'border-b border-[#EEF0F4] pb-3' : ''}>
                    <p className="text-xs text-[#5B6675]">{field.label}</p>
                    <p className="text-sm font-semibold text-[#14202E]">{field.value}</p>
                </div>
            ))}
        </div>
    )
}
