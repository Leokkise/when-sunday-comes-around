import certificateConfetti from '../assets/awards/certificate-confetti.webp'
import rosette from '../assets/awards/sunday-rosette.webp'

type Artwork = { name: string; art: string; color: string }

function sheet(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ink = canvas.getContext('2d')
  if (!ink) throw new Error('Could not prepare the download')
  return { canvas, ink }
}

function paper(ink: CanvasRenderingContext2D, x: number, y: number, width: number, height: number,
  radius: number, fill: string, border: string, dash: number[] = []) {
  ink.beginPath()
  ink.roundRect(x, y, width, height, radius)
  ink.fillStyle = fill
  ink.fill()
  ink.strokeStyle = border
  ink.lineWidth = 4
  ink.setLineDash(dash)
  ink.stroke()
  ink.setLineDash([])
}

function lettering(ink: CanvasRenderingContext2D, words: string, x: number, y: number, size: number, width?: number) {
  ink.fillStyle = '#45291e'
  ink.textAlign = 'center'
  ink.textBaseline = 'middle'
  ink.font = `${size}px Schoolbell, cursive`
  if (width) ink.fillText(words, x, y, width)
  else ink.fillText(words, x, y)
}

async function sticker(ink: CanvasRenderingContext2D, badge: Artwork, x: number, y: number, size: number, angle = 0) {
  const image = new Image()
  image.src = badge.art
  await image.decode()
  ink.save()
  ink.translate(x, y)
  ink.rotate(angle)
  const edge = size / 2
  paper(ink, -edge, -edge, size, size, size * .36, '#fffaf0', '#ad8265')
  paper(ink, -edge + 12, -edge + 12, size - 24, size - 24, size * .29, badge.color, '#a37c62', [8, 8])
  const scale = size * .65 / Math.max(image.naturalWidth, image.naturalHeight)
  const w = image.naturalWidth * scale
  const h = image.naturalHeight * scale
  ink.drawImage(image, -w / 2, -h / 2, w, h)
  ink.restore()
}

async function saveImage(canvas: HTMLCanvasElement, name: string) {
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not create the PNG')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name + '.png'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadBadge(badge: Artwork) {
  await document.fonts.load('400 34px Schoolbell')
  const { canvas, ink } = sheet(512, 512)
  await sticker(ink, badge, 256, 211, 352, -.055)
  paper(ink, 67, 408, 378, 68, 27, '#f4dfc6', '#ad8265')
  lettering(ink, badge.name, 256, 444, 35, 340)
  await saveImage(canvas, badge.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''))
}

export async function downloadCertificate(badges: readonly Artwork[]) {
  await document.fonts.load('400 120px Schoolbell')
  // A4 landscape at 300 pixels per inch.
  const { canvas, ink } = sheet(3508, 2480)
  const center = canvas.width / 2
  ink.fillStyle = '#a96755'
  ink.fillRect(0, 0, canvas.width, canvas.height)
  paper(ink, 44, 44, 3420, 2392, 64, '#fff3dc', '#a96755')
  const decorations = new Image()
  decorations.src = certificateConfetti
  await decorations.decode()
  ink.drawImage(decorations, 64, 64, 3380, 2352)
  await Promise.all(badges.map((badge, index) =>
    sticker(ink, badge, index % 2 ? 3100 : 408, 515 + Math.floor(index / 2) * 710, 338, index % 2 ? .12 : -.12)))
  const seal = new Image()
  seal.src = rosette
  await seal.decode()
  ink.drawImage(seal, center - 173, 361, 346, 346)
  lettering(ink, 'When Sunday Comes Around', center, 790, 83)
  lettering(ink, 'Little Sunday Star', center, 1030, 218, 2300)
  paper(ink, center - 567, 1203, 1134, 148, 43, '#f4dfc6', '#ad8265')
  lettering(ink, 'Certificate of completion', center, 1280, 69)
  lettering(ink, 'You finished all six games', center, 1550, 96)
  lettering(ink, 'and earned every badge.', center, 1680, 96)
  lettering(ink, 'Well done, Sunday Star!', center, 1900, 100)
  await saveImage(canvas, 'little-sunday-star-certificate')
}
