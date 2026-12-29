import React from 'react';
import { Text as RNText, TextProps } from 'react-native';

export default function Text({ style, maxFontSizeMultiplier = 1.5, ...props }: TextProps) {
  return (
    <RNText
      allowFontScaling
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[{ fontFamily: 'VT323_400Regular' }, style]}
      {...props}
    />
  );
}
