// The two switches of the short address (docs/proto-bench-v2/SHORT-URL-PLAN.md), read from short-url.json by the build and by
// the deploy workflow. Both false = a deploy is exactly what it was before: only the old folder, no forward.
//   release:    upload /MCG/, /mcg/, /Mcg/ and the rehearsal folder /mcg-test/
//   forwardOld: the old address sends everybody to /MCG/
'use strict';
const path = require('path');

module.exports = function shortUrl(s = require(path.join(__dirname, 'short-url.json'))) {
  for (const k of ['release', 'forwardOld']) if (typeof s[k] !== 'boolean') throw new Error('short-url.json: ' + k + ' must be true or false.');
  if (s.forwardOld && !s.release) throw new Error('short-url.json: the old address can not forward to /MCG/ while release is false.');
  return s;
};
