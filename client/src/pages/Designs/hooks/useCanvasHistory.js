import { useState, useCallback } from 'react';

export function useCanvasHistory(maxSteps = 50) {
  const [history, setHistory] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);

  const push = useCallback((snapshot) => {
    setHistory(prev => {
      const newHistory = prev.slice(0, currentIndex + 1);
      newHistory.push(snapshot);
      if (newHistory.length > maxSteps) newHistory.shift();
      return newHistory;
    });
    setCurrentIndex(prev => Math.min(prev + 1, maxSteps - 1));
  }, [currentIndex, maxSteps]);

  const undo = useCallback(() => {
    if (currentIndex <= 0) return null;
    setCurrentIndex(prev => prev - 1);
    return history[currentIndex - 1];
  }, [currentIndex, history]);

  const redo = useCallback(() => {
    if (currentIndex >= history.length - 1) return null;
    setCurrentIndex(prev => prev + 1);
    return history[currentIndex + 1];
  }, [currentIndex, history]);

  return { push, undo, redo, canUndo: currentIndex > 0, canRedo: currentIndex < history.length - 1 };
}
