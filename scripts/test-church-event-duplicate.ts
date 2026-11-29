import assert from 'node:assert/strict';
import type { GraphicItem } from '../src/types.ts';
import {
  CHURCH_EVENTS_DUPLICATE_ID,
  CHURCH_EVENTS_DUPLICATE_NAME,
  ensureChurchEventsTemplateDuplicate,
  isChurchEventsSlideshowGraphic,
} from '../src/utils/churchEventsTemplate.ts';

const churchEvents: GraphicItem = {
  id: 'custom_banner_church_events',
  name: 'Banner Church Events',
  category: 'slideshow',
  channel: 3,
  layer: 3,
  layers: [
    {
      id: 'layer_church_event_artwork',
      name: 'Altar banner',
      type: 'image',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      opacity: 1,
      zIndex: 1,
      visible: true,
      imageUrl: 'data:image/png;base64,artwork',
    },
    {
      id: 'layer_church_event_slideshow',
      name: 'Church Event Image Slideshow',
      type: 'slideshow',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      opacity: 1,
      zIndex: 2,
      visible: true,
      slides: [{ id: 'slide-1', url: 'data:image/png;base64,slide', caption: '' }],
      slideshowAutoRotate: true,
      slideDuration: 6,
      transitionDuration: 0.6,
      slideshowTransition: 'slide_right',
      showCaptions: false,
      fitMode: 'contain',
    },
  ],
  animation: {
    inAnimation: 'fly_left',
    inDuration: 0.6,
    inDelay: 0,
    inEase: 'power2.out',
    loopAnimation: 'none',
    loopSpeed: 1,
    dataChangeAnimation: 'fade_swap',
    dataChangeDuration: 0.3,
    outAnimation: 'fly_right',
    outDuration: 0.45,
    outEase: 'power2.in',
  },
  dataBindings: {},
  tags: ['Custom Template'],
};

assert.equal(isChurchEventsSlideshowGraphic(churchEvents), true);

const withDuplicate = ensureChurchEventsTemplateDuplicate([churchEvents]);
assert.equal(withDuplicate.length, 2);

const duplicate = withDuplicate[1];
assert.equal(duplicate.id, CHURCH_EVENTS_DUPLICATE_ID);
assert.equal(duplicate.name, CHURCH_EVENTS_DUPLICATE_NAME);
assert.equal(isChurchEventsSlideshowGraphic(duplicate), true);
assert.deepEqual(duplicate.layers, churchEvents.layers);
assert.deepEqual(duplicate.animation, churchEvents.animation);
assert.deepEqual(duplicate.dataBindings, churchEvents.dataBindings);
assert.equal(duplicate.layers[1].slides?.[0].url, churchEvents.layers[1].slides?.[0].url);
assert.notEqual(duplicate.layers, churchEvents.layers);
assert.notEqual(duplicate.layers[1], churchEvents.layers[1]);
assert.equal(ensureChurchEventsTemplateDuplicate(withDuplicate).length, 2);
assert.equal(ensureChurchEventsTemplateDuplicate([churchEvents], [CHURCH_EVENTS_DUPLICATE_ID]).length, 1);

console.log('Church Events duplicate tests passed.');
