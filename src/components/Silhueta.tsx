// Imagens em public/silhuetas (300×156, mesma escala, fundo preto).
// O desportivo usa a imagem do coupé.
const FICHEIROS: Record<string, string> = {
  citadino: 'citadino',
  compacto: 'compacto',
  berlina: 'berlina',
  suv: 'suv',
  carrinha: 'carrinha',
  coupe: 'coupe',
  desportivo: 'coupe',
  comercial: 'comercial',
}

// Aceita o nome tal como aparece na app: "SUV / Crossover", "Coupé", etc.
function chave(tipo: string) {
  return tipo.split('/')[0].trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export default function Silhueta({ tipo, className = 'w-36' }: { tipo: string; className?: string }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}silhuetas/${FICHEIROS[chave(tipo)] ?? 'berlina'}.webp`}
      alt=""
      width={300}
      height={156}
      loading="lazy"
      className={`h-auto mix-blend-screen ${className}`}
    />
  )
}
