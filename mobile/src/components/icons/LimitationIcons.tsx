import React from 'react';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';

interface P { color: string; size?: number; }

// 1. Campfire Magic — campfire
export function IconCampfire({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M12 2C10 5.5 7 9.5 7 13.5C7 17 9.2 19.5 12 19.5C14.8 19.5 17 17 17 13.5C17 9.5 14 5.5 12 2Z"/>
      <Rect fill={color} x="3" y="21" width="18" height="2.2" rx="1.1" transform="rotate(-13 12 22.1)"/>
      <Rect fill={color} x="3" y="21" width="18" height="2.2" rx="1.1" transform="rotate(13 12 22.1)"/>
    </Svg>
  );
}

// 2. Cannot Be Customized — padlock
export function IconPadlock({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M8 11V7.5C8 5.02 9.79 3 12 3C14.21 3 16 5.02 16 7.5V11H14V7.5C14 6.12 13.1 5 12 5C10.9 5 10 6.12 10 7.5V11H8Z"/>
      <Rect fill={color} x="4" y="11" width="16" height="11" rx="2"/>
    </Svg>
  );
}

// 3. Cannot Be Targeted — scattered arrowheads in random directions
export function IconWildArrows({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* arrowhead triangles scattered at random angles */}
      <Path fill={color} d="M2 2L7 4L4 7Z"/>
      <Path fill={color} d="M22 1L22 7L18 4Z"/>
      <Path fill={color} d="M1 19L5 16L5 22Z"/>
      <Path fill={color} d="M23 20L19 22L21 17Z"/>
      <Path fill={color} d="M13 9L10 13L15 12Z"/>
      <Path fill={color} d="M9 3L12 7L7 6Z"/>
    </Svg>
  );
}

// 4. Exhausting — ZZZ
export function IconZZZ({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M4 16H12.5L5.5 21H14V23H3L10 18H4V16Z"/>
      <Path fill={color} d="M12 9H18.5L13.5 13.5H19V15H11L16 10.5H12V9Z"/>
      <Path fill={color} d="M17 3H21L18.5 6H21V7.5H16.5L19 4.5H17V3Z"/>
    </Svg>
  );
}

// 5. Costs 1 Attrition — blood drop
export function IconBloodDrop({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M12 3C9.5 7 6 11.5 6 15.5C6 19.1 8.7 22 12 22C15.3 22 18 19.1 18 15.5C18 11.5 14.5 7 12 3Z"/>
    </Svg>
  );
}

// 6. Costs Material — diamond held in open hand
export function IconCrystalHand({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Diamond */}
      <Path fill={color} d="M12 1L16.5 6.5L12 13L7.5 6.5Z"/>
      {/* Open palm with fingers */}
      <Path fill={color} d="M6 15C6 13.3 7.3 12 9 12H10V10C10 9.4 10.4 9 11 9H13C13.6 9 14 9.4 14 10V12H15C16.7 12 18 13.3 18 15V23H6V15Z"/>
    </Svg>
  );
}

// 7. Druidic — hooded monk silhouette
export function IconMonk({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Hood + head as one shape */}
      <Path fill={color} d="M12 1C8.5 1 7 3 7 5.5C7 8 9 10 12 10C15 10 17 8 17 5.5C17 3 15.5 1 12 1Z"/>
      {/* Wide robe body */}
      <Path fill={color} d="M6 10C4.5 12 3.5 15 3 19L2 24H22L21 19C20.5 15 19.5 12 18 10C17 9.5 15 9 12 9C9 9 7 9.5 6 10Z"/>
      {/* Left sleeve */}
      <Path fill={color} d="M3 14L7 11.5L8 15.5L3 17Z"/>
      {/* Right sleeve */}
      <Path fill={color} d="M21 14L17 11.5L16 15.5L21 17Z"/>
    </Svg>
  );
}

// 8. Ineffable — scroll with X cut through (can't be recorded)
export function IconBurningScroll({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Scroll body with X cut out via evenodd */}
      <Path fill={color} fillRule="evenodd" d="
        M4 6C4 4.3 5.3 3 7 3H17C18.7 3 20 4.3 20 6V18C20 19.7 18.7 21 17 21H7C5.3 21 4 19.7 4 18V6Z
        M7.5 7.5L10.8 12L7.5 16.5L9.5 16.5L12 13L14.5 16.5L16.5 16.5L13.2 12L16.5 7.5L14.5 7.5L12 11L9.5 7.5Z
      "/>
      {/* Top scroll curl */}
      <Path fill={color} d="M7 3C5.3 3 4 4.3 4 6C4 7.7 5.3 9 7 9C7.6 9 8 8.6 8 8V4C8 3.4 7.6 3 7 3Z"/>
      <Path fill={color} d="M17 3C18.7 3 20 4.3 20 6C20 7.7 18.7 9 17 9C16.4 9 16 8.6 16 8V4C16 3.4 16.4 3 17 3Z"/>
    </Svg>
  );
}

