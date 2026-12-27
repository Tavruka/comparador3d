import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const base = {
  viewBox: '0 0 120 44',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function IconCitadino(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M22 31H15C13.3 31 12 29.7 12 28V23.5C12 21.8 13 20.3 14.5 19.6L21 17L30 9.5C31.5 8.3 33.4 7.5 35.4 7.5H68C71.5 7.5 74.8 9.2 76.8 12.1L83 21L97 23C99.8 23.4 102 25.8 102 28.6V29C102 30.1 101.1 31 100 31H91M40 31H73" />
      <path d="M33 18H74L68.5 11H36.5L33 18Z" strokeWidth={1.4} />
      <circle cx="31" cy="31" r="7.5" />
      <circle cx="31" cy="31" r="2.5" strokeWidth={1.4} />
      <circle cx="82" cy="31" r="7.5" />
      <circle cx="82" cy="31" r="2.5" strokeWidth={1.4} />
    </svg>
  )
}

export function IconCompacto(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M18 31H11C9.3 31 8 29.7 8 28V24C8 22.1 9.2 20.4 11 19.8L19 17L31 9.5C32.8 8.4 34.9 7.8 37 7.8H71C74.8 7.8 78.3 9.7 80.4 12.9L86 21L103 23.2C105.8 23.6 108 26 108 28.8V29C108 30.1 107.1 31 106 31H97M38 31H79" />
      <path d="M33 18.5H78L71.5 11.2H38.5L33 18.5Z" strokeWidth={1.4} />
      <circle cx="29" cy="31" r="7.5" />
      <circle cx="29" cy="31" r="2.5" strokeWidth={1.4} />
      <circle cx="88" cy="31" r="7.5" />
      <circle cx="88" cy="31" r="2.5" strokeWidth={1.4} />
    </svg>
  )
}

export function IconBerlina(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M16 31H9C7.3 31 6 29.7 6 28V24.5C6 22.6 7.2 20.9 9 20.3L17 18L31 9.8C33 8.6 35.3 8 37.6 8H69C72.5 8 75.8 9.4 78.2 11.9L87 20.5L106 22.8C109.4 23.2 112 26.1 112 29.5C112 30.3 111.3 31 110.5 31H101M36 31H83" />
      <path d="M32 19H79L71.5 11.5H39.5L32 19Z" strokeWidth={1.4} />
      <circle cx="27" cy="31" r="7.5" />
      <circle cx="27" cy="31" r="2.5" strokeWidth={1.4} />
      <circle cx="92" cy="31" r="7.5" />
      <circle cx="92" cy="31" r="2.5" strokeWidth={1.4} />
    </svg>
  )
}

export function IconSUV(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M16 30H10C8.3 30 7 28.7 7 27V21.5C7 19.6 8.2 17.9 10 17.3L17 15L26 6.8C27.6 5.3 29.7 4.5 31.9 4.5H75C78.5 4.5 81.8 6.3 83.7 9.2L90 18.5L106 20.5C109.4 20.9 112 23.8 112 27.2V28C112 29.1 111.1 30 110 30H101M38 30H81" />
      <path d="M29 16H82L75.5 8H33.5L29 16Z" strokeWidth={1.4} />
      <circle cx="28" cy="30" r="8.5" />
      <circle cx="28" cy="30" r="3" strokeWidth={1.4} />
      <circle cx="91" cy="30" r="8.5" />
      <circle cx="91" cy="30" r="3" strokeWidth={1.4} />
    </svg>
  )
}

export function IconCarrinha(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M15 31H9C7.3 31 6 29.7 6 28V22.5C6 20.8 7 19.3 8.5 18.7L15 16L22 9.2C23.5 7.8 25.5 7 27.6 7H71C74.6 7 78 8.8 80 11.8L86.5 21L105 23C108.4 23.4 111 26.2 111 29.6C111 30.4 110.3 31 109.5 31H101M36 31H83" />
      <path d="M25 17H79L72.5 10.2H29.5L25 17Z" strokeWidth={1.4} />
      <line x1="51" y1="10.2" x2="51" y2="17" strokeWidth={1.4} />
      <circle cx="27" cy="31" r="7.5" />
      <circle cx="27" cy="31" r="2.5" strokeWidth={1.4} />
      <circle cx="92" cy="31" r="7.5" />
      <circle cx="92" cy="31" r="2.5" strokeWidth={1.4} />
    </svg>
  )
}

export function IconCoupe(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M16 31H9C7.3 31 6 29.7 6 28V25C6 23.2 7.1 21.6 8.8 20.9L19 17.5L36 10.2C38.2 9.2 40.6 8.8 43 8.8H66C69.8 8.8 73.4 10.4 76 13.2L84 21.5L106 23.5C109.4 23.8 112 26.6 112 30C112 30.6 111.5 31 110.9 31H101M36 31H83" />
      <path d="M35 19.5H77L68.5 12.2H43.5L35 19.5Z" strokeWidth={1.4} />
      <circle cx="27" cy="31" r="7.5" />
      <circle cx="27" cy="31" r="2.5" strokeWidth={1.4} />
      <circle cx="92" cy="31" r="7.5" />
      <circle cx="92" cy="31" r="2.5" strokeWidth={1.4} />
    </svg>
  )
}

export function IconDesportivo(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M16 32H9C7.3 32 6 30.7 6 29V26.5C6 24.8 7 23.2 8.6 22.5L21 17.5L38 12.2C40.5 11.4 43.1 11 45.8 11H63C67 11 70.8 12.7 73.5 15.6L81 23L107 25.5C110.3 25.8 113 28.5 113 31.8C113 31.9 112.9 32 112.8 32H102M36 32H84" />
      <path d="M38 20.5H74L65 14H45.5L38 20.5Z" strokeWidth={1.4} />
      <path d="M10 22.5L13 18.5H17" strokeWidth={1.5} />
      <circle cx="27" cy="32" r="7.5" />
      <circle cx="27" cy="32" r="2.8" strokeWidth={1.4} />
      <circle cx="93" cy="32" r="7.5" />
      <circle cx="93" cy="32" r="2.8" strokeWidth={1.4} />
    </svg>
  )
}

export function IconComercial(props: IconProps) {
  return (
    <svg {...base} {...props}>
      <path d="M16 31H11C9.3 31 8 29.7 8 28V9C8 6.8 9.8 5 12 5H68C71.5 5 74.8 6.6 77 9.4L85 19.5L105 21.5C108.4 21.8 111 24.7 111 28.1V29C111 30.1 110.1 31 109 31H100M37 31H82" />
      <path d="M62 18.5H80L73.5 9.5H62V18.5Z" strokeWidth={1.4} />
      <line x1="56" y1="5" x2="56" y2="31" strokeWidth={1.4} />
      <circle cx="28" cy="31" r="7.5" />
      <circle cx="28" cy="31" r="2.5" strokeWidth={1.4} />
      <circle cx="91" cy="31" r="7.5" />
      <circle cx="91" cy="31" r="2.5" strokeWidth={1.4} />
    </svg>
  )
}
