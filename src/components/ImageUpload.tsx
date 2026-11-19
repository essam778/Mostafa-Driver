import { useState, useRef, ChangeEvent } from 'react'
import { supabase } from '../lib/supabase'
import { Upload, Check, Loader2, Image as ImageIcon, AlertCircle } from 'lucide-react'

interface ImageUploadProps {
  currentUrl?: string | null
  onImageUploaded: (url: string) => void
  folder?: string
  label?: string
}

async function compressImage(file: File, maxDimension = 1200, quality = 0.82): Promise<{ blob: Blob; ext: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const reader = new FileReader()

    reader.onload = (e) => {
      img.src = e.target?.result as string
    }
    reader.onerror = reject

    img.onload = () => {
      let { width, height } = img
      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width)
          width = maxDimension
        } else {
          width = Math.round((width * maxDimension) / height)
          height = maxDimension
        }
      }

      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve({ blob: file, ext: file.name.split('.').pop() || 'jpg' })
        return
      }

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, width, height)

      // Prefer WebP if supported, fallback to JPEG
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, ext: 'webp' })
          } else {
            canvas.toBlob(
              (jpgBlob) => {
                resolve({ blob: jpgBlob || file, ext: 'jpg' })
              },
              'image/jpeg',
              quality
            )
          }
        },
        'image/webp',
        quality
      )
    }

    img.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function ImageUpload({
  currentUrl,
  onImageUploaded,
  folder = 'general',
  label = 'Upload Image from Computer',
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string>(currentUrl || '')
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5MB')
      return
    }

    setUploading(true)
    setError('')

    try {
      // Compress and convert to high-efficiency WebP/JPEG before upload
      const { blob: compressedBlob, ext: outputExt } = await compressImage(file, 1200, 0.82)

      const cleanName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${outputExt}`
      const filePath = `${folder}/${cleanName}`

      // Upload to 'luxor-media' bucket with 1-year cache lifetime
      const { error: uploadError } = await supabase.storage
        .from('luxor-media')
        .upload(filePath, compressedBlob, {
          contentType: outputExt === 'webp' ? 'image/webp' : 'image/jpeg',
          cacheControl: '31536000',
          upsert: true,
        })

      if (uploadError) {
        throw uploadError
      }

      // Get Public URL
      const { data: urlData } = supabase.storage
        .from('luxor-media')
        .getPublicUrl(filePath)

      const publicUrl = urlData.publicUrl
      setPreview(publicUrl)
      onImageUploaded(publicUrl)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to upload photo. Ensure bucket luxor-media exists.'
      setError(message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-3">
      {label && (
        <span className="block text-xs font-bold uppercase tracking-wider text-muted">
          {label}
        </span>
      )}

      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-sand/40 p-4 border border-ink/10">
        {/* Preview image */}
        <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-ink/10 border border-ink/10 flex items-center justify-center">
          {preview ? (
            <img
              src={preview}
              alt="Uploaded Preview"
              className="h-full w-full object-cover"
              onError={() => setPreview('')}
            />
          ) : (
            <ImageIcon className="h-8 w-8 text-muted/40" />
          )}
        </div>

        <div className="flex-1 space-y-2 w-full">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/png, image/jpeg, image/webp, image/avif"
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-nile px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-ink transition-all disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Uploading to Storage…</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Choose Image File</span>
                </>
              )}
            </button>

            {preview && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <Check className="h-3 w-3" /> Ready
              </span>
            )}
          </div>

          <p className="text-[11px] text-muted">
            Directly uploads to your Supabase Storage (JPG, PNG, WebP up to 5MB).
          </p>

          {error && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 p-2 rounded-xl border border-red-200">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
