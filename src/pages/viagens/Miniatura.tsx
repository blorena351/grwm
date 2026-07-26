import { usePhotoUrl } from '../../services/photos'

interface Props {
  foto: Blob
  alt: string
  /** Classes de dimensão — default 48px. */
  className?: string
}

/** Miniatura quadrada de uma foto de peça ou outfit. */
export function Miniatura({ foto, alt, className = 'h-12 w-12' }: Props) {
  const url = usePhotoUrl(foto)

  return (
    <div
      className={`shrink-0 overflow-hidden border border-line-2 bg-s-low ${className}`}
    >
      {url && (
        <img
          src={url}
          alt={alt}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      )}
    </div>
  )
}
