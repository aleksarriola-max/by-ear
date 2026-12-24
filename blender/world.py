"""The kitchen, the microwave and Nora, who wears the glasses. Metres; z up; the back wall is y = 0."""
from kit import *
import random
PANEL = dict(c=(.352, -.4855, 1.075), w=.15, h=.2325)            # where the live glass goes. The web page and the film draw the keys there.
WALL, TILE, GROUT, WOOD, DEEP, CREAM, CORAL, STEEL = "#2c5f73", "#3b7d8f", "#1f4757", "#b9733f", "#173445", "#f6ead4", "#ee6a50", "#c9ced2"
def room():
    a = []; r = random.Random(4); A = a.append
    A(box((0, .05, 1.35), (4.6, .1, 2.9), mat(WALL, .9), 0)); A(box((0, -1.6, -.05), (4.6, 3.6, .1), mat("#7b5337", .55), 0))
    for i in range(12): A(box((-2.2+i*.4, -1.6, .001), (.004, 3.6, .004), mat("#4f3322"), 0))
    # tiles
    A(box((0, -.004, 1.2), (3.5, .012, .5), mat(GROUT, .9), 0)); w, h = .118, .058
    for j in range(8):
        for i in range(-15, 16):
            x = i*.122+(.061 if j % 2 else 0)
            if abs(x) < 1.72: A(box((x, -.012, .955+j*.062+.029), (w, .014, h), mat(r.choice([TILE, "#418a9b", "#35717f", "#4a94a3"] if r.random() > .05 else ["#f0c987"]), .22), .003))
    # counter
    for i in range(6): A(box((-1.45+i*.58, -.3, .44), (.565, .56, .8), mat(DEEP, .5), .008)); A(tube([(-1.55+i*.58, -.592, .74), (-1.45+i*.58, -.612, .74), (-1.35+i*.58, -.592, .74)], .006, mat("#d9a441", .3)))
    A(box((0, -.31, .89), (3.55, .66, .055), mat(WOOD, .4), .012)); 
    for i in range(9): A(box((0, -.6+i*.07, .9185), (3.5, .0015, .001), mat("#8d5429"), 0))
    # shelf with things on it
    A(box((-.62, -.13, 1.62), (1.15, .24, .03), mat(WOOD, .45), .008))
    for x in (-1.1, -.14): A(tube([(x, -.02, 1.46), (x, -.18, 1.6)], .008, mat("#d9a441", .3)))
    for x, h_, c in ((-1.08, .14, CORAL), (-.95, .11, CREAM), (-.82, .17, "#f0b429")): A(lathe([(0, 0), (.045, 0), (.05, .01), (.05, h_), (.044, h_+.008), (.044, h_+.03), (.047, h_+.032), (.047, h_+.045), (0, h_+.047)], (x, -.13, 1.635), mat(c, .35)))
    for x, c in ((-.6, CREAM), (-.48, "#7fc4b8"), (-.36, CORAL)): A(lathe([(0, 0), (.03, 0), (.038, .02), (.04, .085), (.036, .085), (.034, .02), (0, .015)], (x, -.13, 1.635), mat(c, .3))); A(tube([(x+.037, -.13, 1.70), (x+.068, -.13, 1.695), (x+.065, -.13, 1.665), (x+.036, -.13, 1.66)], .006, mat(c, .3)))
    A(lathe([(0, 0), (.05, 0), (.068, .1), (.06, .1), (.045, .02), (0, .02)], (-.2, -.13, 1.635), mat("#d4704a", .7)))
    for i in range(26): t = r.random()*6.28; q = .05+r.random()*.09; A(ball((-.2+math.cos(t)*q, -.13+math.sin(t)*q*.7, 1.76+r.random()*.11), (.032, .014, .05), mat(r.choice(["#4f9b63", "#3c7f52", "#7bbd6f"]), .6), (r.random()-.5, r.random()-.5, t), seg=10))
    # window, night, moon, the houses across the street
    X = 1.12; A(box((X, -.002, 1.72), (.86, .03, .8), mat(CREAM, .5), .01)); A(box((X, -.02, 1.72), (.76, .01, .7), mat("#15294a", 1, .5), 0)); A(ball((X+.2, -.03, 1.93), (.055, .004, .055), mat("#fff1c4", 1, 3)))
    for i in range(7): hh = .1+r.random()*.16; x = X-.33+i*.11; A(box((x, -.028, 1.37+hh/2), (.1, .006, hh), mat("#0c1a30", 1), 0)); [A(box((x-.025+.05*k, -.033, 1.4+n*.05), (.016, .003, .022), mat("#ffc862", 1, 2.2), 0)) for k in range(2) for n in range(int(hh/.055)) if r.random() > .45]
    for i in range(16): A(ball((X-.35+r.random()*.7, -.027, 1.66+r.random()*.4), .0024, mat("#ffffff", 1, 3), seg=8))
    A(box((X, -.03, 1.72), (.022, .02, .72), mat(CREAM, .5), .004)); A(box((X, -.03, 1.72), (.78, .02, .022), mat(CREAM, .5), .004)); A(box((X, -.06, 1.31), (.94, .12, .03), mat(CREAM, .5), .008))
    # counter things: board, bread, kettle, fruit
    A(box((-.72, -.33, .932), (.42, .27, .022), mat("#d99a5b", .5), .01)); A(ball((-.78, -.33, .985), (.13, .075, .06), mat("#c9813e", .8)))
    for i in range(4): A(box((-.86+i*.05, -.33, 1.036), (.008, .08, .008), mat("#f2cf94", .9), .003, (0, .2, .3)))
    A(lathe([(0, 0), (.095, 0), (.1, .02), (.082, .15), (.06, .185), (.055, .19), (0, .2)], (-1.2, -.3, .92), mat(CORAL, .25))); A(ball((-1.2, -.3, 1.128), .013, mat("#222b33", .4))); A(tube([(-1.27, -.3, 1.08), (-1.29, -.3, 1.2), (-1.2, -.3, 1.235), (-1.11, -.3, 1.2), (-1.13, -.3, 1.08)], .01, mat("#222b33", .4))); A(tube([(-1.12, -.3, .99), (-1.07, -.3, 1.03), (-1.045, -.3, 1.085)], .015, mat(CORAL, .25)))
    A(lathe([(0, 0), (.05, 0), (.06, .012), (.125, .075), (.119, .078), (.055, .02), (0, .018)], (1.05, -.3, .92), mat(CREAM, .35)))
    for i, c in enumerate(["#f0b429", "#ee6a50", "#f0b429", "#8fc05f", "#ee6a50"]): t = i*1.256; A(ball((1.05+math.cos(t)*.055, -.3+math.sin(t)*.055, .985+(.03 if i == 4 else 0)), .04, mat(c, .4), seg=22))
    A(tube([(.62, -.05, 2.7), (.62, -.45, 2.35), (.62, -.45, 2.18)], .006, mat("#222b33"))); A(lathe([(.03, .16), (.05, .14), (.15, .01), (.155, 0), (.145, 0), (.045, .13), (0, .14)], (.62, -.45, 2.05), mat("#f0b429", .4))); A(ball((.62, -.45, 2.09), .035, mat("#fff0cf", 1, 14)))
    return a
