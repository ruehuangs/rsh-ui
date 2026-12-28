"""十二面体日历模型。

在 Blender 4.2+ 中运行（已在 5.3 验证）：

    blender --background --python packages/components/dodeca-calendar/model/dodecahedron.py

脚本新建（或重建）DodecaCalendar 场景，不改动其他场景：12 个五边形面片按展开图挂在
铰链上，第 0 帧是平面展开图，第 24 帧折成正十二面体。之后导出 glb，以 base64 写入
../src/model.ts。

坐标：展开图在 XZ 平面，正面朝 -Y，即前视图（小键盘 1）看到的样子；导出 glTF（Y 朝上）
后展开图在 XY 平面，正面朝 +Z。

节点约定（组件按名字查找）：
- face-01 ~ face-12：对应 1 ~ 12 月，材质 dodeca-front 是正面（贴月历），dodeca-paper 是背面和侧边
- hinge-XX：face-XX 与父面之间的铰链，原点在公共边中点，局部 X 轴沿公共边
- 正面 UV：贴图朝上 = 展开图朝上，五边形外接圆正好占满 [0, 1] 方形
"""

import base64
import math
import os
import tempfile

import bmesh
import bpy
from mathutils import Matrix, Quaternion, Vector

SCENE = 'DodecaCalendar'
ROOT = 'dodeca-calendar'
FRONT_MATERIAL = 'dodeca-front'
PAPER_MATERIAL = 'dodeca-paper'

EDGE = 1.0  # 棱长
THICKNESS = 0.012  # 纸厚，向背面长
FOLD_FRAMES = (0, 24)  # 平面展开图 -> 折好

R = EDGE / (2 * math.sin(math.pi / 5))  # 五边形外接圆半径
DIHEDRAL = math.acos(-1 / math.sqrt(5))  # 正十二面体二面角，约 116.565°
FOLD = math.pi - DIHEDRAL  # 每条铰链折过的角度，约 63.435°

FRONT = Vector((0, -1, 0))  # 正面法线
U = Vector((1, 0, 0))  # 展开图横轴
V = Vector((0, 0, 1))  # 展开图纵轴（朝上）

# 展开图：四月、九月各是一朵“花”的中心，六月与七月相连。
# (月份, 父面, 连接边外法线的方向°)，方向在展开图平面内量，0° 朝右、90° 朝上。
# 四月是根，顶点朝上；父面总排在子面前面。
NET = [
    (1, 4, 126),
    (2, 4, 54),
    (3, 4, 198),
    (5, 4, 342),
    (6, 4, 270),
    (7, 6, 234),
    (9, 7, 270),
    (8, 9, 162),
    (10, 9, 18),
    (11, 9, 234),
    (12, 9, 306),
]
ROOT_MONTH = 4


def face_name(month):
    return f'face-{month:02d}'


def to3d(p):
    return U * p.x + V * p.y


def center_of(verts):
    return sum(verts, Vector((0, 0))) / len(verts)


def reflect(p, a, b):
    """点 p 关于直线 ab 的对称点"""
    d = (b - a).normalized()
    foot = a + d * (p - a).dot(d)
    return foot * 2 - p


def layout():
    """平面展开图：每个面的 5 个顶点（2D，逆时针）和它与父面的公共边"""
    faces = {
        ROOT_MONTH: [
            Vector((R * math.cos(a), R * math.sin(a)))
            for a in (math.radians(90 + 72 * k) for k in range(5))
        ]
    }
    links = {}
    for month, parent, direction in NET:
        verts = faces[parent]
        center = center_of(verts)
        rad = math.radians(direction)
        want = Vector((math.cos(rad), math.sin(rad)))

        def facing(i):
            mid = (verts[i] + verts[(i + 1) % 5]) / 2
            return (mid - center).normalized().dot(want)

        k = max(range(5), key=facing)
        a, b = verts[k], verts[(k + 1) % 5]
        # 镜像会把逆时针变成顺时针，倒序后恢复
        faces[month] = [reflect(p, a, b) for p in reversed(verts)]
        links[month] = (a, b)
    return faces, links


def hinge_frame(a2, b2, child_center2):
    """铰链坐标系（世界）：原点在公共边中点，X 沿公共边，Y 指向子面，Z 为正面法线"""
    a, b, c = to3d(a2), to3d(b2), to3d(child_center2)
    mid = (a + b) / 2
    y = (c - mid).normalized()
    x = y.cross(FRONT)
    m = Matrix((x, y, FRONT)).transposed().to_4x4()
    m.translation = mid
    return m


def get_material(name, color):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = color
        bsdf.inputs['Roughness'].default_value = 1.0
        bsdf.inputs['Metallic'].default_value = 0.0
    return mat


def face_mesh(name, verts2, frame, front_mat, paper_mat):
    """一片带厚度的五边形，顶点用铰链局部坐标"""
    inv = frame.inverted()
    center2 = center_of(verts2)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap')

    front = [bm.verts.new(inv @ to3d(p)) for p in verts2]
    back = [bm.verts.new(inv @ (to3d(p) - FRONT * THICKNESS)) for p in verts2]

    face = bm.faces.new(front)
    face.material_index = 0
    for loop, p in zip(face.loops, verts2):
        rel = (p - center2) / (2 * R)
        loop[uv].uv = (0.5 + rel.x, 0.5 + rel.y)

    bm.faces.new(list(reversed(back))).material_index = 1
    for i in range(5):
        j = (i + 1) % 5
        bm.faces.new((front[i], back[i], back[j], front[j])).material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

    me = bpy.data.meshes.get(name) or bpy.data.meshes.new(name)
    me.clear_geometry()
    # 先设材质槽再写几何：materials.clear() 会把面的 material_index 清零
    me.materials.clear()
    me.materials.append(front_mat)
    me.materials.append(paper_mat)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = False
    return me


