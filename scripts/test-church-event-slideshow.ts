import assert from 'node:assert/strict';
import type { CanvasLayer } from '../src/types.ts';
import {
  shouldDrawSlideshowCaption,
  shouldHideChurchEventArtwork,
} from '../src/engine/renderEngine.ts';

const artwork: CanvasLayer = {
  id: 'banner-artwork',
  name: 'Banner artwork',
  type: 'image',
  x: 40,
  y: 60,
  width: 1400,
  height: 700,
  opacity: 1,
  zIndex: 1,
  visible: true,
  imageUrl: 'data:image/png;base64,original-artwork',
};

const slideshow: CanvasLayer = {
  id: 'layer_church_event_slideshow',
  name: 'Event images',
  type: 'slideshow',
  x: 0,
  y: 0,
  width: 1920,
  height: 1080,
  opacity: 1,
  zIndex: 2,
  visible: true,
  fitMode: 'contain',
};

const layers = [artwork, slideshow];
const imageData = 'data:image/png;base64,uploaded-image';

assert.equal(
  shouldDrawSlideshowCaption({ ...slideshow, showCaptions: true }),
  false,
  'Church Events captions remain disabled even if an older saved layer enables them'
);
assert.equal(
  shouldDrawSlideshowCaption({ ...slideshow, id: 'generic-slideshow', showCaptions: true }),
  true,
  'caption support remains available for other slideshow templates'
);

assert.equal(
  shouldHideChurchEventArtwork(artwork, layers, {
    [`${slideshow.id}_slides`]: JSON.stringify([{ id: 'slide-1', url: imageData }]),
  }),
  true,
  'the uploaded slide replaces the static artwork while active'
);
const artworkAboveSlideshow = { ...artwork, zIndex: 3 };
assert.equal(
  shouldHideChurchEventArtwork(artworkAboveSlideshow, [artworkAboveSlideshow, slideshow], {
    [`${slideshow.id}_slides`]: JSON.stringify([{ id: 'slide-1', url: imageData }]),
  }),
  true,
  'artwork is replaced even when its saved layer order is above the slideshow'
);
assert.equal(
  shouldHideChurchEventArtwork(artwork, layers, {
    [`${slideshow.id}_slides`]: '[]',
  }),
  false,
  'the artwork returns when the slide list is cleared'
);
const unrelatedImage = { ...artwork, id: 'unrelated-image', x: 3000, zIndex: 3 };
assert.equal(
  shouldHideChurchEventArtwork(unrelatedImage, [...layers, unrelatedImage], {
    [`${slideshow.id}_slides`]: JSON.stringify([{ id: 'slide-1', url: imageData }]),
  }),
  false,
  'only the artwork layer beneath the Church Events slideshow is replaced'
);

console.log('Church Events slideshow replacement tests passed.');
