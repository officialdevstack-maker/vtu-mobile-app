import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useColors } from '@/theme';

type SkeletonProps = {
  style: StyleProp<ViewStyle>;
};

export function Skeleton({ style }: SkeletonProps) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const translateX = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion || width === 0) {
      cancelAnimation(translateX);
      translateX.value = 0;
      return;
    }

    translateX.value = -width;
    translateX.value = withRepeat(
      withTiming(width, { duration: 1_100, easing: Easing.inOut(Easing.quad) }),
      -1,
      false,
    );
    return () => cancelAnimation(translateX);
  }, [reduceMotion, translateX, width]);

  const highlightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  function handleLayout(event: LayoutChangeEvent) {
    setWidth(event.nativeEvent.layout.width);
  }

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={handleLayout}
      style={[styles.block, { backgroundColor: colors.border }, style]}>
      {reduceMotion ? null : (
        <Animated.View
          pointerEvents="none"
          style={[styles.highlight, { backgroundColor: colors.surface }, highlightStyle]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { overflow: 'hidden' },
  highlight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '45%',
    opacity: 0.65,
  },
});
