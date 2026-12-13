# Web del Workshop de FunshiEngine

Catálogo, cuentas, publicaciones y moderación del Workshop, en el navegador.
Le pide todo a la API del Workshop (FunshiEngineWorkshopAPI); no guarda datos
propios ni tiene claves de la base o del almacenamiento.

- **Sitio:** Astro con servidor Node.
- **Sesión:** cookies HttpOnly con los tokens que da la API.
- **Archivos:** el navegador sube el `.fmod` o `.zip` directo al almacenamiento
  con la URL firmada que da la API; las descargas son URLs firmadas de minutos.

## Desarrollo

Necesita Node 22 y la API corriendo (en FunshiEngineWorkshopAPI:
`bash desarrollo/iniciar.sh` y `npm run dev`).

```bash
npm install
cp .env.ejemplo .env
npm run dev    # http://localhost:4321
```

Comprobaciones:

```bash
npm run verificar:todo   # tipos, pruebas y compilación
npm run recorrido        # de punta a punta contra la API local
```

## Producción

`npm run build` y `node dist/server/entry.mjs` con las variables de
`.env.ejemplo`. Va detrás de HTTPS, en su propio dominio, separado de la API.
