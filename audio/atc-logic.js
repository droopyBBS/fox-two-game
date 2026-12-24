// The tower: when it calls, and how it answers. No graphics or sound code.
import { F16 } from '../config/f16.js';
import { deckAt } from '../sim/carrier.js';

const { south, north, halfWidth } = F16.runway;
const RANGE = 25000;  // metres: close enough to be cleared to land

export function createTower() {
  const s = {};

  // airborne: the jet starts in the air, so no takeoff clearance is involved.
  // cleared: a clearance already held, so the tower does not wave off the landing challenge.
  function reset(airborne, cleared = null) {
    Object.assign(s, {
      phase: airborne ? 'air' : 'ground', cleared, landed: false, welcomed: false,
      calledReady: false, readyFor: 0, changing: 0, airTime: 0, beenAway: airborne,
      asked: false, holdWait: 0, goWait: 0,
    });
  }
  reset(false);

  // r: flight readings. request: what the pilot asks for: 'taxi', 'takeoff', 'landing', 'auto'
  // (whatever fits, from a button or key), 'unclear' or 'wait' (voice still loading), or nothing.
  // Returns the calls (keys of CALLS) to make now.
  function step(dt, { r, complete, powered, request, throttle, parked }) {
    const say = [];
    const call = (...ids) => { if (powered) say.push(...ids); };
    const distance = Math.hypot(Math.max(0, south - r.north, r.north - north), r.east);

    // Leaving and touching the ground, ignoring bounces.
    const changed = (s.phase === 'ground') !== r.onGround;
    s.changing = changed ? s.changing + dt : 0;
    if (s.phase === 'ground' && s.changing > 2) {
      call(s.cleared === 'takeoff' ? 'departed' : 'rogue');
      Object.assign(s, { phase: 'air', cleared: null, airTime: 0, beenAway: false, asked: false, changing: 0 });
    } else if (s.phase === 'air' && s.changing > 1) {
      if (s.cleared !== 'landing' && deckAt(r.north, r.east) === -Infinity) call('unclearedLanding'); // the carrier is not the runway tower's
      Object.assign(s, { phase: 'ground', cleared: null, landed: true, welcomed: false, changing: 0 });
    }

    const onRunway = r.north >= south && r.north <= north && Math.abs(r.east) <= halfWidth;
    s.holdWait -= dt;
    s.goWait -= dt;
    if (s.phase === 'ground') {
      // First call, a few seconds after the start is complete.
      s.readyFor = complete && powered && !s.landed ? s.readyFor + dt : 0;
      if (!s.calledReady && s.readyFor > 3) {
        s.calledReady = true;
        if (!s.cleared) call(onRunway ? 'readyWhen' : 'readyTaxi');
      }
      if (s.landed && !s.welcomed && r.speed < 3) {
        s.welcomed = true;
        call('welcome');
      }
      // Pushing the throttle while still held on the brakes.
      if (complete && parked && !s.cleared && throttle > 0.1 && s.holdWait <= 0) {
        s.holdWait = 15;
        call('hold');
      }
      if (request === 'wait') call('wait');
      else if (request === 'unclear' || request === 'landing') call('sayAgain');
      else if (request && powered) {
        // A button asks for taxi first, unless the jet is already on the runway.
        const taxi = request === 'taxi' || (request === 'auto' && !s.cleared && !onRunway);
        if (request === 'auto') call(taxi ? 'askTaxi' : 'askTakeoff'); // a spoken request has been heard already
        if (!complete) call('unable');
        else if (taxi) {
          s.cleared ??= 'taxi';
          call(s.landed ? 'taxiBack' : 'taxiOk');
        } else {
          s.cleared = 'takeoff';
          call('takeoffOk');
        }
      }
      return say;
    }

    s.airTime += dt;
    if (distance > 8000) s.beenAway = true;
    if (request === 'wait') call('wait');
    else if (request === 'unclear' || request === 'takeoff' || request === 'taxi') call('sayAgain');
    else if (request && powered) {
      if (request === 'auto') call('askLanding');
      if (distance > RANGE) call('standby');
      else {
        s.cleared = 'landing';
        call('land36'); // the only runway offered: the range lies across the one eight approach
        if (r.gear < 0.5) call('gear');
      }
    }
    if (s.cleared !== 'landing') {
      // Short final without clearance.
      const final = r.gear > 0.5 && distance < 3000 && r.height < 150 && r.climb < -1
        && Math.abs(r.east) < halfWidth * 8 && s.airTime > 20;
      if (final && s.goWait <= 0) {
        s.goWait = 20;
        call('goAround');
      } else if (!s.asked && s.beenAway && powered && distance < 6000 && r.height < 900 && s.airTime > 20) {
        s.asked = true;
        call('intentions');
      }
    }
    return say;
  }

  return { state: s, reset, step, mayMove: () => s.cleared === 'taxi' || s.cleared === 'takeoff' };
}
