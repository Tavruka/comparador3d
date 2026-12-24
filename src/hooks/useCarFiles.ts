import { useCallback, useEffect, useRef, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import type { Orientation } from '../lib/normalize'
import { deleteModel, loadModels, readJson, saveModel, writeJson } from '../lib/storage'

export interface LocalFile {
  url: string
  name: string
}

export const DEFAULT_ORIENTATION: Orientation = { flip: false, zUp: false }
const ORIENTATION_KEY = 'comparador3d.orientacao.v1'

/** Ficheiros .glb e correções de orientação por carro, guardados no browser. */
export function useCarFiles() {
  const [files, setFiles] = useState<Record<string, LocalFile>>({})
  const [orientations, setOrientations] = useState<Record<string, Orientation>>(() => readJson(ORIENTATION_KEY, {}))
  const [storageError, setStorageError] = useState(false)
  const filesRef = useRef(files)
  const urlsRef = useRef(new Set<string>())

  const publish = useCallback((next: Record<string, LocalFile>) => {
    filesRef.current = next
    setFiles(next)
  }, [])

  const retain = useCallback((url: string) => {
    urlsRef.current.add(url)
    return url
  }, [])

  const release = useCallback((url: string) => {
    useGLTF.clear(url)
    URL.revokeObjectURL(url)
    urlsRef.current.delete(url)
  }, [])

  useEffect(() => {
    let cancelled = false
    loadModels()
      .then((stored) => {
        if (cancelled) return
        const loaded = Object.fromEntries(
          Object.entries(stored).map(([id, m]) => [id, { name: m.name, url: retain(URL.createObjectURL(m.blob)) }]),
        )
        // Um upload feito entretanto tem prioridade.
        publish({ ...loaded, ...filesRef.current })
      })
      .catch(() => setStorageError(true))
    return () => {
      cancelled = true
    }
  }, [publish, retain])

  // Ao desmontar (sair do comparador) liberta os object URLs criados neste hook.
  useEffect(
    () => () => {
      for (const url of urlsRef.current) URL.revokeObjectURL(url)
      urlsRef.current.clear()
    },
    [],
  )

  useEffect(() => {
    writeJson(ORIENTATION_KEY, orientations)
  }, [orientations])

  const setFile = useCallback(
    (carId: string, picked?: File) => {
      const previous = filesRef.current[carId]
      if (previous) release(previous.url)
      const next = { ...filesRef.current }
      if (picked) next[carId] = { url: retain(URL.createObjectURL(picked)), name: picked.name }
      else delete next[carId]
      publish(next)
      setOrientations((prev) => ({ ...prev, [carId]: DEFAULT_ORIENTATION }))
      const persist = picked ? saveModel(carId, { name: picked.name, blob: picked }) : deleteModel(carId)
      // Pede ao browser para não apagar os modelos quando faltar espaço.
      if (picked) void navigator.storage?.persist?.()
      persist.then(() => setStorageError(false)).catch(() => setStorageError(true))
    },
    [publish, release, retain],
  )

  const toggle = useCallback((carId: string, key: keyof Orientation) => {
    setOrientations((prev) => {
      const current = prev[carId] ?? DEFAULT_ORIENTATION
      return { ...prev, [carId]: { ...current, [key]: !current[key] } }
    })
  }, [])

  return { files, orientations, setFile, toggle, storageError }
}
