import sys, os, json
# usage: python export_dock.py <out_dir>   (CAD_DIR = the Claude Buddy case CAD folder)
CAD = os.environ["CAD_DIR"]
sys.path[:0] = [CAD, CAD + "/pi", CAD + "/pi2"]
import cadquery as cq
import buddy_b11 as B
import hw_picase as H
import picase as P
import buddy_v7 as V7
import trimesh

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
parts = B.build_all()
hw = {k: P.to_world(v).translate((0, 0, B.SPT)) for k, v in H.assembly().items()}
info = {"parts": {}, "hw": {}}
scene = trimesh.Scene()
def add(name, w, group):
    path = f"{OUT}/{name}.stl"
    cq.exporters.export(w, path, tolerance=0.08, angularTolerance=0.12)
    m = trimesh.load(path)
    bb = w.val().BoundingBox()
    info[group][name] = dict(xmin=bb.xmin, xmax=bb.xmax, ymin=bb.ymin, ymax=bb.ymax, zmin=bb.zmin, zmax=bb.zmax, tris=len(m.faces))
    scene.add_geometry(m, node_name=name, geom_name=name)
for k, v in parts.items(): add(k, v, "parts")
for k, v in hw.items(): add("hw_" + k, v, "hw")
info["P0"] = list(B.P0); info["TILT"] = V7.TILT; info["LED_Z"] = B.LED_Z; info["HEAD_OFF"] = list(B.head_off())
info["WIN_PITCH"] = V7.WIN_PITCH; info["WIN_D"] = V7.WIN_D; info["WIN_DZ"] = B.WIN_DZ
scene.export(f"{OUT}/dock.glb")
json.dump(info, open(f"{OUT}/info.json", "w"), indent=1)
print(json.dumps(info, indent=1)[:3000])
