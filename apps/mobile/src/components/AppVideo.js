import React, { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { VideoView, useVideoPlayer } from 'expo-video';

export default function AppVideo({
  uri,
  style,
  nativeControls = false,
  shouldPlay = false,
  isLooping = false,
  contentFit = 'cover',
  onError,
  onDurationChange,
}) {
  const isScreenFocused = useIsFocused();
  const [appActive, setAppActive] = useState(() => AppState.currentState === 'active');
  const player = useVideoPlayer(uri || '', (nextPlayer) => {
    nextPlayer.loop = isLooping;
  });

  const canPlay = shouldPlay && isScreenFocused && appActive;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setAppActive(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    player.loop = isLooping;
  }, [isLooping, player]);

  useEffect(() => {
    try {
      if (canPlay) player.play();
      else player.pause();
    } catch {
      // Ignore player races during fast navigation and reel swipes.
    }

    return () => {
      try {
        player.pause();
      } catch {
        // The native player can already be released on screen teardown.
      }
    };
  }, [player, canPlay, uri]);
  useEffect(() => {
    function reportDuration() {
      const durationMs = Number(player.duration || 0) * 1000;
      if (durationMs > 0) onDurationChange?.(durationMs);
    }

    reportDuration();
    const interval = setInterval(reportDuration, 500);
    const subscription = player.addListener?.('statusChange', ({ status, error }) => {
      if (status === 'error') onError?.(error);
      reportDuration();
    });

    return () => {
      clearInterval(interval);
      subscription?.remove?.();
    };
  }, [onDurationChange, onError, player, uri]);

  return (
    <VideoView
      player={player}
      style={style}
      contentFit={contentFit}
      nativeControls={nativeControls}
      allowsFullscreen={nativeControls}
      allowsPictureInPicture={false}
    />
  );
}
