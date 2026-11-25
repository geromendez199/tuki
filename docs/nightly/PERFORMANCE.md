# Rendimiento (Lighthouse 12.6.1, móvil emulado con red y CPU limitadas, build local)

| Página | Métrica | Antes | Después |
|---|---|---|---|
| Inicio | Rendimiento | 50 | 55 |
| Inicio | Accesibilidad | 100 | 100 |
| Inicio | Buenas prácticas | 100 | 100 |
| Inicio | SEO | 82 | 91 |
| Inicio | LCP / TBT / CLS | 4,9 s / 1,1 s / 0,01 | 4,9 s / 0,87 s / 0,01 |
| Ficha El Yagua | Rendimiento | 47 | 49 |
| Ficha El Yagua | SEO | 83 | 92 |
| Ficha El Yagua | LCP / TBT | 5,7 s / 1,0 s | 5,2 s / 1,0 s |

Las diferencias de rendimiento están dentro de la variación normal entre corridas. **No se alcanzó 90 en rendimiento.** La causa medida es la ejecución del bundle principal (unos 1,6 s de CPU en un teléfono emulado de gama baja): React Native Web, Expo Router, supabase-js y react-query cargan juntos al inicio.

## Siguientes mejoras con mayor impacto esperado
1. Cargar supabase-js y react-query después de la primera pintura, o dividir el código por ruta con más agresividad.
2. Reducir las fuentes: 3 pesos de Figtree, 121 KB en TTF; WOFF2 o 2 pesos.
3. Paginar el catálogo (también baja el egress).
