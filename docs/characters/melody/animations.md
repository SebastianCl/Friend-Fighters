# Animaciones de Melody

Se usó ImageGen integrado con transparencia y el diseño aprobado [design-v1.png](design-v1.png) como referencia. Cada solicitud concatena el texto común y las indicaciones de una hoja. El orden definitivo, los recortes, la escala y el apoyo de los 64 dibujos están en [frames.json](frames.json). La primera guardia procede del diseño aprobado. La última variante de bloqueo de la quinta hoja quedó como alternativa fuera del atlas.

## Texto común

```text
Use case: identity-preserve. Draw a transparent animation sprite sheet for our 2D fighting game using ONLY the exact approved original character in the provided PNG as model. Layout is strict: wide horizontal 2:1 landscape canvas, EXACTLY 8 separate FULL-BODY figures, precisely 4 columns by 2 rows, one complete sprite centered in each equal square cell. Equal scale, consistent head size and limb thickness across all 8 poses. Leave a generous gutter of transparent space between all figures, and around outside edges. The longest reach and both shoes and all the hair MUST stay fully inside each cell, no touching, no cropping. Both rows aligned with soles on a shared baseline within that row, perspective-free side view. Transparent alpha background only. No shadows on ground, captions, guides, frames, lines, numbers, letters, text, effects, weapons, props or any other character.
Every sprite is Melody facing screen RIGHT like the reference. Exact same clean arcade cartoon hand ink, dark bold outline, warm peach skin, cel-shaded anatomy, compact athletic adult woman, same individual face and black long wavy hair with center part sweeping behind her to the LEFT, silver hoop earrings, delicate floral tattoo on near right forearm and elbow ONLY, sleeveless plain white athletic crop top, fitted mid-thigh black gym shorts, white crew socks and chunky white trainers, bare hands. Keep her face and costume constant. These are distinct animation drawings with credible body mechanics, flexed joints, weight transfer and follow-through, no identical duplicates. Follow each pose specification carefully, in reading order.
```

## sheet-1.png

```text
ROW ONE, four moments of a subtle breathing guard and beginning of a step, in a wide stance as the model:
1. Same calm guard as reference, chest slightly lifted, open lead hand a little higher, tattooed hand near her chin, weight on the back leg.
2. Guard breathing in, chin tucked, slightly raised hips, both hands slightly closer in, wrist tilted, loose waves of hair lifting.
3. Guard breathing out, knees sink slightly, palm extended farther with fingers pointed up, tattooed hand relaxed near sternum.
4. Advancing step, right-facing lead foot off ground reaching forward, knee bent, pushing off rear foot, open hands in guard.
ROW TWO:
1. Advancing step with feet passing close together, back heel high, body tall and both hands up.
2. Standing roundhouse kick anticipation, low weight, shoulders twist, planting support foot, preparing to lift knee.
3. Chamber for high kick, one thigh horizontal and knee raised up high by chest, lower leg folded tightly in, balancing on one planted foot, arms guard.
4. SIDE KICK CONTACT to screen right. Torso leans left, one single leg fully extended straight horizontally to the right at opponent chest height with white shoe in profile, other leg supporting weight on floor, arms guard. Make sure entire high kick including tip of shoe fits with padding.
```

## sheet-2.png

```text
ROW ONE, four different walking strides in a guarded stance:
1. Front foot extends forward to screen right in a long stride, heel touching down and rear heel lifted, near hand high.
2. Front foot plants on floor, weight shifts onto forward leg, trailing knee bending, tattooed forearm slightly forward.
3. Weight on front foot, trailing knee passes forward in a short near-upright step, heels close to each other and bent at the ankle.
4. Feet spread back into wide, balanced ready stance, both knees bent, hands lifted defensively.
ROW TWO ONLY: four sequential jump poses, all facing right with hair swept behind. Keep her apparent SIZE the SAME in all frames, leave more empty space around folded poses.
1. Liftoff with toes pointed down, legs almost extended down, arms pushing upward, toes leaving floor.
2. In midair, one knee high near chest, other shin tucked back, arms guarding face, hair streams downward.
3. Apex of a compact jump with BOTH knees bent and pulled tight, feet tucked under hips, small curl at waist, hands guarding, hair suspended weightless.
4. Descending, feet extending forward and down, bent knees, hands out for balance, hair flying upward.
```

