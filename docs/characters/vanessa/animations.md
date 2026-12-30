# Vanessa · Producción de los 64 dibujos

El diseño 2 aprobado es la única referencia para cada hoja de ImageGen. Las fotos permanecen fuera del proyecto. Las cuatro guardias provienen de [guard-v2.png](guard-v2.png), una hoja de dos columnas por dos filas. [frames.json](frames.json) especifica la fuente, el recorte, el pivote y la altura de referencia de cada dibujo. Las demás hojas tienen cuatro columnas y dos filas en orden de lectura.

## Registro de producción

Se revisaron la guardia, el paso y la extensión de patada de la hoja 1 a escala antes del resto. Se usaron las hojas 1–3 para movimiento y golpes de pie. La hoja 4 se descartó por fondo residual. La 9 la reemplaza, omitiendo su segunda pose para llegar a siete dibujos. Las hojas 5–8 cubren ataques bajos, aéreos, defensa, reacción, caída y agarre. La hoja 10 corrige el lado de la mariposa en el barrido y el especial bajo y evita un tatuaje duplicado en el agarre. Las alternativas sin asignación en el mapa quedan fuera del atlas.

Los apoyos en suelo usan el borde inferior visible. En salto se conserva la referencia virtual de pie y se deja la trayectoria a Combat. Se revisaron las 64 poses en ambas orientaciones con el visor motion.html. El juego refleja la figura completa al cambiar de lado. Algunos detalles pequeños del tatuaje se simplifican u ocultan con el escorzo.

## Pata de carbón

Controles por defecto del especial en teclado, H para J1 y L para J2. En el mando Switch Pro se usa ZL. Mantener abajo al pulsar para el barrido o activar durante el salto para el talonazo. Si el salto termina antes del contacto, Vanessa aterriza sin golpear.

| Contexto | Alcance entre centros | Altura local | Preparación / contacto / recuperación | Bloqueo |
| --- | ---: | ---: | --- | --- |
| De pie | 170 | 135 | 18 / 5 / 33 | Alto o bajo |
| Agachada | 150 | 90 | 17 / 7 / 30 | Bajo |
| Aérea | 144 | 85 | 12 / 5 / 30 | Alto |

Un solo contacto de 18 puntos, 2 al bloquear sin KO y 180 cuadros de recarga. La lateral tiene tres dibujos de carga, el cuarto de contacto y tres de recuperación. Las variantes baja y aérea usan el tercero de cinco al golpear. Aterrizar impide más contactos aéreos. La CPU favorece la lateral a media distancia, el barrido ante bloqueo alto y la caída de talón al descender contra guardia baja. Estima la altura al primer cuadro activo con la gravedad de combate.

La suela se dibuja sobre posiciones locales calibradas por pose en src/effects/techniques.ts. El carbón, las brasas y el humo siguen el reloj del ataque y no afectan la colisión. El bloqueo reduce las brasas. La pausa conserva el cuadro y cada Vanessa usa su propia dirección y reloj.

## Comprobación de equilibrio

Se jugaron 200 primeras rondas de CPU por rival con el tiempo por defecto, 100 por esquina. Cada controlador comenzó con una semilla propia (i para J1, i + 3456 para J2, i de 1 a 100) y produjo cada valor con `n = (Math.imul(n, 1664525) + 1013904223) >>> 0` dividido entre 2³². Se detuvo cada simulación al salir de la fase fight.

| Rival | Victorias de Vanessa | Empates |
| --- | ---: | ---: |
| Sebastián | 93 | 1 |
| Rata | 100 | 0 |
| Mariana | 84 | 3 |
| Melody | 92 | 2 |

La CPU recurrió sobre todo al talonazo de pie. Las pruebas de tests/vanessa.test.ts fuerzan las situaciones menos frecuentes de bloqueo alto y descenso sobre guardia baja. La muestra mide el comportamiento de los controladores y queda pendiente valorar la dificultad con jugadores humanos.

## Reconstrucción

Desde la raíz con Node 22 ejecutar `npm run character -- status vanessa`, `npm run character -- check vanessa` y `npm run character -- build vanessa`. SHA-256 publicado del atlas: `b8a764885470dfc4690613fd4fa8e1f7ad2fdec2d11224047474c4d8b33377eb`. El retrato proviene de la revisión del diseño 2. Solo el atlas y el retrato pasan a public/art/characters/vanessa/.

## Prompts exactos

Para cada hoja concatenar el texto común, un salto de línea y el bloque numerado correspondiente. Parámetro transparent_background=true y una sola imagen de entrada, design-v2.png.

### Texto común

