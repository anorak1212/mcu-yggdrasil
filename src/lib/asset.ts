/**
 * Resuelve rutas de `public/` respetando la base de despliegue.
 *
 * GitHub Pages sirve el sitio bajo `/mcu-yggdrasil/`, así que ninguna ruta de
 * recurso puede escribirse en absoluto desde la raíz del dominio.
 */
export const asset = (path: string) => {
  const base = import.meta.env.BASE_URL || "/";
  return `${base}${path.replace(/^\/+/, "")}`;
};
