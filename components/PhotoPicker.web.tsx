type PhotoPickerProps = {
  files: File[]
  onChange: (files: File[]) => void
}

export function PhotoPicker({ files, onChange }: PhotoPickerProps) {
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <label
        style={{
          position: 'relative',
          display: 'grid',
          placeItems: 'center',
          minHeight: 48,
          minWidth: 0,
          padding: '12px 16px',
          borderRadius: 16,
          backgroundColor: '#c45c36',
          color: '#fffaf1',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        Upload
        <input
          type="file"
          accept="image/*"
          multiple
          aria-label="Upload"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            maxWidth: '100%',
            opacity: 0,
            cursor: 'pointer',
          }}
          onChange={(event) => {
            const next = Array.from(event.currentTarget.files ?? [])
            onChange([...files, ...next])
            event.currentTarget.value = ''
          }}
        />
      </label>
      {files.length > 0 ? (
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 12,
                alignItems: 'center',
              }}
            >
              <span>
                {file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB
              </span>
              <button
                type="button"
                onClick={() => onChange(files.filter((_, current) => current !== index))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
