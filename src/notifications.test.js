import test from 'node:test';
import assert from 'node:assert/strict';

import { showBrowserNotification } from './notifications.js';

test('focuses the app window and closes the notification when a notification is clicked', () => {
  let createdNotification = null;
  let focused = false;
  let closed = false;

  class FakeNotification {
    static permission = 'granted';

    constructor(title, options) {
      this.title = title;
      this.options = options;
      createdNotification = this;
    }

    close() {
      closed = true;
    }
  }

  showBrowserNotification(
    { title: '休憩時間です', body: '画面から目を離してください。' },
    {
      NotificationCtor: FakeNotification,
      focusWindow: () => {
        focused = true;
      },
    },
  );

  assert.equal(createdNotification.title, '休憩時間です');
  assert.deepEqual(createdNotification.options, { body: '画面から目を離してください。' });

  createdNotification.onclick();

  assert.equal(focused, true);
  assert.equal(closed, true);
});
