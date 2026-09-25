# P10 — Laura Character Spec + Master Character Reference: autoría documental

P10 v1 implementa infraestructura y decisiones documentadas; no genera imágenes,
poses ni una anatomía numérica. El paquete permanece `draft` y nunca obtiene
`productionReady` de esta extensión.

## Autoridades y separación de responsabilidades

`primary photographic evidence → approved character design → Master Character Reference → generated resources`

Legacy es evidencia secundaria de continuidad. La aprobación explícita de una
adaptación no convierte su origen en una observación fotográfica. Una fotografía
no obliga a conservar todos sus elementos circunstanciales.

- P05 `laura/character-spec.json` conserva identidad, revisión 2, fuentes legacy y
  27 recursos pendientes. Permanece byte a byte intacto y válido para P06/P07.
- `laura/character-authoring.json` es la extensión de autoría P10 v1. Referencia
  mediante ruta/hash P05, P03, P08, P09, los manifiestos P06/P07 y engine-map.
  P04 y la semántica P03 siguen siendo autoridades globales, sin copias locales.
- `schemas/character-authoring.schema.json` y `character-authoring-contract.ts`
  controlan forma y coherencia. Se reutilizan los validadores P05/P08/P09.
- `laura/p10-design-approval.json` registra la aprobación humana recibida en esta
  tarea y sus sujetos/selecciones. Su alcance excluye parecido facial, imágenes,
  anatomía numérica, lateralidad, geometría canónica y publicación.
- `schemas/authoring-approval.schema.json` distingue aprobación de diseño,
  revisión visual y revisión de una medición. Las aprobaciones visuales se ligan
  a hashes de artefactos; una aprobación de diseño no las sustituye.

No se añaden campos a P05 ni se declaran las fotos como fuentes P01. No se actualiza
`appearanceNotes` con una segunda copia de las decisiones. Para consumir la autoría,
se carga P10 y se sigue su referencia al Character Spec: la relación es unidireccional.
La revisión/versionado de P10 es independiente de la revisión legacy de P05.

### Protección frente a reimportación

P06 reconstruye `visual` con valores `null`; P07 fija la revisión legacy en 2.
Por eso P10 no guarda decisiones en campos propiedad de esos importadores ni en
`legacy-frames/`. Las reimportaciones conservan los archivos P10. Una prueba ejecuta
ambos importadores, en modo de escritura, dentro de una copia temporal aislada y
compara los hashes de P10, P05 y producción antes/después.

Cambiar en el futuro fuentes, revisión o anatomía P05 exige migración explícita y
actualización deliberada de referencias P10/P08; no sincronización automática ni
modificación silenciosa de los contratos aprobados.

## Evidencia registrada y localización portable

`evidence` conserva ID, clasificación, prioridad de diseño, nombre/ruta relativa,
SHA-256 completo, dimensiones, formato, procedencia, usos y limitaciones.

| ID            | Archivo                                           | Dimensiones | Función                           |
| ------------- | ------------------------------------------------- | ----------- | --------------------------------- |
| F1            | WhatsApp Image 2026-09-22 at 10.57.25 PM (1).jpeg | 854×1280    | Diseño principal                  |
| F2            | WhatsApp Image 2026-09-22 at 10.57.25 PM (2).jpeg | 1280×960    | Identidad complementaria          |
| F3            | WhatsApp Image 2026-09-22 at 10.57.25 PM (3).jpeg | 960×1280    | Identidad/cabello complementarios |
| F4            | WhatsApp Image 2026-09-22 at 10.57.25 PM (4).jpeg | 960×1280    | Consistencia complementaria       |
| F5            | WhatsApp Image 2026-09-22 at 10.57.25 PM.jpeg     | 988×1280    | Diseño principal                  |
| legacy-stripe | stripe_sheet_laura.png                            | 1199×1312   | Legacy externo adicional          |
| legacy-base   | public/art/characters/laura/source-sheet.jpg      | 1169×1280   | Fuente exacta P06                 |
| legacy-grab   | public/art/characters/laura/grab-sheet.png        | 1942×809    | Fuente exacta P07 y runtime       |

