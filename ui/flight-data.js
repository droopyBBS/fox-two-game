// Adds to the flight model's readings what the displays and sounds also need:
// warnings, gear travel and the engine-start state.
import { F16 } from '../config/f16.js';
import { heightAt } from '../sim/terrain.js';
import { gearSpeedWarning } from '../sim/gear-limit.js';
import { rwr } from '../sim/rwr.js';
import { rwrPanel } from '../sim/rwr-panel.js';
import { airframe } from '../sim/airframe.js';
import { F18_RWR } from '../config/f18-rwr.js';
import { stallWarning, pullUpWarning, terrainAhead } from '../audio/warning-logic.js';

export function createFlightData({ controls, flight, startup, canopy }) {
  let gearWasTravelling = false;
  let lastGear = 0;
  let was = { onGround: true, height: 0, climb: 0 }; // the frame before

  // r: from sim.readings, filled in place. Call once every frame.
  // Returns true while the wheels are on their way up or down, paused or not.
  return function complete(r, { now, paused, hands }) {
    const gearTarget = controls.state.gearDown ? 1 : 0;
    const gearTravelling = Math.abs(r.gear - gearTarget) > 0.001;
    // Arrived by travelling there. A restart jumps the wheels up, which must not count.
    r.gearLocked = gearWasTravelling && !gearTravelling && Math.abs(r.gear - lastGear) < 0.1;
    if (r.gearLocked) hands.left?.pulse?.();
    gearWasTravelling = gearTravelling;
    lastGear = r.gear;
    // Sink speed (m/s) on the frame the wheels touch; a restart or a pause is not a touchdown.
    r.touchdown = !paused && !flight.crashed() && !r.ejected && !was.onGround && r.onGround
      && was.height < 5 && was.climb < -0.3 ? -was.climb : 0;
    was = { onGround: r.onGround, height: r.height, climb: r.climb };
    r.speedBrake = controls.state.speedBrake;
    r.rounds = flight.rounds();
    r.rates = flight.rates();
    r.weapon = flight.weapon();
    r.dispensed = flight.dispensed(); // chaff and flare shots, for the sound
    r.catapult = flight.catapult(); // null unless this flight started on the catapult
    r.missilesQuiet = paused || flight.crashed() || !!r.ejected; // the physics loop is not running: no growl, beep or rocket noise
    r.gunFiring = !paused && !flight.crashed() && !r.ejected && flight.firing();
    r.message = flight.message(now);
    r.missileWarning = !r.missilesQuiet && flight.missileWarning() && (airframe() !== 'f18' || F18_RWR.heatBeep);
    const warned = rwr.takeEvent(); // taken even when not heard, so it never plays late
    r.rwrEvent = !r.missilesQuiet && startup.lights().mainGen && rwrPanel.power() ? warned : null; // the receiver needs the generator and its POWER
    const quiet = paused || flight.crashed() || r.onGround || !!r.ejected;
    r.gearMoving = !paused && !flight.crashed() && gearTravelling;
    r.canopyMoving = !paused && !flight.crashed() && canopy.moving();
    r.canopyArrived = !paused && !flight.crashed() && canopy.arrived();
    r.canopyOpen = canopy.open();
    r.stall = !quiet && stallWarning(r);
    r.pullUp = !quiet && (pullUpWarning(r, r.height - F16.groundClearance) || terrainAhead(r, heightAt));
    r.gearSpeed = !quiet && gearSpeedWarning(r);
    r.warning = r.pullUp ? 'PULL UP' : r.stall ? 'STALL' : r.gearSpeed ? 'GEAR SPEED' : '';
    r.broke = flight.takeBreakage(); // 'wing', 'wingDug' or 'gear' on the frame it happens
    const thud = flight.takeThud(); // taken even when not heard, so it never plays late
    r.thud = paused || flight.crashed() ? null : thud; // a shot-down jet hitting, far off
    r.flash = Math.floor(now / 200) % 2 === 0;
    r.spool = startup.spool();
    r.jfs = startup.state.jfs;
    r.lit = startup.running();
    r.crash = flight.crashPhase();
    r.replay = flight.replaySound(paused); // what a crash replay is to sound like now, or null
    if (r.crash) { // the engine is wrecked and the wind has stopped
      r.power = r.knots = r.spool = 0;
      r.jfs = r.lit = r.speedBrake = r.gearMoving = r.canopyMoving = r.canopyArrived = false;
    }
    if (r.ejected) { // the engine and its noises stayed with the jet
      r.spool = 0;
      r.jfs = r.lit = r.speedBrake = r.gearMoving = r.canopyMoving = r.canopyArrived = false;
      r.message = r.ejected.message;
    }
    return gearTravelling;
  };
}
