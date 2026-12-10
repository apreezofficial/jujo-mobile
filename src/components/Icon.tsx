import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../theme';

export type IconName =
  | 'back'
  | 'arrow'
  | 'lock'
  | 'eye'
  | 'eyeClosed'
  | 'reset'
  | 'phone'
  | 'check'
  | 'chevrons'
  | 'external'
  | 'closeCircle'
  | 'arrowLeft'
  | 'help'
  | 'logout'
  | 'upload'
  | 'trash'
  | 'plus'
  | 'plusCircle'
  | 'edit'
  | 'close'
  | 'send'
  | 'info'
  | 'down'
  | 'chat'
  | 'picture'
  | 'catalogue'
  | 'performance'
  | 'campaign'
  | 'customers'
  | 'wallet'
  | 'settings'
  | 'search';
export function Icon({
  name,
  size = 24,
  color = colors.icon,
  filled = false,
}: {
  name: IconName;
  size?: number;
  color?: string;
  filled?: boolean;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === 'external' && <Path d="M7 4h13v13M20 4 4 20" />}
      {name === 'closeCircle' && (
        <>
          <Circle cx={12} cy={12} r={10} />
          <Path d="m8 8 8 8m-8 0 8-8" />
        </>
      )}
      {name === 'arrowLeft' && <Path d="M21 12H4m6-6-6 6 6 6" />}
      {name === 'down' && <Path d="m5 9 7 7 7-7" />}
      {name === 'close' && <Path d="m6 6 12 12M6 18 18 6" />}
      {name === 'plus' && <Path d="M12 3v18M3 12h18" />}
      {name === 'plusCircle' && (
        <>
          <Circle cx={12} cy={12} r={10} />
          <Path d="M12 6v12M6 12h12" />
        </>
      )}
      {name === 'help' && (
        <>
          <Circle cx={12} cy={12} r={9} />
          <Path d="M9.5 9a2.5 2.5 0 1 1 4 2l-1.5 1v1m0 3h.01" />
        </>
      )}
      {name === 'info' && (
        <>
          <Circle cx={12} cy={12} r={9} />
          <Path d="M12 10v6m0-9h.01" />
        </>
      )}
      {name === 'logout' && (
        <>
          <Path d="M13 4H8a6 6 0 0 0-6 6v4a6 6 0 0 0 6 6h5m-4-8h13m-4-4 4 4-4 4" />
        </>
      )}
      {name === 'upload' && (
        <>
          <Path d="M11 3H7a4 4 0 0 0-4 4v10a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4v-4M3 14c5-1 8 1 9 6m-1-5c3-3 6-3 10-1M18 2v8m-4-4h8" />
        </>
      )}
      {name === 'trash' && (
        <>
          <Path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
        </>
      )}
      {name === 'edit' && (
        <>
          <Path d="m5 16 1-4L17 1l4 4-11 11-5 1Zm10-13 4 4M3 21h11" />
        </>
      )}
      {name === 'send' && <Path d="M21 3 3 10l7 3 3 8 8-18ZM10 13l6-5" />}
      {name === 'back' && <Path d="m14 6-6 6 6 6" />}
      {name === 'arrow' && <Path d="M3 12h17m-6-6 6 6-6 6" />}
      {name === 'lock' && (
        <>
          <Path d="M7.5 10V6a4.5 4.5 0 0 1 9 0v4" />
          <Rect
            x={4}
            y={9}
            width={16}
            height={13}
            rx={filled ? 1 : 4}
            fill={filled ? color : 'none'}
          />
          <Circle
            cx={12}
            cy={16}
            r={0.6}
            stroke={filled ? colors.white : color}
            fill={filled ? colors.white : color}
          />
          {!filled && <Circle cx={9} cy={16} r={0.35} />}
        </>
      )}
      {name === 'eyeClosed' && (
        <Path d="M2 8c5 8 15 8 20 0M4 11l-2 3m7-1-1 3m7-3 1 3m4-5 2 3" />
      )}
      {name === 'eye' && (
        <>
          <Path d="M2 12s3-6 10-6 10 6 10 6-3 6-10 6S2 12 2 12Z" />
          <Circle cx={12} cy={12} r={3} />
        </>
      )}
      {name === 'reset' && (
        <>
          <Path d="M17 3h3V0M20 3A10 10 0 0 0 3 16M7 21H4v3m0-3a10 10 0 0 0 17-13" />
        </>
      )}
      {name === 'phone' && (
        <>
          <Rect x={5} y={1.5} width={14} height={21} rx={3} />
          <Path d="M10 4h4m-3 15h2" />
        </>
      )}
      {name === 'check' && <Path d="m6 12 4 4 8-8" />}
      {name === 'chevrons' && <Path d="m8 8 4-4 4 4m-8 8 4 4 4-4" />}
      {name === 'chat' && (
        <>
          <Path d="M5 4h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-5 3v-3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Z" />
          <Path d="M7 9h10M7 13h7" />
        </>
      )}
      {name === 'picture' && (
        <>
          <Rect x={3} y={4} width={18} height={16} rx={3} />
          <Circle cx={9} cy={10} r={2} />
          <Path d="m4 18 5-5 4 4 3-3 4 4" />
        </>
      )}
      {name === 'catalogue' && (
        <>
          <Path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z" />
          <Path d="m3 7 9 5 9-5m-9 5v10" />
        </>
      )}
      {name === 'performance' && (
        <>
          <Rect x={3} y={3} width={18} height={18} rx={4} />
          <Path d="M7 15a5 5 0 0 1 10 0m-5-1 3-5" />
        </>
      )}
      {name === 'campaign' && (
        <>
          <Path d="M12 3a6 6 0 0 0-3 11v3h6v-3a6 6 0 0 0-3-11Zm-3 17h6m-5 2h4" />
          <Path d="M12 0v1M3 4l1 1m15-1-1 1" />
        </>
      )}
      {name === 'customers' && (
        <>
          <Circle cx={9} cy={8} r={3} />
          <Path d="M3 20v-2a6 6 0 0 1 12 0v2m1-11a3 3 0 0 1 0 6m2 1a5 5 0 0 1 3 4" />
        </>
      )}
      {name === 'wallet' && (
        <>
          <Rect x={3} y={6} width={18} height={15} rx={3} />
          <Path d="M3 9V6a3 3 0 0 1 3-3h12m-1 9h4v5h-4a2.5 2.5 0 0 1 0-5Z" />
        </>
      )}
      {name === 'settings' && (
        <>
          <Path d="M4 7h16M4 17h16" />
          <Circle cx={9} cy={7} r={2} fill={colors.white} />
          <Circle cx={15} cy={17} r={2} fill={colors.white} />
        </>
      )}
      {name === 'search' && (
        <>
          <Circle cx={10.5} cy={10.5} r={6.5} />
          <Path d="m16 16 5 5" />
        </>
      )}
    </Svg>
  );
}

export function GoogleIcon() {
  return (
    <Svg width={26} height={26} viewBox="0 0 48 48">
      <Path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.1v5.1h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"
      />
      <Path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.6l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8V33A20.4 20.4 0 0 0 24 44Z"
      />
      <Path
        fill="#FBBC05"
        d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18l6.8-5.2Z"
      />
      <Path
        fill="#EA4335"
        d="M24 11.8c3 0 5.6 1 7.7 3l5.8-5.7A19.5 19.5 0 0 0 24 4 20.4 20.4 0 0 0 5.8 15l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z"
      />
    </Svg>
  );
}
