import { device, expect, element, by } from 'detox';

describe('Home screen', () => {
  beforeAll(async () => {
    await device.launchApp();
  });

  beforeEach(async () => {
    await device.reloadReactNative();
  });

  it('should display the app', async () => {
    await expect(element(by.id('home-screen'))).toBeVisible();
  });
});