def add_object(scene, name, data, parent):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
        obj.matrix_parent_inverse = Matrix.Identity(4)
    return obj


def clear_scene(scene):
    """只删除仅属于本场景的对象"""
    for obj in list(scene.objects):
        if all(s == scene for s in obj.users_scene):
            bpy.data.objects.remove(obj, do_unlink=True)


def build():
    scene = bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
    clear_scene(scene)
    scene.frame_start, scene.frame_end = FOLD_FRAMES
    scene.render.fps = 24

    front_mat = get_material(FRONT_MATERIAL, (1.0, 1.0, 1.0, 1.0))
    paper_mat = get_material(PAPER_MATERIAL, (0.88, 0.89, 0.9, 1.0))

    faces2, links = layout()
    root = add_object(scene, ROOT, None, None)
    root.empty_display_size = 0.2

    world = {ROOT_MONTH: Matrix.Identity(4)}
    objects = {
        ROOT_MONTH: add_object(
            scene,
            face_name(ROOT_MONTH),
            face_mesh(face_name(ROOT_MONTH), faces2[ROOT_MONTH], world[ROOT_MONTH], front_mat, paper_mat),
            root,
        )
    }

    for month, parent, _ in NET:
        a, b = links[month]
        frame = hinge_frame(a, b, center_of(faces2[month]))
        world[month] = frame

        hinge = add_object(scene, f'hinge-{month:02d}', None, objects[parent])
        hinge.empty_display_type = 'SINGLE_ARROW'
        hinge.empty_display_size = 0.25
        hinge.rotation_mode = 'QUATERNION'

        local = world[parent].inverted() @ frame
        loc, q_flat, _ = local.decompose()
        # 绕铰链 X 轴转 -FOLD：子面折向背面
        q_fold = q_flat @ Quaternion((1, 0, 0), -FOLD)
        if q_flat.dot(q_fold) < 0:
            q_fold.negate()
        hinge.location = loc
        for frame_no, q in zip(FOLD_FRAMES, (q_flat, q_fold)):
            hinge.rotation_quaternion = q
            hinge.keyframe_insert('rotation_quaternion', frame=frame_no)

        me = face_mesh(face_name(month), faces2[month], frame, front_mat, paper_mat)
        objects[month] = add_object(scene, face_name(month), me, hinge)

    return scene


def front_vertices(scene, frame):
    scene.frame_set(frame)
    points = []
    for month in range(1, 13):
        obj = scene.objects[face_name(month)]
        me = obj.data
        for poly in me.polygons:
            if poly.material_index == 0:
                points += [obj.matrix_world @ me.vertices[i].co for i in poly.vertices]
    return points


def check(scene):
    """平面时所有正面共面；折好后 60 个角点重合成 20 个顶点"""
    flat = front_vertices(scene, FOLD_FRAMES[0])
    assert all(abs(p.y) < 1e-6 for p in flat), 'flat net is not planar'

    folded = front_vertices(scene, FOLD_FRAMES[1])
    clusters = []
    for p in folded:
        for c in clusters:
            if (c[0] - p).length < 1e-4:
                c.append(p)
                break
        else:
            clusters.append([p])
    assert len(clusters) == 20, f'folded solid has {len(clusters)} vertices, expected 20'
    assert all(len(c) == 3 for c in clusters), 'every vertex should join 3 faces'
    center = sum(folded, Vector()) / len(folded)
    radii = [(p - center).length for p in folded]
    assert max(radii) - min(radii) < 1e-4, 'folded vertices are not on one sphere'
    return {'vertices': len(clusters), 'circumradius': round(max(radii), 5)}


def export(scene, path):
    view_layer = scene.view_layers[0]
    for obj in scene.objects:
        obj.select_set(True, view_layer=view_layer)
    view_layer.update()
    options = dict(
        filepath=path,
        export_format='GLB',
        use_active_scene=True,
        use_selection=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_cameras=False,
        export_lights=False,
        export_extras=False,
        export_animations=True,
        # 整个场景烘成一段动画，逐帧采样。export_frame_step 大于 1 时导出器会改用 STEP 插值，不要改
        export_animation_mode='SCENE',
        export_anim_scene_split_object=False,
        export_frame_range=True,
        export_frame_step=1,
        export_force_sampling=True,
        export_optimize_animation_size=False,
        export_anim_slide_to_zero=True,
    )
    if bpy.context.window and bpy.context.window.scene == scene:
        bpy.ops.export_scene.gltf(**options)
    else:
        # 后台模式没有窗口
        with bpy.context.temp_override(scene=scene, view_layer=view_layer):
            bpy.ops.export_scene.gltf(**options)


def write_module(glb_path, ts_path):
    with open(glb_path, 'rb') as f:
        data = base64.b64encode(f.read()).decode('ascii')
    with open(ts_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// 由 model/dodecahedron.py 在 Blender 中生成，不要手动修改\n')
        f.write('/** 十二面体日历模型：glb 的 base64 */\n')
        f.write('export const dodecaCalendarModel =\n')
        f.write(f"  '{data}'\n")
    return len(data)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    scene = build()
    if bpy.context.window:
        bpy.context.window.scene = scene
    info = check(scene)

    glb_path = os.path.join(tempfile.gettempdir(), 'dodeca-calendar.glb')
    export(scene, glb_path)
    info['glb_bytes'] = os.path.getsize(glb_path)
    info['base64_chars'] = write_module(glb_path, os.path.join(here, '..', 'src', 'model.ts'))

    scene.frame_set(FOLD_FRAMES[1])
    return info


if __name__ == '__main__':
    print(main())
