// Other jets far off are drawn with a much plainer copy of the model (world/far-jet.js), to save
// frame rate. Metres.
export const FAR_JET = {
  range: 500, // farther than this, the plain one (a jet there is about 30 headset pixels across)
  cell: 0.4,  // detail smaller than about this is dropped from the plain one
};
