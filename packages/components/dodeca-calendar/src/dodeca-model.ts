import { AnimationMixer, Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { dodecaCalendarModel } from './model'

import type { AnimationAction, AnimationClip, Mesh, Object3D } from 'three'

/** 与 model/dodecahedron.py 中的材质名一致 */
const FRONT_MATERIAL = 'dodeca-front'
const MONTHS = 12

const decodeBase64 = (data: string) => {
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes.buffer
}

/** 节点自己的网格。多材质的网格在 three.js 里是一个 Group，每种材质一个子 Mesh */
const ownMeshes = (node: Object3D) =>
  [node, ...node.children].filter((o): o is Mesh => (o as Mesh).isMesh)

/**
 * Blender 导出的十二面体日历模型（见 model/dodecahedron.py）。
 * 12 个月的面片按展开图挂在铰链上，fold(0) 是平面展开图，fold(1) 是正十二面体。
 */
export class DodecaModel {
  /** 每个月的正面（贴月历），下标 0 为一月 */
  readonly fronts: Mesh[] = []
  /** 背面和侧边 */
  readonly papers: Mesh[] = []
  /** 平面展开图的包围盒 */
  readonly flatBox = new Box3()
  /** 折好后的包围盒 */
  readonly foldedBox = new Box3()
  /** 折好后的外接球半径 */
  readonly radius: number

  private readonly mixer: AnimationMixer
  private readonly actions: AnimationAction[]

  constructor(
    readonly root: Object3D,
    clips: AnimationClip[]
  ) {
    for (let m = 1; m <= MONTHS; m++) {
      const name = `face-${String(m).padStart(2, '0')}`
      const face = root.getObjectByName(name)
      const meshes = face ? ownMeshes(face) : []
      const front = meshes.find(
        (mesh) =>
          !Array.isArray(mesh.material) && mesh.material.name === FRONT_MATERIAL
      )
      if (!front) throw new Error(`[RshDodecaCalendar] model has no ${name}`)
      this.fronts.push(front)
      this.papers.push(...meshes.filter((mesh) => mesh !== front))
    }

    // 只用 time 定位，不让 mixer 自己走
    this.mixer = new AnimationMixer(root)
    this.actions = clips.map((clip) => {
      const action = this.mixer.clipAction(clip)
      action.play()
      action.paused = true
      return action
    })

    this.fold(0)
    this.flatBox.setFromObject(root, true)
    this.fold(1)
    this.foldedBox.setFromObject(root, true)

    const center = this.foldedBox.getCenter(new Vector3())
    const p = new Vector3()
    let radius = 0
    for (const mesh of this.fronts) {
      const position = mesh.geometry.getAttribute('position')
      for (let i = 0; i < position.count; i++) {
        p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
        radius = Math.max(radius, p.distanceTo(center))
      }
    }
    this.radius = radius
  }

  /** 0 为平面展开图，1 为十二面体 */
  fold(progress: number) {
    for (const action of this.actions) {
      action.time = progress * action.getClip().duration
    }
    this.mixer.update(0)
    this.root.updateMatrixWorld(true)
  }

  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.root)
    this.root.traverse((o) => {
      if ((o as Mesh).isMesh) (o as Mesh).geometry.dispose()
    })
  }
}

export async function loadDodecaModel() {
  const gltf = await new GLTFLoader().parseAsync(
    decodeBase64(dodecaCalendarModel),
    ''
  )
  return new DodecaModel(gltf.scene, gltf.animations)
}