// 9. Linked to Physical Object — broomstick
export function IconBroomstick({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Handle */}
      <Rect fill={color} x="11" y="2" width="2.5" height="16" rx="1.25" transform="rotate(10 12.75 10)"/>
      {/* Bristle head fan */}
      <Path fill={color} d="M4 18C4 16.3 7 15 11.5 14.5L12.5 14.5C17 15 20 16.3 20 18L18 23H6Z"/>
      {/* Binding */}
      <Rect fill={color} x="8" y="17" width="8" height="2" rx="1"/>
    </Svg>
  );
}

// 10. Madness — figure clutching head in distress
export function IconHeadInHands({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Head */}
      <Circle cx="12" cy="6.5" r="4" fill={color}/>
      {/* Body */}
      <Path fill={color} d="M9 11H15L16.5 20H7.5Z"/>
      {/* Left hand pressed to head */}
      <Path fill={color} d="M3 19L7 12L9 13L6 20Z"/>
      {/* Right hand pressed to head */}
      <Path fill={color} d="M21 19L17 12L15 13L18 20Z"/>
    </Svg>
  );
}

// 11. Must Be Sustained — figure bracing against a door
export function IconFigureAtDoor({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Door */}
      <Rect fill={color} x="15" y="2" width="7" height="22" rx="1"/>
      {/* Head */}
      <Circle cx="6.5" cy="5" r="2.5" fill={color}/>
      {/* Body leaning forward */}
      <Path fill={color} d="M4.5 8H8.5L11 15H8L7.5 10H5.5L5 15H3Z"/>
      {/* Arm bracing door */}
      <Path fill={color} d="M9 10L15 12.5L15 14.5L9 12Z"/>
      {/* Legs planted */}
      <Path fill={color} d="M4 15H7L7 22H5Z"/>
      <Path fill={color} d="M8 15H11L10 22H8Z"/>
    </Svg>
  );
}

// 12. Nullified By — prohibition circle/slash (universal "no effect")
export function IconNullified({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Ring (outer circle minus inner via evenodd) */}
      <Path fill={color} fillRule="evenodd" d="
        M12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.5 22 22 17.5 22 12C22 6.5 17.5 2 12 2Z
        M12 4.5C8 4.5 4.5 8 4.5 12C4.5 16 8 19.5 12 19.5C16 19.5 19.5 16 19.5 12C19.5 8 16 4.5 12 4.5Z
      "/>
      {/* Diagonal bar */}
      <Rect fill={color} x="11" y="2" width="2.5" height="20" rx="1.25" transform="rotate(45 12 12)"/>
    </Svg>
  );
}

// 13. Only Works on Specific Type — bullseye target
export function IconBullseye({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="10" fill="none" stroke={color} strokeWidth="2"/>
      <Circle cx="12" cy="12" r="6" fill="none" stroke={color} strokeWidth="2"/>
      <Circle cx="12" cy="12" r="2.5" fill={color}/>
    </Svg>
  );
}

// 14. Only Works Outdoors — tree with ground
export function IconTree({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Tree layers */}
      <Path fill={color} d="M12 2L18 10H14L18 16H14V22H10V16H6L10 10H6Z"/>
      {/* Ground line */}
      <Rect fill={color} x="2" y="22.5" width="20" height="1.5" rx="0.75"/>
    </Svg>
  );
}

// 15. Painful — figure on knees in agony
export function IconKneeling({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Head bowed */}
      <Circle cx="12" cy="4" r="3" fill={color}/>
      {/* Torso hunched forward */}
      <Path fill={color} d="M9 7H15L17 14H13.5L14 8H10L10.5 14H7Z"/>
      {/* Left leg — kneeling down */}
      <Path fill={color} d="M9 14L7 14L7 20L11 20L11 18L9 18Z"/>
      {/* Right leg — kneeling */}
      <Path fill={color} d="M13 14L15 14L15 18L13 18L13 20L17 20L17 14Z"/>
      {/* Pain lines */}
      <Path fill={color} d="M19 7L20.5 5.5L21.5 6.5L20 8Z"/>
      <Path fill={color} d="M20 10L22 10L22 11.5L20 11.5Z"/>
      <Path fill={color} d="M19 13L20.5 14.5L19.5 15.5L18 14Z"/>
    </Svg>
  );
}

// 16. Red Speech — megaphone/bullhorn silhouette
export function IconRedSpeech({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Megaphone body: narrow left handle + expanding horn to right */}
      <Path fill={color} d="M1 9L1 15L7 15L7 17L14 22L14 2L7 7L7 9Z"/>
      {/* Sound waves */}
      <Path fill={color} d="M16 8C17.5 9.3 18 10.6 18 12C18 13.4 17.5 14.7 16 16L17.2 17.2C19 15.6 20 13.9 20 12C20 10.1 19 8.4 17.2 6.8Z"/>
      <Path fill={color} d="M18 5.5C20.5 7.5 22 9.6 22 12C22 14.4 20.5 16.5 18 18.5L19.2 19.8C22 17.5 23.5 14.9 23.5 12C23.5 9.1 22 6.5 19.2 4.2Z"/>
    </Svg>
  );
}