## sheet-3.png

```text
A short sequence of PUNCHES followed by return from a kick. Every single frame looks to the right.
TOP ROW:
1. Wide stance, tighten both hands into closed fists tight in front of chest, tuck chin, start to pull tattooed fist back.
2. Load a straight punch. Twist upper body back, tattooed right fist drawn far back to hip, left fist guarding chin.
3. Contact of straight punch. Rotate hips and shoulder forward, tattooed right arm and closed fist fully extended HORIZONTALLY to screen right at chin height. Back leg straight, front knee bent, opposite hand high. Entire fist must be in frame.
4. Withdraw the punch slightly, right elbow bent to 120 degrees, fist still forward, shoulder still leaning forward.
BOTTOM ROW:
1. Finish retracting fist to cheek level, knees bent, left hand open returning to guard, torso upright.
2. A high karate side kick at full extension straight to screen RIGHT, leaning left, white shoe hitting at head height, sole of supporting foot planted. Show entire foot.
3. Pulling the kick into chamber, raised knee bent and shin pulling back, foot pointed downward, other foot on ground.
4. Recovery from kick with toes of front foot reaching for ground, lower knee, hands returning to open palm guard and shoulders square.
```

## sheet-4.png

```text
Draw one continuous seven-drawing sequence of her signature RISING PALM strike, plus a block. The tattooed right arm closest to viewer does the strike with fingers upright and grouped. All poses face RIGHT at SAME scale and width stance. Emphasize height differences. Allow room above for hand.
ROW ONE:
1. Knees bend slightly as she rotates her torso backwards, lowering the tattooed arm to waist with fingers pointing up. Left hand in guard.
2. Wind-up. Deep weight shift toward rear leg on the left, tattooed hand beside her hip, palm facing sky, near knee deeply flexed. Left hand extended forward and open.
3. Thrust palm diagonally up and right to opponent chin height with heel of the hand leading, pushing off the ground, torso lunges into the hit, far fist pulled back.
4. Main hit: tattooed right arm FULLY EXTENDED UPWARD at 45 degrees toward upper right with fingers pointing UP reaching above her head. Very clear open palm strike against invisible jumping enemy. Keep feet on floor.
ROW TWO:
1. Finish the strike high with tattooed arm reaching almost vertical over head and forward, wrist bending at top, torso rising high, other fist pulled to her side.
2. Follow-through, tattooed arm bending back at elbow from above eye level, pivoting back, hair swings behind.
3. Return to wide guard, tattooed palm in front of chest and other hand forward, both arms relaxed.
4. BLOCK. Crouch a little, both forearms crossed tight in an X in front of her face, solid braced wide stance. NO visual effects or petals.
```

## sheet-5.png

```text
All eight drawings are LOW, compact CROUCHING stances with flexed hips and bent knees at ground level. Maintain the same body proportions as the standing model. Keep each crouched figure squat, wider than tall. Lots of clear space overhead. Each slot fully isolated; full shoes, no cropping. 
TOP row:
1. Knee-deep defensive squat, elbow rests near front knee, both palms up in guard.
2. Crouched punch preparation with right fist drawn back, opposite fist near chin.
3. Long straight crouching punch contact toward screen right, right arm fully extended horizontally, front knee bent, trailing knee almost touches floor.
4. Crouching punch recovery, fist halfway retracted, turn shoulders back.
BOTTOM row:
1. Low kick preparation, sink onto bent back leg, rear hand reaches ground on left, right-facing knee bent and raised slightly.
2. Low sweeping kick at ankle level, one leg fully extended straight along floor to screen right, other leg bent, body propped up on one hand behind on screen left, other fist guards. 
3. Retracting sweep leg, still on one hand, pull extended leg under body, hips rising.
4. Crouching block, crossed forearms in front of face, both knees fully bent, close to ground.
```

