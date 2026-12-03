/**
 * Estado mutable del scroll que lee el canvas sin provocar renders de React.
 * El Chronicle lo actualiza en cada frame; CosmicCanvas lo consume.
 */
export const scene = {
  progress: 0,
  tear: 0,
  fracture: 0,
};

export const resetScene = () => {
  scene.progress = 0;
  scene.tear = 0;
  scene.fracture = 0;
};
