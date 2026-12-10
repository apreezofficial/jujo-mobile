import Geolocation, {
  type GeolocationResponse,
} from '@react-native-community/geolocation';
import { requestLocationPermission } from './permissions';

Geolocation.setRNConfiguration({
  skipPermissionRequests: true,
  locationProvider: 'auto',
});

export async function getCurrentLocation(): Promise<GeolocationResponse> {
  if (!(await requestLocationPermission())) {
    throw new Error(
      'Location permission was not granted. You can enable it in Settings.',
    );
  }
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 15000,
      maximumAge: 60000,
    });
  });
}