## sheet-6.png

```text
TOP row, crouching palm thrust sequence with wide low squat stances, same proportions across all bodies:
1. Deep crouch, arms crossing at chest in preparation, eyes right.
2. Sink down, load both open palms near back hip and twist, legs bent and weight on rear foot.
3. In a low lunge thrust both palms together at waist height to screen right, arms straight. Trail leg stretched back nearly touching floor, lead knee fully bent.
4. Recoil, both palms half retracted in front, knees still very bent, hair swinging.
BOTTOM row:
1. Return to compact deep squat with hands in open guard, ready.
2. AIR PUNCH preparation: airborne, both legs bent off ground, torso turns, tattooed fist pulled behind at chest.
3. AIR PUNCH impact: Jumping FORWARD in air with one fist fully stretched punching slightly DOWN to the right. Legs flying bent back toward left. 
4. AIR PUNCH return: midair in a tight tuck, bent elbows pulled back, knees forward, hair streaming upward.
```

## sheet-7.png

```text
All eight drawings mid-jump, full body floating in air, NO feet on the ground. Bent knees. Preserve compact jumping proportions. No effects. 
TOP row:
1. Aerial kick wind-up, curl one knee up in front of her chest, other leg hanging bent under her, fists up.
2. Contact airborne flying SIDE KICK with the right-facing leg fully extended diagonally down to the right, other leg folded up underneath, torso leaning left, both arms spread, hair swirling leftward.
3. In air kick recovery, both knees snug toward belly, arms raised for balance, legs bent.
4. Midair open palm attack preparation, leap up with forearms crossed in front of chest, legs trailing behind.
BOTTOM row:
1. Airborne gathering strength, one open tattooed hand pulled to side of head, other points down and forward, one knee up.
2. Flying double open palm strike diagonally downward toward screen right, both arms straight and extended, legs kicked back toward screen left. Ensure clearly seen hands. 
3. In midair, one reaching palm follows through low while other hand starts to retract and body rotates, one leg tucked, other foot points down.
4. Returning to neutral landing with knees raised and feet extending forward, hands back in open guard. Hair flies back and up.
```

## sheet-8.png

```text
Important: all bodies fit FULLY inside separate grid cells, avoid any cropping. No opponent, no props. Same scale across each row. NO weapons or effects.
ROW ONE: reactions to getting hit, then falling down:
1. Hit reaction standing, right-facing, head knocked BACK to left, eyes tightly shut, grimace, hands falling wide, chest thrown back, both feet planted, knees bent.
2. Recoil from body hit, doubled over forward bending at stomach, grimace, knees bent, one arm cradles ribs.
3. Falling backward mid-air, head to left, feet to right, body tilted 40 degrees, hips near ground, arms up, eyes closed, legs off ground.
4. Defeated LYING FLAT horizontal on her back on the floor head at far LEFT, shoes to the RIGHT, side view, arms on ground, eyes closed, both legs extended right close together. Entire body and shoes visible, do not cut off the legs. Leave empty transparent space overhead.
ROW TWO: grappling an INVISIBLE opponent on the right. Four distinct positions. Hands empty.
1. Grab reach, lean forward bending knees reaching with both hands OPEN, fingers apart in front ready to grab the opponent's shoulders to right.
2. Pull, both fists closed gripping imaginary lapels at chest level, elbows bent, shoulder back and her legs planted.
3. Hoist, both clenched fists raised high overhead together, legs straighten with effort, back arched a bit looking up and right.
4. Throw release leaning very far forward, arms sweeping down in front right, hands spread open releasing opponent, legs wide. Draw ONLY her.
```
