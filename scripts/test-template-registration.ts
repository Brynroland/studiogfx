import assert from 'node:assert/strict';
import type { GraphicItem } from '../src/types.ts';
import { WORLD_BROADCAST_TEMPLATES } from '../src/engine/worldTemplates.ts';
import {
  isLowerThirdStoryGraphic,
  isTwoLineStoryGraphic,
  shouldAnimateGraphicDataChange,
} from '../src/utils/lowerThirdStories.ts';
import { markAsCustomTemplate, registerRecoveredTemplate } from '../src/utils/templateRegistration.ts';

const worldTemplateIds = WORLD_BROADCAST_TEMPLATES.map(({ id }) => id);
assert.equal(new Set(worldTemplateIds).size, worldTemplateIds.length, 'built-in template IDs must be unique');

const uploadedGraphic: GraphicItem = {
  id: 'uploaded_stage_story',
  name: 'Stage Story',
  category: 'custom',
  channel: 1,
  layers: [
    {
      id: 'headline',
      name: 'Headline',
      type: 'text',
      x: 110,
      y: 820,
      width: 1200,
      height: 90,
      opacity: 1,
      zIndex: 1,
      visible: true,
      text: 'Original headline',
      dataFieldKey: 'headline',
    },
    {
      id: 'description',
      name: 'Description',
      type: 'text',
      x: 110,
      y: 920,
      width: 1200,
      height: 70,
      opacity: 1,
      zIndex: 2,
      visible: true,
      text: 'Original description',
      dataFieldKey: 'description',
    },
    {
      id: 'artwork',
      name: 'Original artwork',
      type: 'image',
      x: 0,
      y: 0,
      width: 1920,
      height: 1080,
      opacity: 1,
      zIndex: 0,
      visible: true,
      imageUrl: 'data:image/png;base64,original-artwork',
    },
  ],
  animation: {
    inAnimation: 'fly_right',
    inDuration: 0.8,
    inDelay: 0.1,
    inEase: 'power2.out',
    loopAnimation: 'none',
    loopSpeed: 1,
    dataChangeAnimation: 'fade_swap',
    dataChangeDuration: 0.3,
    outAnimation: 'fly_left',
    outDuration: 0.7,
    outEase: 'power2.in',
  },
  dataBindings: {
    headline: 'Default headline',
    description: 'Default description',
  },
  tags: ['Imported Template'],
};

const registered = markAsCustomTemplate(uploadedGraphic, 1234);
assert.equal(registered.isCustom, true);
assert.equal(registered.updatedAt, 1234);
assert.deepEqual(registered.tags, ['Imported Template', 'Custom Template']);
assert.deepEqual(registered.layers, uploadedGraphic.layers);
assert.deepEqual(registered.animation, uploadedGraphic.animation);

assert.equal(isLowerThirdStoryGraphic(registered), true);
assert.equal(isTwoLineStoryGraphic(registered), true);

const victory = registerRecoveredTemplate({
  ...uploadedGraphic,
  name: 'Victory',
  animation: {
    ...uploadedGraphic.animation,
    inAnimation: 'fly_left',
    inDuration: 0,
    outAnimation: 'fly_right',
    outDuration: Number.NaN,
  },
});
assert.equal(victory.isCustom, true);
assert.equal(victory.animation.inAnimation, 'fly_left');
assert.equal(victory.animation.outAnimation, 'fly_right');
assert.equal(victory.animation.inDuration, 0.6);
assert.equal(victory.animation.outDuration, 0.45);
assert.equal(victory.animation.dataChangeAnimation, 'none');
assert.deepEqual(victory.layers, uploadedGraphic.layers);
assert.equal(shouldAnimateGraphicDataChange(victory), false);
assert.equal(
  shouldAnimateGraphicDataChange({
    ...uploadedGraphic,
    category: 'scorebug',
    dataBindings: {},
    layers: uploadedGraphic.layers.map((layer, index) => ({
      ...layer,
      id: `decor_${index}`,
      name: `Decoration ${index}`,
      dataFieldKey: undefined,
    })),
  }),
  true
);

console.log('Template registration tests passed.');
