"""Known image-plane angles at the highlighted joints of the original illustrations."""
import json
import math
import sys
from render_guides import frame

def reference(key, index):
    a, b, c = frame(key, (1 - math.cos(2*math.pi*index/120))/2, reference=True)
    ab, bc, ac = math.dist(a,b), math.dist(b,c), math.dist(a,c)
    return math.degrees(math.acos(max(-1, min(1, (ab**2 + bc**2 - ac**2)/(2*ab*bc)))))

print(json.dumps({key: [reference(key,i) for i in range(0,120,5)] for key in sys.argv[1:]}))
