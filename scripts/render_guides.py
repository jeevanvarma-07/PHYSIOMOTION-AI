"""Render silent, original movement studies with Pillow and imageio-ffmpeg 0.6."""
from pathlib import Path
from math import radians, sin, cos, pi
import subprocess
from PIL import Image, ImageDraw
from imageio_ffmpeg import get_ffmpeg_exe

OUT = Path(__file__).resolve().parents[1] / "frontend/public/movements"
OUT.mkdir(exist_ok=True)
S = 2
skin, dark, teal, ink, mint = "#E7A27D", "#507682", "#008F80", "#102D37", "#8EF4CE"

def move(p, angle, length):
    return p[0]+length*sin(radians(angle)), p[1]+length*cos(radians(angle))

def frame(key, u):
    im = Image.new("RGB", (640*S,480*S),ink)
    d = ImageDraw.Draw(im)
    def dot(p, r, color):
        x,y = p
        d.ellipse(tuple(round(v*S) for v in (x-r,y-r,x+r,y+r)),color)
    def line(a,b,w,c):
        d.line([tuple(round(v*S) for v in p) for p in (a,b)],c,w*S)
        for p in (a,b): dot(p,w/2,c)
    def limb(a,b,c,w,col):
        line(a,b,w,col)
        line(b,c,w-4,col)
    for x in range(20,640,24):
        for y in range(20,439,24): dot((x,y),1,"#254650")
    line((58,440),(582,440),2,dark)
    seated = key in ("knee","elbow","elbowExtension")
    front = key in ("shoulder","hipSide")
    squat = key == "squat"
    ankle = (332,416)
    knee = move(ankle,180-16*u if squat else 180,96)
    hip = move(knee,180+41*u if squat else 180,103)
    if seated:
        hip,knee = (254,316),(357,316)
        ankle = move(knee,74*u if key=="knee" else 0,100)
        line((196,337),(336,337),13,dark)
        for x in (200,324): line((x,338),(x,435),9,dark)
        line((196,337),(185,201),13,dark)
    elif key == "kneeCurl": ankle = move(knee,-62*u,96)
    elif key == "hipLift":
        knee = move(hip,53*u,103)
        ankle = move(knee,0,96)
    elif front:
        hip=(348,217)
        knee=move(hip,4+(28*u if key=="hipSide" else 0),103)
        ankle=move(knee,4+(28*u if key=="hipSide" else 0),96)
    shoulder = move(hip,180-(19*u if squat else 0),122)
    if front: shoulder=(363,96)
    head=(319 if front else shoulder[0]+5,shoulder[1]-56)
    def shoe(p,c):
        line((p[0]-5,p[1]+9),(p[0]+(10 if front else 29),p[1]+13),19,c)
    if front:
        limb((290,217),(285,320),(279,416),34,dark)
        shoe((279,416),dark)
    elif seated:
        limb((246,316),(326,316),(307,416),33,dark)
        shoe((307,416),dark)
    elif not squat:
        limb((308,217),(301,320),(295,416),34,dark)
        shoe((295,416),dark)
    supported=key in ("hipSide","hipLift","kneeCurl","squat")
    if supported:
        x=183 if front else 467
        line((x,196),(x,435),10,dark)
        line((x-38,196),(x+38,196),12,"#75969E")
        limb((275,96) if front else shoulder,(229,172) if front else (396,164),(x,187),20,"#BB8068")
    elif front: limb((275,96),(263,164),(261,228),21,"#BB8068")
    line((head[0],head[1]+15),(head[0],shoulder[1]+5),27,skin)
    if front:
        for x in range(279,362,10): line((x,99),(320+(x-320)*.75,210),33,teal)
    else: line(shoulder,hip,61,teal)
    dot(head,27,skin)
    hx,hy=head
    dot((hx-4,hy-10),24,"#466774")
    dot((hx+6,hy-13),20,"#466774")
    if not front:
        dot((hx+25,hy+4),5,skin)
        dot((hx-6,hy+4),6,skin)
    limb(hip,knee,ankle,36,"#31647A")
    line(knee,ankle,29,"#447C8F")
    shoe(ankle,"#EBFAF8")
    angle=(9+71*u if key=="shoulder" else 76*u if key=="armLift" else 6)
    elbow=move(shoulder,angle,66)
    bend=112*u if key=="elbow" else 112*(1-u) if key=="elbowExtension" else 0
    wrist=move(elbow,angle+bend,63)
    if supported and not front:
        elbow,wrist=(389,165),(454,187)
    limb(shoulder,elbow,wrist,23,skin)
    line(shoulder,move(shoulder,angle if not supported or front else 39,30),31,"#12AD96")
    joints=(hip,knee,ankle)
    if key in ("elbow","elbowExtension"): joints=shoulder,elbow,wrist
    if key in ("shoulder","armLift"): joints=hip,shoulder,elbow
    if key in ("hipSide","hipLift"): joints=shoulder,hip,knee
    for a,b in zip(joints,joints[1:]): line(a,b,3,mint)
    for p in joints:
        dot(p,7,ink)
        dot(p,4,mint)
    return im.resize((640,480),Image.Resampling.LANCZOS)

for key in ("knee","elbow","shoulder","elbowExtension","kneeCurl","armLift","hipLift","hipSide","squat"):
    frame(key,.75).save(OUT/(key+".webp"),quality=92)
    cmd=[get_ffmpeg_exe(),"-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","640x480","-r","24","-i","-","-an","-c:v","libx264","-threads","2","-pix_fmt","yuv420p","-crf","19","-movflags","+faststart",str(OUT/(key+".mp4"))]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for i in range(120):
            proc.stdin.write(frame(key,(1-cos(2*pi*i/120))/2).tobytes())
        proc.stdin.close()
        if proc.wait(): raise RuntimeError(key)
    print(key,flush=True)