// 17. Ritual — pentacle (5-point star in circle)
export function IconPentacle({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="10.5" fill="none" stroke={color} strokeWidth="1.5"/>
      {/* Star: outer R=9, inner r=3.6, center (12,12) */}
      <Path fill={color} d="M12 3L14.1 9.1L20.6 9.2L15.4 13.1L17.3 19.3L12 15.6L6.7 19.3L8.6 13.1L3.4 9.2L9.9 9.1Z"/>
    </Svg>
  );
}

// 18. Takes 2 Phases — hourglass
export function IconHourglass({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path fill={color} d="M4 2H20V4L13.5 11L13.5 13L20 20V22H4V20L10.5 13L10.5 11L4 4Z"/>
    </Svg>
  );
}

// 19. Unstable — cracked bomb with fuse
export function IconBomb({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Bomb body */}
      <Circle cx="11" cy="14" r="8" fill={color}/>
      {/* Fuse */}
      <Path fill={color} d="M13 6.5Q16 3 19 5L18.5 6.5Q16.5 5 14.5 7.5Z"/>
      {/* Spark at fuse tip */}
      <Path fill={color} d="M19 4L20.5 2.5L21.5 4L20 5.5Z"/>
      <Path fill={color} d="M20 2L22 2L22 3.5L20 3.5Z"/>
      {/* Crack lines on bomb */}
      <Path fill={color} d="M9 10L11 13L9 15L7.5 14L9.5 12L8 10Z"/>
      <Path fill={color} d="M13 11L14.5 14L13 16L11.5 15L13 13L11.5 11Z"/>
    </Svg>
  );
}

// 20. Uses Infernal Powers — grinning demon head
export function IconDemon({ color, size = 24 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {/* Left horn */}
      <Path fill={color} d="M7 7C7 5 6 2 5 1C4 1 3.5 2 4 3.5C4.5 5 6 6 7 7Z"/>
      {/* Right horn */}
      <Path fill={color} d="M17 7C17 5 18 2 19 1C20 1 20.5 2 20 3.5C19.5 5 18 6 17 7Z"/>
      {/* Face with grin cut out via evenodd */}
      <Path fill={color} fillRule="evenodd" d="
        M12 4C7 4 3 7.6 3 12C3 16.4 7 20 12 20C17 20 21 16.4 21 12C21 7.6 17 4 12 4Z
        M8 14.5L16 14.5L16 16.5C16 18.4 14.2 20 12 20C9.8 20 8 18.4 8 16.5Z
      "/>
    </Svg>
  );
}

// Dispatcher — returns the right icon for a limitation name
export function LimitationIcon({ name, color, size = 20 }: { name: string; color: string; size?: number }) {
  switch (name) {
    case 'Campfire Magic':              return <IconCampfire color={color} size={size}/>;
    case 'Cannot Be Customized':        return <IconPadlock color={color} size={size}/>;
    case 'Cannot Be Targeted':          return <IconWildArrows color={color} size={size}/>;
    case 'Exhausting':                  return <IconZZZ color={color} size={size}/>;
    case 'Costs 1 Attrition to Cast':   return <IconBloodDrop color={color} size={size}/>;
    case 'Costs Material to Cast':      return <IconCrystalHand color={color} size={size}/>;
    case 'Druidic':                     return <IconMonk color={color} size={size}/>;
    case 'Ineffable':                   return <IconBurningScroll color={color} size={size}/>;
    case 'Linked to Physical Object':   return <IconBroomstick color={color} size={size}/>;
    case 'Madness':                     return <IconHeadInHands color={color} size={size}/>;
    case 'Must Be Sustained':           return <IconFigureAtDoor color={color} size={size}/>;
    case 'Nullified By':                return <IconNullified color={color} size={size}/>;
    case 'Only Works on Specific Type': return <IconBullseye color={color} size={size}/>;
    case 'Only Works Outdoors':         return <IconTree color={color} size={size}/>;
    case 'Painful':                     return <IconKneeling color={color} size={size}/>;
    case 'Red Speech':                  return <IconRedSpeech color={color} size={size}/>;
    case 'Ritual':                      return <IconPentacle color={color} size={size}/>;
    case 'Takes 2 Phases to Cast':      return <IconHourglass color={color} size={size}/>;
    case 'Unstable':                    return <IconBomb color={color} size={size}/>;
    case 'Uses Infernal Powers':        return <IconDemon color={color} size={size}/>;
    default:                            return null;
  }
}