Los seis archivos externos pertenecen a la colección lógica
`laura-user-references`. No se copian ni se guardan rutas absolutas de esta máquina.
La carpeta se suministra al CLI. Los archivos son referencias aportadas por el
usuario; `cameraOriginal: unverified` y `captureDate: null`. La fecha del nombre
no prueba fecha de captura. El mirror fotográfico se desconoce. F5 contiene interfaz.

El PNG externo tiene SHA-256
`cdf6fc6eb2345297c7e322b41df566838a83d677935a69172ff7809753c188a8`.
P01 lo citaba como no disponible; P10 registra su disponibilidad actual sin alterar
el inventario histórico. No se ha demostrado la conversión PNG→JPG ni sustituido
la fuente de P06.

## Observación, decisión, adaptación y medición

Son registros con IDs y discriminantes distintos, unidos por referencias:

| Registro               | Contenido y autoridad                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| `observation`          | Inspección visual de fuentes identificadas, incertidumbre y límites; no implica aprobación de diseño      |
| `design-decision`      | Selección de diseño con revisión humana y procedencia; puede permanecer pendiente                         |
| `adaptation`           | Cambio artístico aprobado por continuidad, con fuente legacy; no se presenta como observado en fotos      |
| `observed-measurement` | Puntos visibles en coordenadas de fuente, algoritmo, valor calculable, unidades, incertidumbre y revisión |

Las observaciones actuales son cualitativas. No hay mediciones registradas.
La estructura permite futuras distancias proyectadas entre dos puntos y relaciones
entre dos segmentos (cuatro puntos). Se recalculan con distancia euclídea, sin
convertirlas en longitudes físicas. La comparación numérica usa precisión de coma
flotante; no establece tolerancias anatómicas porcentuales. Incertidumbre no
cuantificada requiere límites nulos; una incertidumbre acotada debe contener el
valor observado y explicar su origen.

Procedimiento: fijar hash/orientación → anotar sólo puntos visibles → registrar
método e incertidumbre → calcular relaciones → contrastar proyecciones compatibles
→ revisar antes de adoptar una proporción de diseño. No promediar selfies como
vistas calibradas. No asignar coordenadas a articulaciones ocultas. Las anotaciones
manuales identificadas y revisadas son reproducibles; no se proclama que un detector
automático conoce la anatomía real.

## Diseño aprobado

- Top negro con terminación triangular y falda blanca de volantes: F1.
- Cabello rizado y suelto: principalmente F1/F5; F2/F3/F4 complementan identidad.
- Collar rojo/blanco: F5.
- Cinturón decorativo con cadena, un brazalete y un scrunchie.
- Exclusión de la pulsera verde circunstancial.
- Tenis claros legacy: **adaptación artística aprobada por continuidad**.

`appearance.components` no contiene segmentos ni articulaciones. Anatomía y
apariencia son objetos separados. Cabello, falda y zapatos no determinan altura
anatómica, pelvis o landmarks. No se inventan tatuajes/cicatrices a partir de marcas.

Brazalete, scrunchie, dirección de cadena, peinado asimétrico y pequeñas marcas
visibles no tienen lado anatómico confirmado. P10 v1 mantiene ese estado; una
posterior asignación necesita evidencia/decisión explícita y extensión versionada.
Screen-left/right nunca establece anatomical-left/right. Mirror P08/P09 conserva IDs.

## Anatomía y geometría pendientes

1. **Observed measurements:** datos proyectados de una fuente; lista vacía ahora.
2. **Design proportions:** futuras decisiones de diseño normalizadas por altura
   anatómica neutral H=1, excluyendo pelo y suela. Valores numéricos pendientes.
