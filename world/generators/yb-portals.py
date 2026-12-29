"""Blender source for the two approach walls. One metre per unit.

Local X points right when facing the mouth, Y into the tunnel. The
origin is the upper road centre at the structural headwall. The tube
in yb-tunnel owns the backing, both openings and the actual arch.
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
materials = {}
concrete = '#9e9a90'
steel = '#929fa0'
earth = '#393932'


def block(name, x0, x1, front, back, base, top, colour, through=2):
    # Dimensions described looking at the face. Outward is Blender -Y.
    low = Vector((min(x0, x1), -front, base))
    high = Vector((max(x0, x1), -back, top))
    if min(high - low) <= 0:
        raise ValueError(name)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(low + high) / 2)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = high - low
    obj['through_level'] = through
    if colour not in materials:
        mat = bpy.data.materials.new(colour)
        mat.diffuse_color = tuple(((v / 255 + .055) / 1.055) ** 2.4
                                  for v in bytes.fromhex(colour[1:])) + (1,)
        materials[colour] = mat
    obj.data.materials.append(materials[colour])
    for collection in obj.users_collection:
        collection.objects.unlink(obj)
    for level in range(through + 1):
        levels[level].objects.link(obj)


def rail(a, b, out, z):
    block('rail', a, b, out + .12, out - .12, z + .66, z + .88, steel, 1)
    bays = math.ceil(abs(b - a) / 3.8)
    for i in range(bays + 1):
        x = a + (b - a) * i / bays
        block('bracket', x - .08, x + .08, out + .05, out - .29,
              z - .1, z + .7, '#717979', 1)


def courses(outside):
    # Inner and outer offset, projection, wall height and concrete finish.
    return [(11.18, 13.06, 18, 2.1, '#88867d'),
            (13.06, 15.05, 14, 4.45, '#999489'),
            (15.05, outside, 10.4, 6.82, '#aaa499')]


def corner(sign, inside, outside, out, run, end, height, east):
    def wall(name, a, b, front, back, bottom, top, colour, level=3):
        block(name, sign * a, sign * b, front, back, bottom, top, colour, level)

    # A continuous folded wall, with the short cheek tied into the headwall.
    wall('cheek', inside - .46, inside + .46, out + .42, -.25, -8, height, concrete)
    wall('return', inside, outside + .5, out + .48, out - .48,
         -8, height, '#96948c')
    if east:
        rail(sign * inside, sign * outside, out + .18, height)
    if run:
        # Retained earth at the ends varies markedly between the two cuts.
        outer_top = 15.3 if east else (12.7 if sign < 0 else 10)
        wall('flank', outside - .62, outside + .62, run + .6, out - .4,
             -8, outer_top, '#918e84')
        wall('turn', outside, end, run + .6, run - .6, -8, outer_top, '#918e84')
    else:
        wall('end', outside - .55, outside + .55, out + .44, .12, -8, height, concrete)

    # Back risers connect the narrow longitudinal courses to the returns.
    for i, (a, b, reach, h, colour) in enumerate(courses(outside)):
        wall('course', a, a + .49, reach, .58, -8, h, colour, 2)
        wall('riser', a, b + .1, out + 1.55 - i * .43, out - .1, -8, h, colour, 2)
        wall('coping', a - .04, a + .53, reach, out, h - .06, h + .08, '#b7b2a6', 1)


def model(east):
    corners = ([(15.95, 22, 2.22, 11.15, 28.2), (13.34, 21, 3, 0, 21)]
               if east else [(13.34, 18.66, 1.95, 10.44, 28.2),
                             (15.65, 20.77, 1.98, 10.4, 31.6)])
    for sign, dims in zip((-1, 1), corners):
        corner(sign, *dims, 15.84 if east else 13.35, east)
    if east:
        rail(-corners[0][0], corners[1][0], .79, 15.4)
    for i in range(-3, 4):
        x = i * 3.72
        block('form-joint', x - .022, x + .022, 1.04, .67,
              10.55 - .035 * x * x, 15.37, '#79776f', 0)

    # Retained soil between the courses, set down below their coping.
    # Overlap the concrete on both sides and run into the back risers.
    for sign, (inside, outside, out, _, _) in zip((-1, 1), corners):
        for a, b, reach, h, colour in courses(outside):
            block('fill', sign * (a + .32), sign * (b + .18),
                  reach - .35, .67, -7.8, h - .26, earth, 2)
            block('toe', sign * (a + .28), sign * b,
                  reach - .12, reach - .54, -8, h - .18, colour, 2)

        # At either side the shoulder bears down outside the bore wall.
        # The short return retains the land beyond the end of the parapet.
        block('shoulder', sign * 11.34, sign * (inside + .36),
              .62, -6, -7.8, 14.12 if east else 12.56, earth, 2)
        block('bank', sign * (inside + .24), sign * (outside - .25),
              out, -5.75, -7.7, 14.04 if east else 12.48, earth, 2)

    # The first 2 m (east) and 3.65 m (west) of the bore are open above.
    # Seat in the roof slab and bury the heel under uninterrupted ground.
    block('cover', -corners[0][0] + .20, corners[1][0] - .20,
          .42, -9 if east else -8, 9.92, 14.22 if east else 14.54, earth, 2)


def members(collection):
    # Read the evaluated Blender boxes back into the road frame. A vertical
    # member's section is depth along the road, then width across it.
    bpy.context.view_layer.update()
    for obj in collection.objects:
        points = [obj.matrix_world @ v.co for v in obj.data.vertices]
        axes = [sorted({round(p[i], 3) for p in points}) for i in range(3)]
        if len(points) != 8 or any(len(values) != 2 for values in axes):
            raise ValueError(obj.name)
        (left, right), (front, back), (bottom, top) = axes
        yield dict(name=obj.name.split('.')[0], colour=obj.active_material.name,
                   level=obj['through_level'], size=[round(back-front, 3), round(right-left, 3)],
                   out=-(front+back)/2, right=(left+right)/2, bottom=bottom, top=top)


result = {}
for end in ['east', 'west']:
    parent = bpy.data.collections.new(end)
    scene.collection.children.link(parent)
    levels = []
    for level in range(4):
        group = bpy.data.collections.new(f'{end} level {level}')
        parent.children.link(group)
        group.hide_viewport = group.hide_render = level > 0
        levels.append(group)
    model(end == 'east')
    result[end] = list(members(levels[0]))
    parent.hide_viewport = parent.hide_render = end == 'west'

if len(sys.argv) == 2:
    assets = Path(sys.argv[1])
    credit = bpy.data.texts.new('LICENSE')
    credit.write((assets / 'LICENSE').read_text())
    guide = bpy.data.texts.new('README')
    guide.write(__doc__)
    # Omit UI workspaces and local file browser paths.
    bpy.data.libraries.write(str(assets / 'blender/structures/yb-portals.blend'),
                             {scene, credit, guide}, fake_user=True, compress=True)
print(json.dumps(result))