```text
Use the approved Vanessa PNG as exact character model. Draw a transparent landscape 2:1 sprite sheet for our arcade fighting game. EXACTLY 8 separate full body drawings in 4 columns x 2 rows. Center one figure in each equal square cell, broad transparent gutters, never touching, no clipping, align supporting feet on shared row baseline. Same head size and anatomy throughout even for folded poses. All face screen RIGHT. Match reference bold dark ink, flat cel shading, warm light brown caramel skin, thick brows, long straight black hair with interior blonde streaks swept back, gold chain, short sleeve white crop tee with slit near hem, sage camouflage cargo skort over fitted shorts, black chunky ankle boots. One black butterfly on lead left forearm (arm to screen right), three short lines of lettering tattoo above lead left knee. Bare hands. Maintain outfit, details, proportions, skin and face. Distinct keyframes with convincing weight transfer. Fully transparent alpha, no floor, shadows, text, guides, effects, props or opponents. Read each row left to right.
```

### sheet-1.png

```text
TOP: 1. Breathing guard like model with chin raised slightly, hand higher. 2. Guard inhaling, both hands closer to face and knees slightly straightening. 3. Exhale in guard bending knees a little more and extending open hand. 4. Forward step reaching with raised front boot and bent knee, pushing off rear foot.
BOTTOM: 1. Guarded walking step with feet passing close under hips, rear heel high. 2. Standing kick preparation pivot on back foot, twist shoulders, hands guarding. 3. Chamber for roundhouse, thigh horizontal, knee high, shin folded back tight. 4. Full roundhouse kick contact to right, leg fully extended horizontally to chest height, toe pointed right, leaning left, other foot planted. Entire boot must fit.
```

### sheet-2.png

```text
TOP: four progressive walking steps: 1. long stride front heel landing, back heel raised. 2. Shift weight onto front knee, back leg trailing. 3. Rear knee passes under hips, feet close, hands raised. 4. Feet sliding apart into low ready stance, arms relaxed in guard.
BOTTOM: four jump stages: 1. takeoff toes down, legs long, hands lifting. 2. airborne one knee high, trailing shin folded back. 3. Apex, knees both tucked close, hair weightless, hands guarding. 4. Descending legs reaching down to land with knees bent and hair lifting.
```

### sheet-3.png

```text
TOP standing punches: 1. tighten guard both fists in front. 2. Twist torso back, load fist at hip. 3. Straight punch fully extended horizontally to right at chin height, weight forward on bent front leg. 4. Pull fist halfway back with elbow bent, still leaning forward.
BOTTOM: 1. Finish retracting punching fist to cheek with shoulder still lifted. 2. Standing high kick at full extension to right at head level, lean left. 3. Recoil from kick, raised knee, shin folded under. 4. Lower leg with toe barely above ground, hands resetting.
```

### sheet-4.png

```text
A SINGLE SEQUENCE of a powerful standing SIDE THRUST KICK with heel, strong horizontal line, black boot sole vertical facing right. Grounded support leg at all times.
TOP 1. Compress stance dip shoulders coiling. 2. Pivot on right support leg, lift left knee across body. 3. Raise folded knee tight to chest, torso leaning left. 4. Drive heel out halfway toward right at stomach height, bent knee.
BOTTOM 1. Full impact, ONE leg ramrod straight horizontally to right at torso height, toes pointing UP heel leading, torso leaning left, planted supporting leg, fists guarding. 2. Start retracting leg knee slightly bent with boot still high. 3. Knee folded back into chamber as torso returns upright. 4. Release, lower bent knee toward ground returning to stance.
```

### sheet-5.png

```text
TOP four low poses. 1. Crouch guard, deep squat, fists in front. 2. Low crouching punch windup draw fist to hip. 3. Crouched straight punch fully extended to right at waist level. 4. Retract punch to chin remaining crouched.
BOTTOM 1. Load low sweep leaning back on bent rear knee. 2. Low sweep contact extend one leg along floor toward right, one palm braced on floor behind. 3. Withdraw foot still low, hand lifting. 4. Standing defensive block arms crossed tightly in front of face, knees slightly bent.
```

### sheet-6.png

```text
TOP low heel special. 1. crouch into deep lunge. 2. Drop weight over folded rear leg, pivot, front knee drawn in, hand balancing behind. 3. Low straight heel kick fully extended to screen right at shin height with torso leaning back and hand braced on ground. 4. Follow through with extended boot skimming floor, lean back further.
BOTTOM 1. Pull leg in recovering from sweep with knee bent. 2. Airborne punch windup one knee tucked fist pulled back. 3. Jumping punch fully extended diagonally down toward right, legs bent behind. 4. Retract airborne punch arms guarding, knees preparing to land.
```

### sheet-7.png

