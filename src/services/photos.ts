import { useEffect, useState } from 'react'

const MAX_LADO = 1024
const QUALIDADE = 0.8

/** Comprime uma foto para JPEG, com o lado maior no máximo a 1024px. */
export function compressPhoto(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()

    img.onload = () => {
      URL.revokeObjectURL(url)

      const escala = Math.min(1, MAX_LADO / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * escala)
      canvas.height = Math.round(img.height * escala)

      const ctx = canvas.getContext('2d')
      if (!ctx) {
        reject(new Error('Não foi possível processar a imagem.'))
        return
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Não foi possível comprimir a imagem.'))
        },
        'image/jpeg',
        QUALIDADE,
      )
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Ficheiro de imagem inválido.'))
    }

    img.src = url
  })
}

/** Object URL para um Blob, revogado automaticamente quando muda ou desmonta. */
export function usePhotoUrl(blob: Blob | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!blob) {
      setUrl(null)
      return
    }
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    return () => {
      URL.revokeObjectURL(objectUrl)
    }
  }, [blob])

  return url
}
