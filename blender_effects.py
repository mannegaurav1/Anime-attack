# Renders looping effect sheets (4x4, black background for additive blending).
import bpy, sys, math, os
from PIL import Image
OUT=sys.argv[1]; SC=sys.argv[2]; N=16; R=192
def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.samples=24; c.use_denoising=False; c.volume_step_rate=0.5
    s.render.resolution_x=s.render.resolution_y=R; s.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=(0,0,0,1)
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=3.2
    o=bpy.data.objects.new('c',cam); s.collection.objects.link(o); o.location=(0,-6,0); o.rotation_euler=(math.pi/2,0,0); s.camera=o
    return s
def volume(kind,col):
    bpy.ops.mesh.primitive_cube_add(size=3.1); ob=bpy.context.object
    m=bpy.data.materials.new('m'); m.use_nodes=True; ob.data.materials.append(m)
    t=m.node_tree; t.nodes.clear(); L=t.links.new
    def n(k): return t.nodes.new(k)
    def math_(op,a,b=None):
        x=n('ShaderNodeMath'); x.operation=op
        for i,v in enumerate([a,b]):
            if v is None: continue
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: L(v,x.inputs[i])
        return x.outputs[0]
    tc=n('ShaderNodeTexCoord')
    ln=n('ShaderNodeVectorMath'); ln.operation='LENGTH'; L(tc.outputs['Object'],ln.inputs[0]); d=ln.outputs['Value']
    # swirl: rotate the noise lookup more strongly near the middle
    rot=n('ShaderNodeVectorRotate'); rot.rotation_type='Y_AXIS'; L(tc.outputs['Object'],rot.inputs['Vector']); L(math_('MULTIPLY',d,4.0 if kind!='fire' else 0.6),rot.inputs['Angle'])
    add=n('ShaderNodeVectorMath'); L(rot.outputs[0],add.inputs[0])
    noise=n('ShaderNodeTexNoise'); noise.noise_dimensions='3D'; noise.inputs['Scale'].default_value=2.6 if kind!='fire' else 2.2; noise.inputs['Detail'].default_value=3; L(add.outputs[0],noise.inputs['Vector'])
    ridge=math_('SUBTRACT',1.0,math_('MULTIPLY',math_('ABSOLUTE',math_('SUBTRACT',noise.outputs[0],0.5)),9.0))
    ridge=math_('POWER',math_('MAXIMUM',ridge,0.0),3.0)
    def fall(r,p): return math_('POWER',math_('MAXIMUM',math_('SUBTRACT',1.0,math_('DIVIDE',d,r)),0.0),p)
    if kind=='fire':
        dens=math_('MULTIPLY',math_('MAXIMUM',math_('SUBTRACT',noise.outputs[0],0.38),0.0),math_('MULTIPLY',fall(1.35,1.2),60.0))
    else:
        dens=math_('MULTIPLY',ridge,math_('MULTIPLY',fall(1.4,0.8),7.0))
    core=math_('MULTIPLY',fall(0.62,2.0),22.0)
    halo=math_('MULTIPLY',fall(1.5,3.0),1.6)
    def emit(color,strength):
        e=n('ShaderNodeEmission'); e.inputs['Color'].default_value=(*color,1); L(strength,e.inputs['Strength']); return e.outputs[0]
    white=tuple(min(1,c*.35+.65) for c in col)
    a=n('ShaderNodeAddShader'); L(emit(col,math_('ADD',dens,halo)),a.inputs[0]); L(emit(white,core),a.inputs[1])
    out=n('ShaderNodeOutputMaterial'); L(a.outputs[0],out.inputs['Volume'])
    return add
COL={'rasengan':(0.02,0.42,1.0),'blue':(0.015,0.09,1.0),'red':(1.0,0.015,0.02),'purple':(0.38,0.015,1.0),'fire':(1.0,0.16,0.008)}
for name,col in COL.items():
    s=setup(); add=volume('fire' if name=='fire' else 'swirl',col); frames=[]
    for i in range(N):
        a=2*math.pi*i/N
        # noise offset moves on a circle so the loop is seamless
        add.inputs[1].default_value=(0.35*math.cos(a),0.35*math.sin(a),0.35*math.sin(a+1.6))
        p=f'{SC}/{name}{i}.png'; s.render.filepath=p; bpy.ops.render.render(write_still=True); frames.append(Image.open(p).convert('RGB'))
    sheet=Image.new('RGB',(R*4,R*4))
    for i,f in enumerate(frames): sheet.paste(f,((i%4)*R,(i//4)*R))
    sheet.save(f'{OUT}/{name}.jpg',quality=88); print('done',name,flush=True)
