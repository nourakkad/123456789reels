import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../context/ThemeContext';

export default function DashboardHero({ kicker, title, subtitle, children, centered }) {
  const { ds } = useTheme();

  return (
    <View style={[ds.hero, centered && ds.heroCenter]}>
      {children}
      {kicker ? <Text style={ds.kicker}>{kicker}</Text> : null}
      <Text style={[ds.title, centered && ds.titleCenter]}>{title}</Text>
      {subtitle ? <Text style={[ds.subtitle, centered && ds.subtitleCenter]}>{subtitle}</Text> : null}
    </View>
  );
}