```text
EVERY POSE AIRBORNE. TOP 1. Jump kick windup, knee up. 2. Flying horizontal kick fully straightened right at waist height, other leg tucked back. 3. Retracting the kick, both knees bent and fists high. 4. Wind up for a new aerial downward heel strike, both knees tucked toward chest, hair rising.
BOTTOM four stages of diving heel kick: 1. Lift leading knee high and lean torso back, rear shin folded under. 2. EXTEND one leg straight diagonally down-right at 40 degrees, heel first, toes up, rear leg folded in air, hair lifted. 3. Follow through, one boot thrust steeper down-right, arms out. 4. Preparing to land, both knees bent, boots down, hair flying upward.
```

### sheet-8.png

```text
TOP hit reactions. 1. Staggered backwards by a blow, chin up torso arched arms thrown apart. 2. Doubled over in pain holding stomach, knees bent. 3. Falling backwards near ground onto buttocks, one hand catching behind, feet lifting. 4. Knocked down lying flat on back horizontally head to left boots to right.
BOTTOM four consecutive grappling poses, NO opponent. 1. step forward reaching both hands open toward right at chest height. 2. Seize imaginary collar with both fists in front, pulling close. 3. Bend low and pivot hip, twisting shoulders hauling invisible weight overhead. 4. Finish throw with both hands sweeping down forward toward screen right, torso bent over front knee.
```

### sheet-9.png

```text
A SINGLE SEQUENCE of a powerful standing SIDE THRUST KICK with heel, strong horizontal line, black boot sole vertical facing right. Grounded support leg at all times.
TOP 1. Compress stance dip shoulders coiling. 2. Pivot on right support leg, lift left knee across body. 3. Raise folded knee tight to chest, torso leaning left. 4. Drive heel out halfway toward right at stomach height, bent knee.
BOTTOM 1. Full impact, ONE leg ramrod straight horizontally to right at torso height, toes pointing UP heel leading, torso leaning left, planted supporting leg, fists guarding. 2. Start retracting leg knee slightly bent with boot still high. 3. Knee folded back into chamber as torso returns upright. 4. Release, lower bent knee toward ground returning to stance. IMPORTANT perfectly clear transparent empty background alpha zero. No haze. Keep one single butterfly only on the arm on the right side of image.
```

### sheet-10.png

```text
Each figure must fit within 85% of its cell. EMPTY SPACE between figures and between edge of image and every figure. One black butterfly ONLY on left arm on screen RIGHT. Bare untattooed right arm on screen LEFT. Both forearms never touch the ground. 
TOP 1. Low sweep boot stretched out along floor to right, torso leaning back, fists guarding. 2. Low heel special windup on folded rear leg with forward knee raised, fists tucked. 3. Low heel kick fully extended horizontally right at shin level, supporting knee on ground, lean back, arms guarding. 4. Follow-through heel kick nearly touching ground to right with body leaning back and arms raised. 
BOTTOM: 1. Throw windup leaning back with fists raised overhead as if pulling invisible opponent upwards. 2. Pivot hips to throw, both fists high in front of face, leaning back. 3. Deep crouch, load low kick, fists guarding. 4. Crouch after kick pulling extended leg back with knee folding, guard up.
```

## Corrección de la guardia en reposo

Se sustituyeron las cuatro poses que antes combinaban el diseño 2 y las tres primeras celdas de sheet-1.png. La nueva hoja mantiene las manos en guardia y las botas sobre una misma línea. Se conserva la cadencia de 12 ticks por dibujo y se comprueba el paso de la cuarta pose a la primera. La diferencia máxima de silueta entre dibujos consecutivos bajó del 35 % al 6,2 % de la unión de sus máscaras alfa. Los otros 60 dibujos permanecen idénticos.

Prompt completo independiente para guard-v2.png con design-v2.png como única referencia y fondo transparente.

```text
Create a clean transparent sprite sheet of the EXACT supplied original Vanessa artwork. 2 by 2 square grid with FOUR full body frames, two per row. This is an extremely subtle idle breathing cycle. Trace the model as closely as possible for each. Keep her two black boots planted EXACTLY the same distance apart with same sole height, legs, head size, shape, anatomy, warm light brown skin, hair, two blonde streaks, expression, gold chain, butterfly tattoo on screen-right forearm and lettering tattoo above screen-right knee, white cropped tee with slit, camouflage skort. Facing screen right in guard. Absolutely preserve the silhouette of the supplied pose. No walking. Near fist by chin, forward hand remains reaching forward with fingers half-open and softly curled like reference IN ALL FOUR FRAMES. No change of hand shape, no punches. Only tiny natural changes, one to two percent of total height. Top left matches reference, top right gently inhaling with shoulders slightly lifting. Bottom left inhalation peak with chest slightly lifted and forward wrist very slightly higher. Bottom right relaxed exhale with shoulders lowering and knees slightly softened. Same height and scale and identity in every cell. Align both feet on the same row baseline. Leave transparent margin around each entire body with space separating the rows and columns. Exactly four sprites. True alpha background, no floor, shadows, labels, lines, props or effects.
```
