'use client'

import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  Color,
  EdgesGeometry,
  type Group,
  type InstancedMesh,
  type LineSegments,
  MathUtils,
  Object3D,
} from 'three'
import { CHAPTERS, chapterLocal, experienceState } from '@/lib/experience-state'

type Props = { animate: boolean }

/** 8×8 wall ↔ 4×4×4 dice — same instance count, clear start/end silhouettes */
const WALL_COLS = 8
const WALL_ROWS = 8
const DICE = 4
const COUNT = WALL_COLS * WALL_ROWS // 64 = 4³

type Cell = {
  wall: { x: number; y: number; z: number }
  dice: { x: number; y: number; z: number }
  /** Wall-only break: size, tilt, and how far a tile drifts from the grid */
  sx: number
  sy: number
  breakX: number
  breakY: number
  breakZ: number
  tiltX: number
  tiltY: number
  tiltZ: number
}

function softstep(v: number): number {
  const x = Math.min(1, Math.max(0, v))
  return x * x * (3 - 2 * x)
}

/**
 * Morph story: face-on system wall → explode → reassemble into a dice.
 */
export function ArchitectureAssemblage({ animate }: Props) {
  const group = useRef<Group>(null)
  const mesh = useRef<InstancedMesh>(null)
  const edges = useRef<LineSegments>(null)
  const dummy = useMemo(() => new Object3D(), [])
  const lastP = useRef(-1)
  const lastPtr = useRef({ x: 0, y: 0 })
  const lastIntro = useRef(-1)

  const base = useMemo(() => {
    const cells: Cell[] = []
    // Wall: loose broken facade. Dice: tight clean 4³ lattice.
    const wallGap = 0.52
    const diceGap = 0.52
    for (let i = 0; i < COUNT; i++) {
      const wx = i % WALL_COLS
      const wy = Math.floor(i / WALL_COLS)
      const dx = i % DICE
      const dy = Math.floor(i / DICE) % DICE
      const dz = Math.floor(i / (DICE * DICE))
      // Deterministic noise from index — broken wall, never random flicker
      const n1 = ((i * 17) % 11) / 10 - 0.5
      const n2 = ((i * 31) % 13) / 12 - 0.5
      const n3 = ((i * 47) % 9) / 8 - 0.5
      const n4 = ((i * 13) % 7) / 6 - 0.5
      const edge = Math.max(
        Math.abs(wx - (WALL_COLS - 1) / 2) / ((WALL_COLS - 1) / 2),
        Math.abs(wy - (WALL_ROWS - 1) / 2) / ((WALL_ROWS - 1) / 2),
      )
      // Outer tiles break harder; center stays denser
      const shatter = 0.55 + edge * 0.85
      const sizeJitter = 0.1 + Math.abs(n1) * 0.22
      cells.push({
        wall: {
          x: (wx - (WALL_COLS - 1) / 2) * wallGap,
          y: (wy - (WALL_ROWS - 1) / 2) * wallGap,
          z: 0,
        },
        dice: {
          x: (dx - (DICE - 1) / 2) * diceGap,
          y: (dy - (DICE - 1) / 2) * diceGap,
          z: (dz - (DICE - 1) / 2) * diceGap,
        },
        sx: 0.34 + sizeJitter + Math.abs(n2) * 0.06,
        sy: 0.32 + sizeJitter * 0.85 + Math.abs(n4) * 0.08,
        breakX: n1 * 0.28 * shatter,
        breakY: n2 * 0.26 * shatter,
        // Relief depth — some plates push forward, some sink
        breakZ: n3 * 0.55 * shatter + edge * n4 * 0.2,
        tiltX: n2 * 0.38 * shatter,
        tiltY: n1 * 0.42 * shatter,
        tiltZ: n3 * 0.28 * shatter,
      })
    }
    return cells
  }, [])

  const cellGeo = useMemo(() => new BoxGeometry(1, 1, 0.07), [])
  // Outer die silhouette (~4 × 0.52)
  const edgeGeo = useMemo(() => new EdgesGeometry(new BoxGeometry(2.08, 2.08, 2.08)), [])
  const ink = useRef(new Color('#12141a'))
  const accent = useRef(new Color('#0d6b5c'))
  const tint = useRef(new Color())

  useLayoutEffect(() => {
    const inst = mesh.current
    if (!inst) return
    base.forEach((cell, i) => {
      dummy.position.set(
        cell.wall.x + cell.breakX,
        cell.wall.y + cell.breakY,
        cell.wall.z + cell.breakZ,
      )
      dummy.scale.set(cell.sx, cell.sy, 1)
      dummy.rotation.set(cell.tiltX, cell.tiltY, cell.tiltZ)
      dummy.updateMatrix()
      inst.setMatrixAt(i, dummy.matrix)
      inst.setColorAt(i, ink.current)
    })
    inst.instanceMatrix.needsUpdate = true
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true
  }, [base, dummy])

  useFrame(() => {
    if (experienceState.paused) return
    const inst = mesh.current
    const root = group.current
    if (!inst || !root) return

    const p =
      experienceState.reduced || !animate ? experienceState.progress : experienceState.smooth
    const px = experienceState.pointerX
    const py = experienceState.pointerY
    const intro = experienceState.introScale
    // Tiny idle sway only — keep the wall face-on
    const needsIdleSpin = animate && p < 0.04
    const resting =
      Math.abs(experienceState.scrollVelocity) < 0.04 &&
      Math.abs(p - lastP.current) < 0.0002 &&
      Math.abs(px - lastPtr.current.x) < 0.003 &&
      Math.abs(py - lastPtr.current.y) < 0.003 &&
      Math.abs(intro - lastIntro.current) < 0.002

    if (resting && !needsIdleSpin) return

    lastP.current = p
    lastPtr.current = { x: px, y: py }
    lastIntro.current = intro

    ink.current.set(experienceState.ink)
    accent.current.set(experienceState.accent)

    const skills = chapterLocal(p, CHAPTERS.skills.start, CHAPTERS.skills.end)
    const work = chapterLocal(p, CHAPTERS.work.start, CHAPTERS.work.end)
    const about = chapterLocal(p, CHAPTERS.about.start, CHAPTERS.about.end)
    const contact = chapterLocal(p, CHAPTERS.contact.start, CHAPTERS.contact.end)

    const explode = Math.max(skills * (1 - work * 0.85), 0)
    // About starts packing; contact locks the dice
    const toDice = Math.min(1, about * 0.75 + contact)

    // Break fades out only as we lock into the clean die
    const broken = 1 - softstep(toDice)

    base.forEach((cell, i) => {
      const n = i / COUNT
      const burst = 1 + explode * (1.4 + (i % 7) * 0.14)
      const swirl = explode * n * Math.PI * 1.5
      const ox = Math.cos(swirl + i) * explode * (0.85 + (i % 5) * 0.2)
      const oy = Math.sin(swirl * 0.7) * explode * 0.65
      const oz = (0.4 + Math.sin(i * 0.55)) * explode * 1.4

      const fromX = cell.wall.x + cell.breakX * broken + ox
      const fromY = cell.wall.y + cell.breakY * broken + oy
      const fromZ = cell.wall.z + cell.breakZ * broken + oz

      const rx = MathUtils.lerp(fromX, cell.dice.x, toDice)
      const ry = MathUtils.lerp(fromY, cell.dice.y, toDice)
      const rz = MathUtils.lerp(fromZ, cell.dice.z, toDice)

      // Wall: broken tilts. Explode: tip as cards. Dice: axis-aligned cells.
      const wallRotX = cell.tiltX * broken + explode * 0.85 * ((i % 3) - 1)
      const wallRotY = cell.tiltY * broken + explode * 0.4 * ((i % 5) - 2)
      const wallRotZ = cell.tiltZ * broken + explode * 0.55 * ((i % 4) - 1.5)
      const rotX = MathUtils.lerp(wallRotX, 0, toDice)
      const rotY = MathUtils.lerp(wallRotY, 0, toDice)
      const rotZ = MathUtils.lerp(wallRotZ, 0, toDice)

      // Wall: uneven plates. Dice: uniform cubic lattice (unchanged)
      const plateSx = cell.sx
      const plateSy = cell.sy
      const cubeS = 0.46
      const sx = MathUtils.lerp(plateSx, cubeS, toDice)
      const sy = MathUtils.lerp(plateSy, cubeS, toDice)
      // 0.07 × ~6.6 ≈ 0.46 — match XY so each cell reads as a little cube
      const sz = MathUtils.lerp(1, 6.6, toDice)

      dummy.position.set(rx, ry, rz)
      dummy.rotation.set(rotX, rotY, rotZ)
      dummy.scale.set(sx, sy, sz)
      dummy.updateMatrix()
      inst.setMatrixAt(i, dummy.matrix)

      tint.current.copy(ink.current).lerp(accent.current, (i % 7 === 0 ? 0.48 : 0.05) + work * 0.28)
      inst.setColorAt(i, tint.current)
    })

    inst.instanceMatrix.needsUpdate = true
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true

    // Dead-on wall at start; orbit into a classic three-face die
    const turn = softstep(toDice)
    // Mouse steers the die on yaw/pitch once packing begins (wall stays face-on)
    const steer = softstep(turn)
    root.rotation.y = MathUtils.lerp(0, 0.55, turn) + px * 0.72 * steer
    root.rotation.x = MathUtils.lerp(0, -0.32, turn) + py * 0.55 * steer
    root.position.set(0, MathUtils.lerp(0, -0.04, turn), 0)
    // Slightly larger at the end so the die reads as an object, not a field
    root.scale.setScalar(Math.max(0.001, intro) * MathUtils.lerp(1, 1.15, turn))

    if (edges.current) {
      // Cube outline only once packing reads as a die — never on the wall
      edges.current.visible = turn > 0.08
      edges.current.rotation.set(0, 0, 0)
      edges.current.scale.setScalar(MathUtils.lerp(0.92, 1.02, turn))
      const mat = edges.current.material
      if (!Array.isArray(mat) && 'opacity' in mat) {
        mat.opacity = MathUtils.lerp(0, 0.55, turn)
      }
    }

    if (needsIdleSpin) {
      // Keep wall face-on — no idle yaw that tips the facade
      lastP.current = p - 0.001
    }
  })

  return (
    <group ref={group}>
      <lineSegments ref={edges} geometry={edgeGeo} visible={false}>
        <lineBasicMaterial color="#c9a27a" transparent opacity={0} />
      </lineSegments>
      <instancedMesh ref={mesh} args={[cellGeo, undefined, COUNT]}>
        <meshStandardMaterial roughness={0.28} metalness={0.55} transparent opacity={0.92} />
      </instancedMesh>
    </group>
  )
}
