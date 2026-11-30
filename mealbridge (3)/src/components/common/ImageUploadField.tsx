import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { api } from '../../services/api';

interface ImageUploadFieldProps {
  label: string;
  value?: string;
  accept?: string;
  folder?: 'donations' | 'verifications' | 'feedback';
  helperText?: string;
  onChange: (url: string) => void;
  onError?: (msg: string) => void;
}

export function ImageUploadField({
  label,
  value,
  accept = 'image/jpeg,image/png,image/webp',
  folder = 'donations',
  helperText,
  onChange,
  onError,
}: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadFile(file, folder);
      onChange(res.url);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="block text-sm font-medium text-[#252820] mb-1.5">{label}</label>
      <div className="border border-dashed border-[#252820]/25 bg-[#FAF6EA] rounded-xl p-4">
        {value ? (
          <div className="flex items-center gap-4">
            {value.endsWith('.pdf') ? (
              <a
                href={value}
                target="_blank"
                rel="noreferrer"
                className="text-sm font-medium text-[#173D30] underline"
              >
                View uploaded PDF document
              </a>
            ) : (
              <img
                src={value}
                alt="Uploaded attachment"
                referrerPolicy="no-referrer"
                className="w-20 h-20 object-cover rounded-lg border border-[#252820]/10"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs text-[#252820]/70 truncate">{value}</p>
              <button
                type="button"
                onClick={() => onChange('')}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove file
              </button>
            </div>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center py-3 cursor-pointer text-center">
            {uploading ? (
              <Loader2 className="w-6 h-6 text-[#173D30] animate-spin mb-2" />
            ) : (
              <ImagePlus className="w-6 h-6 text-[#173D30] mb-2" />
            )}
            <span className="text-sm font-medium text-[#173D30]">
              {uploading ? 'Uploading file...' : 'Choose file to upload'}
            </span>
            {helperText && (
              <span className="text-xs text-[#252820]/60 mt-1">{helperText}</span>
            )}
            <input
              type="file"
              accept={accept}
              onChange={handleFile}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        )}
      </div>
    </div>
  );
}
