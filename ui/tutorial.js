// The tutorial as a whole: the lesson steps, their card, and what the instructor says.
import { createLessons } from '../sim/lessons.js';
import { LINES } from '../config/tutorial.js';
import { createLessonPanel } from './lesson-panel.js';

// restart(where): puts the jet somewhere else when a lesson moves on to a new part.
export function createTutorial({ restart }) {
  const lessons = createLessons();
  const panel = createLessonPanel();

  // Call every frame. active: false while paused or crashed. Returns the lines to speak.
  function update(dt, { active, r, controls, startup, cleared }) {
    let say = [];
    if (active) {
      const next = lessons.update(dt, { r, controls: controls.state, startup: startup.state, cleared });
      if (next.restart) restart(next.restart);
      if (next.say) say = [next.say];
    }
    const step = lessons.current();
    panel.show(step && { ...step, text: LINES[step.id].text });
    return say;
  }

  return {
    mesh: panel.mesh,
    update,
    start: lessons.start,
    stop: lessons.stop,
    restarted: lessons.restarted,
  };
}
