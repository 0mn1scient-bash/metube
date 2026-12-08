import React, { useRef, useState, useEffect } from 'react';
import { StyleSheet, StatusBar, BackHandler, Platform, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { Stack } from 'expo-router'; 
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';

const CLEANTUBE_JS = `
  (function() {
    try {
      // 1. Inject CSS to hide Shorts, the Shorts bottom button, and visual Ads
      const style = document.createElement('style');
    style.textContent = `
      /* Hide Shorts */
      ytm-reel-shelf-renderer,
      ytm-rich-section-renderer,
      ytm-pivot-bar-renderer ytm-pivot-bar-item-renderer:nth-child(2) { display: none !important; }
    `;
    document.head.appendChild(style);

    // --- 2. MutationObserver for Player UI & Ad Skipping ---
    const handleMutations = () => {
      // Instantly click "Skip Ad" if it exists
      const skipButtons = document.querySelectorAll('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytp-skip-ad-button, .ytp-ad-text.ytp-ad-skip-button-text, .ytm-skip-ad-button, button[class*="skip-ad"], .skip-ad-button, [id*="skip-button"]');
      if (skipButtons.length > 0) {
          skipButtons.forEach(btn => btn.click());
      }

      // Bypass unskippable video ads by jumping to the end
      const isAdShowing = document.querySelector('.ad-showing, .ytp-ad-player-overlay');
      const videoElement = document.querySelector('video');
      if (isAdShowing && videoElement && videoElement.duration) {
          videoElement.currentTime = videoElement.duration - 0.1;
      }

      // Force Fullscreen button to be enabled (YouTube might disable it if it thinks fullscreen isn't supported)
      document.querySelectorAll('.ytp-fullscreen-button, .ytm-fullscreen-button, button[aria-label*="ull screen"], button[aria-label*="ullscreen"], .fullscreen-icon').forEach(btn => {
          const targetBtn = btn.tagName === 'BUTTON' ? btn : btn.closest('button');
          if (targetBtn) {
              if (targetBtn.hasAttribute('disabled')) targetBtn.removeAttribute('disabled');
              if (targetBtn.hasAttribute('aria-disabled')) targetBtn.setAttribute('aria-disabled', 'false');
              targetBtn.style.pointerEvents = 'auto';
              targetBtn.style.opacity = '1';
          }
      });
    };

    const observer = new MutationObserver(handleMutations);
    observer.observe(document.body, { childList: true, subtree: true });
    
    // Initial run
    handleMutations();

    // --- 3. Intercept direct Shorts clicks and force normal player ---
    const interceptEvents = function(e) {
      if (!e.target || !e.target.closest) return;

      const link = e.target.closest('a');
      if (link && link.href && link.href.includes('/shorts/')) {
        e.preventDefault(); 
        e.stopPropagation();
        const videoId = link.href.split('/shorts/')[1].split('?')[0];
        window.location.href = '/watch?v=' + videoId;
        return;
      }
    };
    
    document.addEventListener('click', interceptEvents, true);
    document.addEventListener('touchstart', interceptEvents, true);
    document.addEventListener('touchend', interceptEvents, true);

    // --- 4. Sync Fullscreen State with React Native ---
    document.addEventListener('fullscreenchange', () => {
        window.ReactNativeWebView.postMessage(JSON.stringify({ 
            type: 'NATIVE_FULLSCREEN_CHANGE', 
            isFull: !!document.fullscreenElement 
        }));
    });
    document.addEventListener('webkitfullscreenchange', () => {
        window.ReactNativeWebView.postMessage(JSON.stringify({ 
            type: 'NATIVE_FULLSCREEN_CHANGE', 
            isFull: !!document.webkitFullscreenElement 
        }));
    });
    
    } catch (err) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: err.message || String(err) }));
    }
  })();
  true; 
`;

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'android') {
      const backAction = () => {
        if (isFullscreen) {
          // Exiting fullscreen via back button
          setIsFullscreen(false);
          ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT);
          // Send message to WebView to exit native fullscreen
          if (webViewRef.current) {
            webViewRef.current.injectJavaScript(`
              if (document.fullscreenElement) {
                  document.exitFullscreen();
              } else if (document.webkitFullscreenElement) {
                  document.webkitExitFullscreen();
              }
              true;
            `);
          }
          return true;
        }
        if (canGoBack && webViewRef.current) {
          webViewRef.current.goBack();
          return true;
        }
        return false; 
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );

      return () => backHandler.remove();
    }
  }, [canGoBack, isFullscreen]);

  const onMessage = async (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'ERROR') {
        console.error("WEBVIEW INJECTION ERROR:", data.message);
      } else if (data.type === 'NATIVE_FULLSCREEN_CHANGE') {
        setIsFullscreen(data.isFull);
        if (data.isFull) {
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
        } else {
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT);
        }
      }
    } catch (e) {
      // Ignore
    }
  };

  return (
    <SafeAreaView 
      style={isFullscreen ? styles.fullscreenContainer : styles.container} 
      edges={isFullscreen ? [] : ['top', 'left', 'right']}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar hidden={isFullscreen} barStyle="light-content" backgroundColor="#000" />
      
      <WebView
        ref={webViewRef}
        source={{ uri: 'https://m.youtube.com' }}
        allowsFullscreenVideo={true} // Use Android's perfect native fullscreen support!
        pullToRefreshEnabled={true}
        mediaPlaybackRequiresUserAction={false}
        javaScriptEnabled={true}
        onMessage={onMessage}
        injectedJavaScript={CLEANTUBE_JS}
        // This UserAgent string tricks Google into allowing you to Sign In!
        userAgent="Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36"
        onNavigationStateChange={(navState) => {
          setCanGoBack(navState.canGoBack);
          
          if (navState.url.includes('/shorts/')) {
            webViewRef.current?.injectJavaScript(`window.location.href = 'https://m.youtube.com'; true;`);
          }
        }}
        style={styles.webview}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  fullscreenContainer: {
    flex: 1,
    backgroundColor: '#000',
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
});