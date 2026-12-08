import { useEffect, useState, type ImgHTMLAttributes } from 'react'

// Ilustração local (sem depender de internet) usada quando o animal não tem foto
// ou quando a foto não carrega.
const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><rect width='400' height='300' fill='#f1e8da'/><g fill='#d7a893'><ellipse cx='200' cy='188' rx='54' ry='43'/><ellipse cx='131' cy='130' rx='20' ry='27' transform='rotate(-20 131 130)'/><ellipse cx='173' cy='99' rx='20' ry='28' transform='rotate(-6 173 99)'/><ellipse cx='227' cy='99' rx='20' ry='28' transform='rotate(6 227 99)'/><ellipse cx='269' cy='130' rx='20' ry='27' transform='rotate(20 269 130)'/></g></svg>`
export const PLACEHOLDER_PHOTO = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src?: string | null }

export function SafeImage({ src, alt, ...rest }: Props) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  const broken = failed || !src
  // alt vazio no placeholder: evita mostrar texto cortado quando a imagem real falha
  return <img {...rest} src={broken ? PLACEHOLDER_PHOTO : src} alt={broken ? '' : alt} onError={() => setFailed(true)}/>
}