def oven():
    a = []; A = a.append; x0, x1 = -.13, .445; y = -.47; z0, z1 = .93, 1.225; cx = (x0+x1)/2
    A(box((cx, -.28, (z0+z1)/2), (x1-x0, .36, z1-z0), mat("#e9e3d6", .35), .014)); A(box((cx, y+.002, (z0+z1)/2), (x1-x0-.01, .024, z1-z0-.01), mat("#1b1f27", .2), .006))
    A(box(((x0+.26)/2+.005, y-.012, 1.077), (.345, .01, .235), mat("#11141a", .12), .01)); A(box((.055, y-.0165, 1.08), (.285, .004, .165), mat("#f29a45", .3, .8), .012))
    A(box((.055, y-.0195, 1.022), (.265, .002, .006), mat("#7a3d1c"), 0)); bowl = [(-.062, .05), (.062, .05), (.05, .02), (.03, .004), (-.03, .004), (-.05, .02)]; me = bpy.data.meshes.new("bowl"); me.from_pydata([(.055+p, y-.0205, 1.026+q) for p, q in bowl], [], [list(range(5, -1, -1))]); o = bpy.data.objects.new("bowl", me); bpy.context.collection.objects.link(o); A(done(o, mat("#fff3dc", .4))); A(ball((.055, y-.0205, 1.076), (.061, .0012, .009), mat("#d9563d", .4)))
    A(box((.241, y-.032, 1.077), (.014, .022, .21), mat(STEEL, .25), .006))
    A(box(((.352), y-.008, 1.0755), (.166, .012, .252), mat("#0b0d11", .15), .008))
    for x in (x0+.05, x1-.05): A(cyl((x, -.4, .924), .014, .014, mat("#222222")))
    return a
