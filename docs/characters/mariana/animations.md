# Animaciones de Mariana

La referencia común de ImageGen es [el diseño 2 aprobado](design-v2.png). La primera guardia procede de ese PNG. Las demás poses se eligieron por su silueta, el contacto de los pies y la fase del golpe. [El mapa](frames.json) define la selección exacta de cada hoja, sus coordenadas, pivotes y escala.

## Decisiones

- El usuario indicó que a Mariana le gusta correr. Ciclón rosa comienza en posición de salida de atletismo, pasa a la zancada y termina con una patada circular. Las trazas junto a la zapatilla y el arco rosa siguen el paso de simulación y se congelan en pausa. El impulso es visual. El especial de pie mantiene 11 pasos de preparación, 13 activos, 27 de recuperación, alcance 132 y empuje 42.
- La tercera pose de la primera hoja baja demasiado para respirar en guardia. Se usa como preparación de puño y la guardia se cierra con la primera figura de la hoja 9. El pivote horizontal del primer dibujo se centró en 600 entre los pies para dejar margen en ambas esquinas. El valor 534 de la ficha corresponde al encuadre original de la vista aprobada.
- La hoja 5 necesitó límites de columna propios para separar las patadas. La 6 tenía fondo residual y la 10 cambió las poses. Se descartaron ambas del atlas. La 11 se obtuvo corrigiendo la transparencia de la 6. Las hojas 4 y 9 aportan partes del especial, con una salida individual en `sprint.png`.
- El ciclo de marcha compartido usa 4, 5, 3 hacia delante y 4, 3, 5 hacia atrás. Como en Melody, las otras tres poses de marcha están disponibles en el visor. Las variantes bajas y aéreas respetan sus propias ventanas de contacto.

## Prompts de las hojas

Cada petición utilizó el texto común seguido de las indicaciones de su hoja, con transparencia activada.

### Texto común

Draw a transparent sprite sheet for a 2D arcade fighting game using this approved original character Mariana. STRICT wide landscape 2:1 canvas, EXACTLY EIGHT complete full body figures arranged in 4 equal columns and 2 rows. One isolated pose centered in each square, generous transparent gutters and outer margins. Same head size, scale and anatomy throughout. Keep hair, hands, both shoes fully inside each cell. Side view facing RIGHT, common baseline in each row. No floor, shadows, effects, captions, grid, text, other figures or props. Match the reference exactly: compact athletic adult proportions, bold black ink, crisp cel shading, warm tan skin, same face, gold nose ring, straight blunt dark bob with blonde ends above shoulders, black sports top, pink shorts with white trim and white drawstring, black fingerless gloves, white and pink sneakers, floral and butterfly tattoos on near right arm and right outer thigh. Eight distinct hand drawn poses in reading order.

### Hoja 1

Top row: first THREE are subtle breathing guard variations matching reference closely. Keep feet planted wide exactly as reference and fists closed. 1 slight inhale with fists raised a little, 2 dip knees and tuck elbows, 3 rise back with lead fist slightly further forward. 4 begins walking right from guard, lead foot lifting. Bottom row: 5 rear foot catches up in close step, 6 medium stride front heel low, 7 wide stride with front foot reaching forward, 8 rear heel lifts bringing feet closer. Walking poses keep hands up and gaze forward.

### Hoja 2

Top row: 1 walking last step back to open stance fists raised, 2 jump launch bent knees pushing off toes, 3 airborne rising one knee high, 4 airborne apex both knees tucked fists up. Bottom row: 5 descending legs extending for landing, 6 standing punch windup shoulder drawn back, 7 starting to jab to right elbow bent, 8 fully extended horizontal straight punch right, weight forward.

### Hoja 3

Top row: 1 standing punch retracting halfway, 2 return to upright fist guard after punching, 3 standing kick preparation shift weight to rear leg, 4 raise front knee high chamber for kick. Bottom row: 5 snap leg forward halfway, 6 fully extended high straight kick to right at head height with planted pivot foot, 7 retract lower leg to high bent knee, 8 leg returning down toes almost planted. Make every pose visibly distinct.

### Hoja 4

