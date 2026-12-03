const MAX_DIMENSION = 1280
const JPEG_QUALITY = 0.8

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('The image could not be read'))
    }

    image.src = url
  })
}

/**
 * Resizes a photo so its longest side is at most 1280px and re-encodes it as
 * a compressed JPEG before it goes into IndexedDB.
 */
export async function resizeImageFile(file: File): Promise<Blob> {
  const image = await loadImage(file)
  const scale = Math.min(1, MAX_DIMENSION / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('The image could not be processed')
  }

  context.drawImage(image, 0, 0, width, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
        } else {
          reject(new Error('The image could not be processed'))
        }
      },
      'image/jpeg',
      JPEG_QUALITY,
    )
  })
}
