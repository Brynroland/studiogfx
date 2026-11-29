import assert from 'node:assert/strict';
import type { GraphicItem } from '../src/types.ts';
import {
  isNewsBoardGraphic,
  shouldAnimateLowerThirdTextChange,
} from '../src/utils/lowerThirdStories.ts';

const newsBoard: GraphicItem = {
  id: 'custom_news_board',
  name: 'NEWS BOARD',
  category: 'lower_third',
  channel: 1,
  layers: [
    {
      id: 'headline',
      name: 'Headline Title',
      type: 'text',
      x: 100,
      y: 300,
      width: 700,
      height: 100,
      opacity: 1,
      zIndex: 1,
      visible: true,
      text: 'Default headline',
      dataFieldKey: 'title',
    },
    {
      id: 'subtitle',
      name: 'Subtitle',
      type: 'text',
      x: 100,
      y: 420,
      width: 700,
      height: 200,
      opacity: 1,
      zIndex: 2,
      visible: true,
      text: 'Default description',
      dataFieldKey: 'subtitle',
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
  dataBindings: { title: 'Default headline', subtitle: 'Default description' },
};

assert.equal(isNewsBoardGraphic(newsBoard), true);
assert.equal(isNewsBoardGraphic({ ...newsBoard, name: 'News Board Copy' }), true);
assert.equal(isNewsBoardGraphic({ ...newsBoard, name: 'News Lower' }), false);
assert.equal(shouldAnimateLowerThirdTextChange({ __newsBoardGraphic: 'true' }), false);
assert.equal(shouldAnimateLowerThirdTextChange({ __newsBoardGraphic: 'false' }), true);
console.log('News Board behavior tests passed.');
