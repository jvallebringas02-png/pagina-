> **Estado (28/11/2026): LISTO Y PROBADO EN NODE; FALTA PROBARLO EN LA PÁGINA DE PRUEBA.**

# Bitácora — Frases de "no encontré" con el valor y categorías traducidas en las sugerencias

**Base:** zip `pagina--main__1__f4795e.zip` (con los parches 1 a 5). **Origen:** captura del 28/11/2026 en `pueba02.vercel.app` (página en inglés, búsqueda `maria`).

## 1. Qué se cambió
| Problema (captura) | Arreglo | Archivo |
|---|---|---|
| "I found nobody with **Name: maria**" (la etiqueta metida en la frase) | Ahora: "I found nobody with **the name maria**". Igual para `@usuario` ("the username @x") y para iniciales ("the initials J P"), en los **15 idiomas** | `js/i18n-buscar-personas.js` (3 claves nuevas por idioma: `fragNombre`, `fragUsuario`, `fragIniciales`), `js/modules/motor-busqueda-personas.js` (`fragmentoValor`) |
| Sugerencias con categorías en español en una página en inglés (`Hogar`, `Ropa`, `Tecnología`) | La etiqueta usa `traducirCategoria` de la página (“Home”, “Clothing”, “Technology”). Al tocarla se sigue buscando con el nombre original en español | `motor-busqueda-personas.js` (`sugerencias`), `motor-busqueda-personas-datos.js` |

Cada fragmento está escrito para encajar en la plantilla de su idioma (ejemplos: ES "con el nombre maria", DE "mit dem Namen maria", RU "с именем maria", JA "名前「maria」に該当する人は…", KO "이름이 maria인 사람을…", HI "नाम maria वाला कोई नहीं मिला", TR "maria adında olan kimseyi bulamadım").
También se usa en la frase "Hay personas con …, pero ninguna con el nombre Ana."

## 2. Pruebas (Node)
- Nueva `pruebas/frases-no-encontre.test.js`: **94 de 94** (15 idiomas × nombre, usuario, iniciales, ya sin la etiqueta; fragmentos traducidos; categorías con y sin función de traducción; si la traducción falla no se rompe).
- `motor-busqueda-personas.test.js` (95): se actualizaron 2 frases esperadas ("con el nombre Zoila", "ninguna con el nombre Ana").
- `simulacion-completa.js` (64 de 64): el clasificador reconoce la frase nueva.
- Las otras 12 suites siguen en verde.

## 3. Límites
- Traducciones **sin revisión de nativos** (los 14 idiomas distintos del español).
- Categorías sin entrada en `CATEGORIAS_I18N` siguen en español (ej. **Moda** no está en ningún idioma).
- El mensaje "Hay publicaciones con Tipo: donación, pero ninguna con Ofrece: …" (`noHayPubCon`) sigue usando etiquetas; no se tocó.
- El saludo del asistente IA aparece en español con la página en inglés (no revisado).
- La simulación interactiva publicada el 27/11 lleva el código anterior: no refleja este parche.

## 4. Subir
Reemplazar: `js/i18n-buscar-personas.js`, `js/modules/motor-busqueda-personas.js`, `js/modules/motor-busqueda-personas-datos.js`, `pruebas/motor-busqueda-personas.test.js`, `pruebas/simulacion-completa.js`. Nuevo: `pruebas/frases-no-encontre.test.js`. Volver atrás: restaurar los 3 archivos de `js/`.

## 5. Cómo comprobarlo en la página de prueba (en inglés)
- [ ] Buscar `maria` (si no existe): "I found nobody with **the name maria**."
- [ ] Buscar `@zzzz`: "…with **the username @zzzz**."
- [ ] Las sugerencias dicen **Home / Clothing / Technology**, no Hogar / Ropa / Tecnología.
- [ ] Tocar una sugerencia sigue encontrando personas.
- [ ] Cambiar a español: "No encontré a nadie con el nombre maria."

## 6. Pendientes
- [ ] Diagnosticar el fallo de lectura del 27/11 si vuelve (consola/Network).
- [ ] Revisión de nativos de los textos nuevos (parches 5 y 6).
- [ ] Traducir "Moda" y revisar `noHayPubCon`.
- [ ] Las 10 frases que aún se buscan como nombre (`donde esta Maria`, `vecinos mios`, `kjhsdf qwe`…).
- [ ] Limpieza de archivos duplicados del repositorio.
