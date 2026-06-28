import { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from './theme';

export function ParticleBackground({ children, intensity = 'normal' }: {
  children: React.ReactNode;
  intensity?: 'normal' | 'subtle';
}) {
  const particles = useRef(
    Array.from({ length: intensity === 'subtle' ? 12 : 24 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 3 + 1,
      duration: Math.random() * 8000 + 6000,
      delay: Math.random() * 5000,
      opacity: Math.random() * 0.4 + 0.1,
    }))
  ).current;

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.neutral[50], Colors.neutral[100], Colors.neutral[50]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {particles.map((p, i) => (
        <FloatingParticle key={i} {...p} />
      ))}
      <View style={StyleSheet.absoluteFill}>
        {children}
      </View>
    </View>
  );
}

function FloatingParticle({ x, y, size, duration, delay, opacity }: {
  x: number; y: number; size: number; duration: number; delay: number; opacity: number;
}) {
  const topAnim = useRef(new Animated.Value(y)).current;
  const opacityAnim = useRef(new Animated.Value(opacity)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(topAnim, {
          toValue: y - 0.15,
          duration: duration,
          delay: delay,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(topAnim, {
          toValue: y + 0.05,
          duration: duration,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: `${x * 100}%`,
        top: topAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: Colors.primary[400],
        opacity: opacityAnim,
        shadowColor: Colors.primary[400],
        shadowRadius: 4,
        shadowOpacity: 0.5,
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.neutral[50],
    overflow: 'hidden',
  },
});