SKIN, HAIR, KNIT = "#a9694a", "#2a1a17", "#ee6a50"
HEAD = Vector((.05, -1.13, 1.475)); SHOULDER = Vector((.2, -1.16, 1.235))
def nora():
    """Seen from behind and to the side. The right arm is added live, so the hand can go where the voice sends it."""
    a = []; A = a.append; import mathutils; H = HEAD; look = mathutils.Matrix.Rotation(math.radians(-14), 4, "Z") @ mathutils.Matrix.Rotation(math.radians(-24), 4, "X")   # head turned to the panel and down
    P = lambda x, y, z: tuple(H+look @ Vector((x, y, z))); R = look.to_euler(); sk, ha, kn = mat(SKIN, .55), mat(HAIR, .5), mat(KNIT, .95)
    A(ball(P(0, 0, 0), (.078, .094, .108), sk, R)); A(ball(P(0, .03, -.05), (.062, .066, .06), sk, R)); A(ball(P(0, .1, -.012), (.013, .02, .018), sk, R)); A(cyl((H.x-.004, H.y-.035, H.z-.13), .045, .13, sk, .042, (.25, 0, 0)))
    for s in (-1, 1): A(ball(P(s*.08, -.006, -.012), (.011, .02, .03), sk, R)); A(ball(P(s*.086, -.004, -.04), .007, mat("#f0b429", .25), seg=14))
    A(ball(P(0, -.022, .03), (.088, .09, .096), ha, R)); A(ball(P(0, .03, .072), (.074, .062, .046), ha, R)); A(ball(P(0, -.1, .085), (.05, .05, .048), ha, R)); A(tube([P(.05*math.cos(t), -.074-.012*math.sin(t), .07+.045*math.sin(t)) for t in [i*.785 for i in range(8)]], .008, mat("#7fc4b8", .7), closed=True))
    for i in range(5): t = i*1.256; A(ball(P(.022*math.cos(t), -.106+.012*math.sin(t*2), .09+.022*math.sin(t)), (.032, .032, .03), ha, seg=18))
    # the glasses: rims, bridge, temples, the camera in the corner and the speaker by the ear
    f = mat("#0e1116", .18); y = .104
    for s in (-1, 1):
        A(tube([P(s*(.037+dx), y-abs(dx+.0)*.18, .012+dz) for dx, dz in ((-.026, .012), (0, .021), (.026, .017), (.031, -.004), (.018, -.023), (-.008, -.024), (-.026, -.01))], .0042, f, closed=True)); A(tube([P(s*.066, y-.012, .021), P(s*.083, y-.045, .021), P(s*.088, .0, .018), P(s*.086, -.05, .004), P(s*.081, -.07, -.016)], .0052, f)); A(box(P(s*.0865, -.004, .012), (.006, .05, .014), f, .003, R))
    A(tube([P(-.011, y, .02), P(0, y+.003, .024), P(.011, y, .02)], .0038, f)); A(cyl(P(.062, y-.004, .027), .0065, .006, mat("#3f6f8a", .1), rot=(R.x+math.pi/2, 0, R.z), b=.001, name="lens"))
    # sweater
    L = Vector((-.145, -1.17, 1.22)); body = [ball((.03, -1.2, 1.05), (.165, .112, .25), kn), ball((.03, -1.19, 1.2), (.17, .095, .09), kn), ball(SHOULDER, (.06, .06, .062), kn), ball(L, (.06, .06, .062), kn), cyl((.035, -1.185, 1.245), .13, .07, kn, .06, b=0), tube([L, (-.212, -1.13, 1.08), (-.195, -.87, .985), (-.172, -.70, .966)], .045, kn), cyl((.03, -1.2, .86), .158, .09, kn, .165, b=0)]
    o = join(body, "body"); m_ = o.modifiers.new("r", "REMESH"); m_.mode = "VOXEL"; m_.voxel_size = .0095; k = o.modifiers.new("s", "SMOOTH"); k.factor = .6; k.iterations = 14; bevel(o, 0); done(o, kn, True); A(o)
    A(lathe([(.058, 0), (.066, .012), (.064, .042), (.052, .05)], (.045, -1.165, 1.27), kn)); A(cyl((.03, -1.2, .86), .155, .3, mat("#22405e", .9), .165)); A(cyl((-.05, -1.2, .42), .075, .84, mat("#22405e", .9), .09)); A(cyl((.11, -1.2, .42), .075, .84, mat("#22405e", .9), .09))
    A(ball((-.165, -.645, .957), (.032, .05, .018), sk, (0, 0, .1)))
    for i in range(4): A(tube([(-.185+i*.014, -.62, .957), (-.186+i*.015, -.575, .95), (-.186+i*.015, -.55, .942)], .0085, sk))
    return a
def lights():
    light((.62, -.45, 2.02), (.35, -.5, .9), 13, .16, "#ffce8a", "POINT"); light((-1.4, -2.0, 2.4), (0, -.5, 1.1), 34, 1.2, "#ffb98a"); light((1.9, -1.5, 2.3), (.2, -.9, 1.2), 26, .9, "#7fb4ff"); light((1.12, -.12, 1.9), (.6, -1.1, 1.0), 6, .6, "#9cc4ff"); light((.055, -.62, 1.08), (.06, -1.2, 1.2), 1.6, .2, "#ffb765")
