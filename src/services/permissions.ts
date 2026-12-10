import { Platform } from 'react-native';
import {
  PERMISSIONS,
  RESULTS,
  request,
  requestMultiple,
  openSettings,
} from 'react-native-permissions';

export { openSettings };

// Android users may grant approximate location even when precise is requested.
export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'ios') {
    return (
      (await request(PERMISSIONS.IOS.LOCATION_WHEN_IN_USE)) === RESULTS.GRANTED
    );
  }
  const statuses = await requestMultiple([
    PERMISSIONS.ANDROID.ACCESS_COARSE_LOCATION,
    PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
  ]);
  return (
    statuses[PERMISSIONS.ANDROID.ACCESS_COARSE_LOCATION] === RESULTS.GRANTED ||
    statuses[PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION] === RESULTS.GRANTED
  );
}
