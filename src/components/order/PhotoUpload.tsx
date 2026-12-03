import { useId, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { cn } from '@/lib/cn'

const MAX_FILE_BYTES = 1_500_000

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('请选择图片文件。'))
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      reject(new Error('单张照片不能超过 1.5MB。'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('读取照片失败。'))
    reader.readAsDataURL(file)
  })
}

export interface PhotoUploadProps {
  value: string[]
  onChange: (next: string[]) => void
  max?: number
  label?: string
  hint?: string
  className?: string
}

export function PhotoUpload({
  value,
  onChange,
  max = 3,
  label = '交接照片',
  hint = '照片会随订单保存，作为双方交接凭证。',
  className,
}: PhotoUploadProps) {
  const inputId = useId()
  const [error, setError] = useState('')

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setError('')
    const remaining = max - value.length
    if (remaining <= 0) {
      setError(`最多上传 ${max} 张照片。`)
      return
    }
    try {
      const urls = await Promise.all(
        Array.from(files).slice(0, remaining).map(readAsDataUrl),
      )
      onChange([...value, ...urls])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '照片上传失败。')
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="text-[11px] text-ink-3">
          {value.length}/{max}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {value.map((photo, index) => (
          <div
            key={`${photo.slice(0, 24)}-${index}`}
            className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-warm-50"
          >
            <img
              src={photo}
              alt={`${label} ${index + 1}`}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              onClick={() => onChange(value.filter((_, i) => i !== index))}
              className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-ink/70 text-white opacity-90 transition hover:bg-danger"
              aria-label={`移除第 ${index + 1} 张照片`}
            >
              <X size={12} />
            </button>
          </div>
        ))}
        {value.length < max ? (
          <label
            htmlFor={inputId}
            className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-white text-ink-3 transition hover:border-brand-300 hover:text-brand-700"
          >
            <ImagePlus size={18} />
            <span className="text-[11px]">添加照片</span>
          </label>
        ) : null}
      </div>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(event) => {
          void handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
      {error ? (
        <p className="text-xs text-danger">{error}</p>
      ) : hint ? (
        <p className="text-[11px] leading-5 text-ink-3">{hint}</p>
      ) : null}
    </div>
  )
}
