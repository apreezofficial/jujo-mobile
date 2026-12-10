import { Platform } from 'react-native';
import {
  request,
  requestMultiple,
  RESULTS,
  PERMISSIONS,
} from 'react-native-permissions';
import Geolocation from '@react-native-community/geolocation';
import notifee from '@notifee/react-native';
import { getCurrentLocation } from '../src/services/location';
import { showLocalNotification } from '../src/services/notifications';

jest.mock('react-native-permissions', () => ({
  PERMISSIONS: {
    IOS: { LOCATION_WHEN_IN_USE: 'ios.location' },
    ANDROID: { ACCESS_COARSE_LOCATION: 'coarse', ACCESS_FINE_LOCATION: 'fine' },
  },
  RESULTS: { GRANTED: 'granted' },
  request: jest.fn(),
  requestMultiple: jest.fn(),
  openSettings: jest.fn(),
}));
jest.mock('@react-native-community/geolocation', () => ({
  setRNConfiguration: jest.fn(),
  getCurrentPosition: jest.fn(),
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    requestPermission: jest.fn(),
    createChannel: jest.fn(),
    displayNotification: jest.fn(),
  },
  AndroidImportance: { DEFAULT: 3 },
  AuthorizationStatus: { AUTHORIZED: 1 },
}));

beforeEach(() => jest.clearAllMocks());

test('denied location does not access the device position', async () => {
  Platform.OS = 'ios';
  jest.mocked(request).mockResolvedValue('denied');
  await expect(getCurrentLocation()).rejects.toThrow('Location permission');
  expect(Geolocation.getCurrentPosition).not.toHaveBeenCalled();
});

test('Android approximate permission is sufficient for foreground location', async () => {
  Platform.OS = 'android';
  jest.mocked(requestMultiple).mockResolvedValue({
    [PERMISSIONS.ANDROID.ACCESS_COARSE_LOCATION]: RESULTS.GRANTED,
    [PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION]: 'denied',
  } as Awaited<ReturnType<typeof requestMultiple>>);
  jest
    .mocked(Geolocation.getCurrentPosition)
    .mockImplementation(success =>
      success({ coords: { latitude: 1, longitude: 2 } } as never),
    );
  await expect(getCurrentLocation()).resolves.toHaveProperty(
    'coords.latitude',
    1,
  );
});

test('denied notifications never display or create a channel', async () => {
  jest
    .mocked(notifee.requestPermission)
    .mockResolvedValue({ authorizationStatus: 0 } as never);
  await expect(showLocalNotification('Jujo', 'Hello')).rejects.toThrow(
    'Notification permission',
  );
  expect(notifee.createChannel).not.toHaveBeenCalled();
  expect(notifee.displayNotification).not.toHaveBeenCalled();
});

test('allowed notifications use the configured Android channel and icon', async () => {
  jest
    .mocked(notifee.requestPermission)
    .mockResolvedValue({ authorizationStatus: 1 } as never);
  jest.mocked(notifee.createChannel).mockResolvedValue('general');
  await showLocalNotification('Jujo', 'Hello');
  expect(notifee.displayNotification).toHaveBeenCalledWith(
    expect.objectContaining({
      android: expect.objectContaining({
        channelId: 'general',
        smallIcon: 'ic_notification',
      }),
    }),
  );
});
