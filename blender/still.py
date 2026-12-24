import sys; sys.path.insert(0, __file__.rsplit("/", 1)[0]); from world import *
w, h, n = [int(x) for x in sys.argv[2:5]]; s = reset(n); room(); oven(); nora(); lights(); shots = {"over": ((-.95, -2.25, 1.86), (.12, -.75, 1.2), 42), "side": ((-1.0, -1.35, 1.5), (.2, -.8, 1.2), 45), "eyes": ((.13, -1.02, 1.42), (.35, -.4835, 1.07), 30)}
for k in sys.argv[5:]: camera(*shots[k]); s.render.resolution_x, s.render.resolution_y = w, h; s.render.filepath = f"{sys.argv[1]}/{k}.png"; bpy.ops.render.render(write_still=True)
