from sound import *

# ---- effects, each on the word it belongs to ----
at = lambda line: W["lines"][line][0]
boing(F(fr("coffee")), .22)
for i in range(6): wood(at("walk") + .2 + i * .36, .22, 700 + 90 * (i % 2), -.5 + i * .12)
sweep(F(fr("empty")), .5, 420, 170, .2, vib=.03)
whoosh(at("cam") - .15, .2, .2)
ding(F(fr("camera")), .22)
pop(F(fr("internet")), .4)
for i in range(9): pop(at("crowd") - .1 + i * .133, .25, 320 + 45 * i)
claps(F(fr("famous")), F(fr("famous")) + 1.1, .3)
thud(F(fr("pounds")), .6); wood(F(fr("pounds")), .5, 520)
claps(F(fr("pounds")) + .1, F(fr("pounds")) + .8, .3)
squeak(F(fr("empty", 1)) + .45, .16, 620, 420, .22)

# ---- a small walking band: whole beats, so it ends where it should ----
beats = round(T / .5); B = T / beats
BASS, TUNE = (45, 52, 50, 52), (69, None, 72, 74, None, 72, 69, 67)
for b in range(beats - 3):
    bass(b * B, BASS[b % 4], .42); brush(b * B + B / 2, .12)
    if TUNE[b % 8]: pluck(b * B + B / 2, TUNE[b % 8], .17, .2)
    if b % 4 == 3: mar(b * B, TUNE[0] + 12, .07)
bass((beats - 3) * B, 45, .5, .9); pluck((beats - 3) * B, 69, .25)   # the last note lands under the held ending
finish()
