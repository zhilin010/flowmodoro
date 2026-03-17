import { useEffect } from 'react';
import { useApp } from '../contexts/AppContext';

export function useKeyboardShortcuts() {
  const { state, dispatch } = useApp();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore when typing in inputs
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      switch (e.key) {
        case ' ':
        case 'Space':
          e.preventDefault();
          if (state.timerState === 'idle') dispatch({ type: 'START_FOCUS' });
          else if (state.timerState === 'focusing') dispatch({ type: 'PAUSE_FOCUS' });
          else if (state.timerState === 'paused') dispatch({ type: 'RESUME_FOCUS' });
          break;
        case 'Escape':
          if (state.timerState === 'focusing' || state.timerState === 'paused') {
            dispatch({ type: 'END_SESSION' });
          }
          break;
        case 'b':
        case 'B':
          if (state.timerState === 'session-end') {
            dispatch({ type: 'SAVE_AND_CLOSE_SUMMARY', breakTaken: true });
          }
          break;
        case 's':
        case 'S':
          if (state.timerState === 'session-end') {
            dispatch({ type: 'SAVE_AND_CLOSE_SUMMARY', breakTaken: false });
          } else if (state.timerState === 'break') {
            dispatch({ type: 'BREAK_DONE' });
          }
          break;
        case 'm':
        case 'M':
          dispatch({ type: 'TOGGLE_AUDIO_PANEL' });
          break;
        case '1':
          dispatch({ type: 'SET_VIEW', view: 'focus' });
          break;
        case '2':
          dispatch({ type: 'SET_VIEW', view: 'analytics' });
          break;
        case '3':
          dispatch({ type: 'TOGGLE_AUDIO_PANEL' });
          break;
        case '4':
          dispatch({ type: 'SET_VIEW', view: 'settings' });
          break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [state.timerState, dispatch]);
}
