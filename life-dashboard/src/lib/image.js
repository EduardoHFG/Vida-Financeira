// Prepara a foto de perfil: recorta no centro, reduz para 256×256 e salva como JPEG.
// O resultado fica com cerca de 20–40 KB, cabe no navegador e sincroniza junto com o perfil.

const MAX_FILE_SIZE = 15 * 1024 * 1024 // fotos de câmera de celular cabem com folga
const SIZE = 256

const readAsDataURL = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'))
    reader.readAsDataURL(file)
  })

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Formato de imagem não suportado. Use uma foto JPG ou PNG.'))
    image.src = src
  })

/**
 * Converte o arquivo escolhido em uma foto de perfil (data URL JPEG).
 * Lança um Error com mensagem pronta para mostrar quando o arquivo não serve.
 * (Usa data: e não blob:, que a política de segurança do site bloqueia em imagens.)
 */
export async function fileToAvatar(file) {
  if (!file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem (JPG ou PNG).')
  if (file.size > MAX_FILE_SIZE) throw new Error('A imagem é muito grande. Escolha uma de até 15 MB.')

  const image = await loadImage(await readAsDataURL(file))
  const side = Math.min(image.naturalWidth, image.naturalHeight)
  if (!side) throw new Error('Não foi possível usar esta imagem.')

  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff' // fundo branco para imagens com transparência
  context.fillRect(0, 0, SIZE, SIZE)
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE)
  return canvas.toDataURL('image/jpeg', 0.85)
}
