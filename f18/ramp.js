// Both angled lower panels of the Hornet, replacing the F-16's cockpit/ramp-panels.js.
import { buildF18LeftPanel } from './left-panel.js';
import { buildF18RightPanel } from './right-panel.js';

export function buildF18Ramps(solids, decals) {
  buildF18LeftPanel(solids, decals);
  buildF18RightPanel(solids, decals);
}
