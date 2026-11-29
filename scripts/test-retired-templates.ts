import assert from 'node:assert/strict';
import {
  isRetiredTemplate,
  RETIRED_TEMPLATE_IDS,
} from '../src/utils/retiredTemplates.ts';

assert.equal(
  isRetiredTemplate({ id: 'preset_l_window_news', name: 'L-Window News' }),
  true
);
assert.equal(
  isRetiredTemplate({
    id: 'user_l_window_copy',
    name: 'L-Window News (Side Panel + Strap + Scroll)',
  }),
  true
);
assert.equal(
  isRetiredTemplate({
    id: 'preset_entertainment_lower_reference_bg',
    name: 'Reference',
  }),
  true
);
assert.equal(
  isRetiredTemplate({
    id: 'custom_entertainment_reference',
    name: 'Entertainment Lower Reference BG',
  }),
  true
);
assert.equal(
  isRetiredTemplate({
    id: 'custom_entertainment_lower',
    name: 'Entertainment Lower',
  }),
  false
);
assert.equal(RETIRED_TEMPLATE_IDS.length, 2);

console.log('Retired template tests passed.');