3. **Canonical geometry:** instanciación bajo P04; estatura visual, pelvis,
   landmarks, superficies P09 y anchors permanecen nulos.

No se infieren peso, centímetros ni anatomía oculta. **No hacen falta mejores fotos
como requisito conceptual:** una futura Master Reference podrá establecer anatomía
artística aprobada. Esa anatomía no será una afirmación sobre medidas reales de Laura.
La aprobación numérica y su representación futura requerirán una extensión/migración
explícita del contrato, nunca valores ad hoc en P05 o en esta versión documental.

P04 sigue siendo 320×352, pivot (160,328), suelo 328 y densidad 0.75. No se rellena
la celda escalando al personaje. Las medidas mecánicas permanecen independientes.

## Paleta

Se registran familias aparentes (cabello oscuro, negro, blanco, dorado, rojo/blanco,
scrunchie claro, piel variable y tenis claros legacy), con fuentes y base de la
observación/adaptación. Todos los colores canónicos son nulos.

Extracción futura: registrar archivo/hash, codificación de color y región; evitar
bordes/brillos/sombras; obtener muestras robustas y dispersión; contrastar iluminación
sin fingir calibración; proponer muestras de diseño separadas; revisión humana.
Ningún píxel fotográfico o legacy se convierte automáticamente en color canónico.

## Master Reference esperada

El manifiesto enumera exactamente ocho entregables pendientes:
frontal neutral completa, tres cuartos completa, lateral completa, posterior completa,
cabeza frontal, cabeza tres cuartos, detalles aprobados y overlay técnico separado.
No tienen artefacto, resource ID ni aprobación. La hoja de consulta podrá derivarse
posteriormente de esas vistas; su resolución no está fijada al frame P04.

La A-pose relajada es neutral, erguida, brazos ligeramente separados, codos sin
bloqueo, manos relajadas con dedos legibles, piernas distinguibles y ambos pies
apoyados. No es base_01 ni modifica el catálogo. Ángulos y cámara/proyección están
pendientes; no se presupone ortográfica. Las vistas de espalda, cierres, detalles
ocultos y modelo fino del calzado requieren decisión artística humana.

El contrato puede registrar candidatos futuros y revisión humana de sus imágenes
sin aprobar el paquete. La aprobación integral de Master está bloqueada en v1
mientras anatomía y cámara siguen pendientes. `facialLikeness` en el informe es
`pending-human-review` o `human-approval-recorded`: sólo refleja un registro humano
con alcance y hashes correctos. El código no evalúa ni aprueba parecido facial.

## Validación y uso

```sh
# Portátil: contratos y fuentes del repositorio; externos sin resolver quedan pending.
npm run validate:character-authoring

# Auditoría completa: carpeta que contiene los cinco JPEG y stripe_sheet_laura.png.
npm run validate:character-authoring -- --evidence-dir /ruta/a/referencias/laura --require-evidence
```

`--authoring ruta/relativa.json` permite validar otro documento. Sin carpeta externa,
`--require-evidence` falla; con una carpeta suministrada, archivos ausentes, corruptos,
hash/formato/dimensiones diferentes fallan. El inspector lee cabeceras y calcula hash
de todos los bytes; no altera ni genera imágenes y no certifica su contenido artístico.
Los pendientes no son aprobaciones. Ambos modos devuelven `productionReady: false`.

Se validan esquemas/versiones cerrados, rutas/hash, IDs, referencias, procedencia,
roles de evidencia, distinción de tipos de registro, alcance de revisión, lateralidad,
un único brazalete/scrunchie, exclusiones, mediciones/unidades/cálculo/incertidumbre,
familias de color, neutralidad, vistas y overlay separado, catálogo P05 de 27 IDs y
contratos P03–P09. Las suites existentes siguen verificando extracción y engine-map.

Quedan fuera: imágenes, P11, nuevos frames, maniquíes renderizados, cambios de arte,
atlas, renderer, gameplay, combate, tiempos, animaciones y sincronización de agarre.
