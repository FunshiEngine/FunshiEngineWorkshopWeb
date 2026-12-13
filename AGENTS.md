# Instrucciones para agentes

- Todo en español: textos, nombres, comentarios y mensajes de commit.
- Esta es la web del Workshop. No habla con Supabase ni con el almacenamiento:
  todo pasa por la API (FunshiEngineWorkshopAPI) con `Astro.locals.api`.
  Los permisos se deciden en la API y en su base; la web solo arma pantallas.
- Los tokens de sesión viven en cookies HttpOnly (`ws-acceso`, `ws-renovar`) y
  nunca llegan al navegador. Los formularios van a la propia web, que llama a
  la API desde el servidor. El único pedido que sale del navegador a otro lado
  es la subida del archivo con la URL firmada que da la API.
- Los mensajes de error que muestra la web son el `mensaje` que devuelve la API.
- Antes de dar algo por terminado: `npm run verificar:todo` y, si tocaste
  flujos del sitio, `npm run recorrido` con la API local corriendo.
- Estilo: sin tarjetas con borde, sin etiquetas en mayúsculas ni en
  monoespaciada; las capturas mandan y hay un solo botón blanco por pantalla.
- No subir `.env` ni nada de `desarrollo/datos/`.
