import { test } from 'node:test'
import assert from 'node:assert/strict'
import { imageCandidates, parseSrcset, viewHint } from '../src/services/vehicle/imageCandidates.ts'

test('srcset: as vírgulas dentro do URL não o partem', () => {
  assert.deepEqual(parseSrcset('https://a.pt/i.jpg?crop=1,2,3 800w, /b.jpg 2x,/c.jpg'), [
    'https://a.pt/i.jpg?crop=1,2,3',
    '/b.jpg',
    '/c.jpg',
  ])
})

test('pistas de vista', () => {
  assert.equal(viewHint('https://a.pt/ix3-6.webp', 'Vista lateral do novo BMW iX3'), 'side')
  assert.equal(viewHint('https://a.pt/x.png', 'BMW ix3 visto de frente'), 'front')
  assert.equal(viewHint('https://a.pt/x.png', 'vista dianteira de três quartos'), 'three-quarter')
  assert.equal(viewHint('https://a.pt/model-rear.jpg'), 'rear')
  assert.equal(viewHint('https://a.pt/background.jpg'), 'unknown')
  assert.equal(viewHint('https://a.pt/x.jpg', 'Estacionado em frente a uma montanha'), 'unknown')
  assert.equal(viewHint('https://a.pt/x.jpg', 'Motores nos eixos dianteiro e traseiro'), 'unknown')
})

test('candidatas: absolutas, únicas, sem ícones e com a lateral primeiro', () => {
  const list = imageCandidates(
    [
      { src: '/logo.png' },
      { src: '/a.jpg' },
      { src: '/s.jpg', alt: 'Vista lateral' },
      { srcset: '/s.jpg 1x', alt: '' },
      { src: 'data:image/gif;base64,AAAA' },
    ],
    'https://a.pt/modelo/',
  )
  assert.deepEqual(list.map((c) => [c.url, c.hint]), [
    ['https://a.pt/s.jpg', 'side'],
    ['https://a.pt/a.jpg', 'unknown'],
  ])
})
