// The two switches of the move to mosjes.nl (docs/proto-bench-v2/MOSJES-NL-PLAN.md), read from domain.json by the build and by
// the deploy workflow. Both false = a deploy is exactly what it was before: nothing goes to mosjes.nl, eightytwenty.nl/MCG/ stays.
//   release: upload the game to mosjes.nl (and its picture upload page). eightytwenty.nl/MCG/ keeps serving the game too.
//   move:    eightytwenty.nl/MCG/ hands each player over to mosjes.nl, with their device settings, once nothing is waiting to be saved.
// DOMAIN_TO / DOMAIN_FROM / DOMAIN_MOVE (1 = on, 0 = off) only exist for the specs on this PC (two local addresses stand in for the two domains).
'use strict';
const path = require('path');

const TO = 'https://mosjes.nl';
const FROM = '(^|\\.)eightytwenty\\.nl$';   // the hosts that hand over (www.eightytwenty.nl too: it is a site of its own)

module.exports = function domain(s = require(path.join(__dirname, 'domain.json')), env = process.env) {
  for (const k of ['release', 'move']) if (typeof s[k] !== 'boolean') throw new Error('domain.json: ' + k + ' must be true or false.');
  if (s.move && !s.release) throw new Error('domain.json: eightytwenty.nl can not hand players over to mosjes.nl while release is false.');
  return { release: s.release, move: env.DOMAIN_MOVE === '0' ? false : s.move || env.DOMAIN_MOVE === '1', to: env.DOMAIN_TO || TO, from: env.DOMAIN_FROM || FROM };
};
module.exports.TO = TO;