Standing signature spinning roundhouse kick Ciclón rosa. Top row: 1 twist shoulders to wind up low guard, 2 pivot foot and chamber high knee across body, 3 leg swings out diagonally right, 4 full horizontal powerful roundhouse kick straight to right at chest height, torso leaning back. Bottom: 5 follow through long kick angled down toward right arm counterbalances, 6 leg folding under as torso untwists, 7 foot almost back down arms returning to guard, 8 deep crouch winding up a low punch. No energy trails.

### Hoja 5

All eight are deep CROUCHING moves, hips very low, one knee bent close to floor, head at 60 percent of normal height, equal anatomy and size. Top row: 1 crouching punch fully extended horizontally to right, 2 retract low fist, 3 lean back onto supporting hand to prepare low kick, 4 long sweeping straight leg kick to right along floor. Bottom row: 5 recover from sweep leg bent, 6 low cyclone kick windup twist shoulders, 7 planted hand on ground leg halfway out, 8 fully extended long spinning sweep kick to right ankle level other leg tucked. No effects.

### Hoja 6

Top row: 1 recover from crouching sweep kick knee bent supporting hand on floor, 2 push up into low crouched guard, 3 airborne punch windup knees tucked, 4 airborne punch fully extended fist diagonal down right with bent legs. Bottom row all airborne knees pulled up: 5 retract fist into flying guard, 6 prepare flying kick knee raised, 7 flying kick with one straight leg extended diagonally down right and other bent, 8 pull kicking leg back while descending.

### Hoja 7

Top row all airborne flying cyclone kick: 1 windup twisting body knees tucked, 2 chamber high knee arms out, 3 dynamic long flying side kick extended to right horizontal, 4 spin through kick diagonal down right. Bottom row: 5 airborne twist recovery pulling both knees in, 6 grounded deep crouching defensive guard both fists up knees fully bent hips low, 7 standing block feet planted wide BOTH FOREARMS raised vertically shielding face, 8 standing hurt hit reaction head recoils back eyes shut grimace arms thrown apart.

### Hoja 8

Top row: 1 hurt folding forward clutching abdomen with pained expression, 2 knocked backward falling in midair reclining with head left feet right, 3 knocked out completely horizontal lying on back on floor head left feet right eyes closed, 4 standing reach both hands open to grab imaginary opponent to right. Bottom row: 5 lunge forward both arms extended gripping invisible opponent in front, 6 heave both hands up together turning shoulders in throwing motion, 7 release throw both arms swung forward down toward right, 8 neutral standing boxing guard EXACT reference stance with slightly lifted gloves, both feet planted wide like reference. No opponent.

### Hoja 9

Top row: 1 recover from crouching sweep kick knee bent supporting hand on floor, 2 push up into low crouched guard, 3 airborne punch windup knees tucked, 4 airborne punch fully extended fist diagonal down right with bent legs. Bottom row all airborne knees pulled up: 5 retract fist into flying guard, 6 prepare flying kick knee raised, 7 flying kick with one straight leg extended diagonally down right and other bent, 8 pull kicking leg back while descending. Absolutely clean zero-alpha transparent background as in reference. No shading outside figures. Keep all eight poses smaller than their cells, wide gutters.

### Hoja 11

Edición de la hoja 6 generada.

Remove the entire gray and white background, haze and shadows from this sprite sheet leaving only the eight isolated women poses on clean transparent alpha. Preserve each of the eight drawings and the exact layout, no new poses. Transparent PNG.

### Salida individual

Draw ONE single isolated full body illustration of the exact same original adult athlete Mariana as the provided image, in a radically different pose: track and field sprinter at the starting line, in the set position about to explode into a sprint towards screen RIGHT. True side view. Low crouch torso bent FORWARD nearly horizontal, one hand fingertips touching ground, other arm pulled up behind, front knee bent under chest, rear leg stretched far back to left pushing off toes. Eyes looking right. Precisely preserve same blunt dark bob with blonde ends, face, tattooed arm and thigh, black gloves, bare muscular legs, pink shorts, black sports bra and white pink sneakers, same compact adult proportions, bold near-black ink and cel shading. Landscape framing centered full body including feet and hands, generous transparent margins on all sides. Transparent background. No ground shadow, no starting blocks, no lines, no equipment, no text, no other poses.
